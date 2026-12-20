#!/usr/bin/env python3
"""Deploy neko-wiki-vue to Cloudflare Workers via API.

- Media (images/audio/diary photos) -> R2 bucket if R2 is enabled on the
  account, otherwise KV namespace (same /media/ route either way).
- Static site (dist/) -> Workers Static Assets (upload-session flow).
- Worker (worker/index.js) with ASSETS + MEDIA/MEDIA_KV bindings.

Auth: CLOUDFLARE_API_TOKEN env, or Muse custom.cloudflare surrogate.
Usage: python3 scripts/deploy_cf.py [media_dir]   (default /tmp/r2-media)
"""
import base64, hashlib, json, mimetypes, os, pathlib, sys, urllib.error, urllib.parse, urllib.request, uuid

ACCOUNT = "7efb390a1d2ebb3051894a86a6e18210"
SCRIPT = "neko-wiki-vue"
BUCKET = "neko-wiki-media"
KV_TITLE = "neko-wiki-media"
BASE = "https://api.cloudflare.com/client/v4"
ROOT = pathlib.Path(__file__).resolve().parent.parent

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
try:
    from dynamic_credentials import add_surrogate_to_request
except Exception:
    add_surrogate_to_request = None

def req(method, path, body=None, ctype=None, auth="token"):
    r = urllib.request.Request(BASE + path, data=body, method=method)
    if ctype: r.add_header("Content-Type", ctype)
    if auth == "token":
        tok = os.environ.get("CLOUDFLARE_API_TOKEN")
        if tok: r.add_header("Authorization", f"Bearer {tok}")
        elif add_surrogate_to_request: add_surrogate_to_request(r, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    elif auth:  # jwt string
        r.add_header("Authorization", f"Bearer {auth}")
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            raw = resp.read()
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw)
        except Exception: return e.code, {"raw": raw[:500].decode("utf-8", "replace")}

def multipart(parts):
    """parts: list of (name, filename_or_None, content_type, bytes)"""
    boundary = "----cf" + uuid.uuid4().hex
    out = b""
    for name, filename, ctype, data in parts:
        out += f"--{boundary}\r\n".encode()
        disp = f'Content-Disposition: form-data; name="{name}"'
        if filename: disp += f'; filename="{filename}"'
        out += (disp + "\r\n").encode()
        if ctype: out += f"Content-Type: {ctype}\r\n".encode()
        out += b"\r\n" + data + b"\r\n"
    out += f"--{boundary}--\r\n".encode()
    return out, f"multipart/form-data; boundary={boundary}"

def ensure_media_backend():
    status, data = req("GET", f"/accounts/{ACCOUNT}/r2/buckets")
    if status == 200:
        names = [b["name"] for b in data["result"]["buckets"]]
        if BUCKET not in names:
            s, d = req("POST", f"/accounts/{ACCOUNT}/r2/buckets", json.dumps({"name": BUCKET}).encode(), "application/json")
            assert s in (200, 201), d
            print("created R2 bucket", BUCKET)
        return "r2", None
    print("R2 not available:", status, data.get("errors"))
    status, data = req("GET", f"/accounts/{ACCOUNT}/storage/kv/namespaces?per_page=100")
    assert status == 200, data
    for ns in data["result"]:
        if ns["title"] == KV_TITLE:
            return "kv", ns["id"]
    s, d = req("POST", f"/accounts/{ACCOUNT}/storage/kv/namespaces", json.dumps({"title": KV_TITLE}).encode(), "application/json")
    assert s in (200, 201), d
    print("created KV namespace", d["result"]["id"])
    return "kv", d["result"]["id"]

MANIFEST = ROOT / ".media-manifest.json"  # key -> sha256 of last uploaded content

def kv_existing_keys(ns_id):
    keys, cursor = set(), None
    while True:
        q = "?limit=1000" + (f"&cursor={urllib.parse.quote(cursor)}" if cursor else "")
        s, d = req("GET", f"/accounts/{ACCOUNT}/storage/kv/namespaces/{ns_id}/keys{q}")
        assert s == 200, d
        keys.update(k["name"] for k in d["result"])
        cursor = (d.get("result_info") or {}).get("cursor")
        if not cursor:
            return keys

def upload_media(backend, ns_id, media_dir):
    """Incremental for KV: free tier allows only 1000 writes/day account-wide,
    and the health monitor already spends ~288/day, so re-uploading all ~283
    objects on every deploy risks 429s. Upload only keys missing from KV or
    whose sha256 differs from .media-manifest.json (seeded from the last
    known-good sync). FORCE_MEDIA=1 re-uploads everything; MEDIA_DRY_RUN=1
    only prints the diff. R2 has no daily write cap, so it stays full."""
    files = sorted(p for p in pathlib.Path(media_dir).rglob("*") if p.is_file())
    manifest = {}
    if MANIFEST.is_file():
        manifest = json.loads(MANIFEST.read_text())
    existing = kv_existing_keys(ns_id) if backend == "kv" else set()
    force = bool(os.environ.get("FORCE_MEDIA"))
    dry = bool(os.environ.get("MEDIA_DRY_RUN"))
    todo = []
    for p in files:
        key = p.relative_to(media_dir).as_posix()
        data = p.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if backend == "kv" and not force and key in existing \
                and manifest.get(key) in (None, digest):
            manifest[key] = digest  # already in KV; adopt hash into manifest
            continue
        todo.append((key, data, digest))
    print(f"media via {backend}: {len(files)} objects, {len(todo)} to upload"
          f"{' (dry run)' if dry else ''}")
    try:
        for i, (key, data, digest) in enumerate(todo, 1):
            ctype = mimetypes.guess_type(key)[0] or "application/octet-stream"
            if backend == "r2":
                path = f"/accounts/{ACCOUNT}/r2/buckets/{BUCKET}/objects/{urllib.parse.quote(key)}"
            else:
                path = f"/accounts/{ACCOUNT}/storage/kv/namespaces/{ns_id}/values/{urllib.parse.quote(key, safe='')}"
            if dry:
                print(f"  would upload {key}")
                continue
            s, d = req("PUT", path, data, ctype)
            assert s in (200, 201), (key, s, d)
            manifest[key] = digest
            if i % 50 == 0 or i == len(todo): print(f"  {i}/{len(todo)}")
    finally:
        if backend == "kv" and not dry:
            MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True))

def upload_assets():
    dist = ROOT / "dist"
    manifest, by_hash = {}, {}
    for p in sorted(dist.rglob("*")):
        if not p.is_file(): continue
        rel = "/" + p.relative_to(dist).as_posix()
        data = p.read_bytes()
        h = hashlib.sha256(data).hexdigest()[:32]
        manifest[rel] = {"hash": h, "size": len(data)}
        by_hash[h] = (rel, data)
    s, d = req("POST", f"/accounts/{ACCOUNT}/workers/scripts/{SCRIPT}/assets-upload-session",
               json.dumps({"manifest": manifest}).encode(), "application/json")
    assert s == 200, d
    jwt = d["result"]["jwt"]; buckets = d["result"].get("buckets") or []
    print(f"assets: {len(manifest)} files, {sum(len(b) for b in buckets)} to upload")
    completion = jwt
    for bucket in buckets:
        parts = []
        for h in bucket:
            rel, data = by_hash[h]
            ctype = mimetypes.guess_type(rel)[0] or "application/octet-stream"
            parts.append((h, None, ctype, base64.b64encode(data)))
        body, ctype = multipart(parts)
        s, d = req("POST", f"/accounts/{ACCOUNT}/workers/assets/upload?base64=true", body, ctype, auth=jwt)
        assert 200 <= s < 300, (s, d)
        if d.get("result", {}).get("jwt"): completion = d["result"]["jwt"]
    return completion

def deploy_worker(backend, ns_id, assets_jwt):
    bindings = [{"type": "assets", "name": "ASSETS"}]
    if backend == "r2":
        bindings.append({"type": "r2_bucket", "name": "MEDIA", "bucket_name": BUCKET})
    else:
        bindings.append({"type": "kv_namespace", "name": "MEDIA_KV", "namespace_id": ns_id})
    metadata = {
        "main_module": "index.js",
        "compatibility_date": "2026-12-01",
        "bindings": bindings,
        "assets": {"jwt": assets_jwt, "config": {"not_found_handling": "single-page-application"}},
    }
    worker = (ROOT / "worker/index.js").read_bytes()
    body, ctype = multipart([
        ("metadata", None, "application/json", json.dumps(metadata).encode()),
        ("index.js", "index.js", "application/javascript+module", worker),
    ])
    s, d = req("PUT", f"/accounts/{ACCOUNT}/workers/scripts/{SCRIPT}", body, ctype)
    assert s == 200, d
    print("worker deployed")
    s, d = req("POST", f"/accounts/{ACCOUNT}/workers/scripts/{SCRIPT}/subdomain",
               json.dumps({"enabled": True}).encode(), "application/json")
    assert s == 200, d
    print("workers.dev route enabled")

if __name__ == "__main__":
    # Durable staging (283 objects, matches KV as of 2026-12-19); /tmp copy is stale (279).
    default_media = ROOT / ".media-staging"
    media_dir = sys.argv[1] if len(sys.argv) > 1 else str(default_media if default_media.is_dir() else "/tmp/r2-media")
    backend, ns_id = ensure_media_backend()
    print("media backend:", backend, ns_id or BUCKET)
    if os.path.isdir(media_dir) and not os.environ.get("SKIP_MEDIA"):
        upload_media(backend, ns_id, media_dir)
    jwt = upload_assets()
    deploy_worker(backend, ns_id, jwt)
    print(f"https://{SCRIPT}.alice8.workers.dev/")
