import type { BlogPost } from '@/types/site'

export const DEFAULT_ARTICLES: BlogPost[] = [
  {
    slug: 'workers-ntfy-from-scratch',
    title: '免费档翻车后，我用 Workers 自研了一个 ntfy',
    date: '2026-12-19',
    summary: 'Cloady 免费区迁移把额度算错、服务停到元旦，于是用 Cloudflare Workers + Durable Objects 写了个 ntfy 兼容子集，当天真机跑通。',
    tags: ['Cloudflare', 'Workers', 'ntfy'],
    category: '折腾实录',
    cover: '/media/v2/images/pictures/coding-cat.jpg',
    likes: 0,
    content: `事情的起因很典型：原来跑 ntfy 的 Cloady 日本区不是永久免费、是试用区。迁到免费区时又踩了个坑——试用期用掉的 CPU 时间计入当月免费额度，4 CPU-hours 直接超支，两个应用停机，要等 1 月 1 日额度重置。

## 能不能搬到 Workers？

原版 ntfy 是 Go 程序，搬不上 Workers。但我实际用到的只有一小部分：两个 topic（alerts 健康告警、motion 传感器有人经过）的发布与订阅。于是写了个兼容子集：

- **Durable Object + SQLite** 存消息，12 小时缓存，断线重连按 since 补发
- **WebSocket 订阅**，每 topic 独立 token，发布和订阅权限分开
- 兼容 ntfy 手机 App 的协议，App 里填服务器地址就能用

## 真机测试踩的坑

第一版上线后手机能收到消息，但 App 一直显示「正在重新连接」。查了半天，真正原因是 ntfy App 会把同一服务器的多个订阅合并成一条连接，路径长这样：\`/alerts,motion/ws\`——逗号分隔多 topic 是官方标准，而我的路由只认单个 topic，直接 404。消息其实是靠轮询补发的。

修法是解析逗号多 topic、Durable Object 合并成一个房间按订阅集合过滤广播。改完长连稳定，实时推送和补发都正常。

## 教训

- 「免费区」要看清是永久免费还是试用区，迁移前先算额度怎么结转
- 兼容协议要测真实客户端的请求形状，不能只测自己想象的单 topic 形式
- 大企业的免费档基本稳定，小厂的免费档三天两头变，只当备用和玩具`,
  },
  {
    slug: 'kaggle-wallpaper-pipeline',
    title: '用 Kaggle 免费 GPU 每天出 20 组 AI 壁纸',
    date: '2026-12-18',
    summary: '16:00 触发、20:30 收图：Qwen 写主题、Animagine 出图，手机/电脑/iPad 三屏一组，自动筛图发 Instagram，原图只私聊给。',
    tags: ['Python', 'Kaggle', 'AI 绘画'],
    category: '折腾实录',
    cover: '/media/v2/images/pictures/sakura-picnic.jpg',
    likes: 0,
    content: `Kaggle 每周给 30 小时免费 GPU。不用白不用，于是搭了条每天自动跑的壁纸流水线。

## 流水线长什么样

每天 16:00 触发 notebook：Qwen3-8B 写 20 个主题，每个主题生成手机（竖版）、电脑（横版）、iPad（3:4）三张同场景同人物的壁纸，构图按设备适配——手机版主体下置、顶部留时钟位，电脑版主体偏侧留图标位。40 步文生图再加 1.5 倍 hires 精修，成品手机版 1152×2016。

20:30 收图：逐组筛，任何一张有解剖错误、复制人、文字乱码，整组舍弃。过筛的排序后最多 6 组发 Instagram，其余存 Google Drive；已发的也备份一份原图到 Drive。原图绝不公开下载，文案里只写「私聊拿高清」——拿它来私聊交朋友。

## 顺带跑的东西

- **表情包**：每天多跑一组 25 张， muted 低饱和抽象梗图风，只存 Drive
- **角色漂移链**：1 张底图 + 49 次同句链式图生图，拼成漂移视频发 Reel。不锁身份，漂成什么样算什么样，漂移本身就是看点
- **TPU 写小说**：霸总甜宠 80 章，只在 notebook 里生成，绝不挂成公开 API（会被 Kaggle 按 server farming 封号）

## 踩过的坑

主题去重靠提示词没用，Qwen 会无视「不要重复」；改成代码级——24 个场景类别按日期轮换、20 组各分一个，重名自动重生成。审批卡 10 分钟超时会丢组，于是改成每晚封顶 6 组、超时自动存 Drive 不补发。额度测算下来每周约 24.5/30 小时，够用，不用削组数。`,
  },
  {
    slug: 'health-monitor-homepage-200',
    title: '首页返回 200，不代表服务健康',
    date: '2026-12-17',
    summary: 'QQ 通报断了近一小时、监控却没报警：出站请求没超时卡死了心跳协程，首页却一切正常。一次监控盲区的复盘。',
    tags: ['Go', '监控', 'Cloudflare'],
    category: '折腾实录',
    cover: '/media/v2/images/pictures/windowsill-nap.jpg',
    likes: 0,
    content: `某天晚上发现 QQ 通报断了快一小时，但 Cloudflare 健康监控一声没吭。查下来根因很朴素：中转服务里 QQ 出站请求**没有设超时**，接口挂住后心跳协程被永久卡死；而 HTTP 首页照常返回 200，监控只查首页，自然全绿。

## 修复

- 钉钉/QQ 出站统一 10 秒超时，S3 30 秒，挂了就放弃这一轮
- \`/health\` 接口新增 \`started_at\` 和运行时长，监控改查 /health 并记录启动时间，进程重启过就发 ntfy 通知
- 监控本身跑在 Workers 上，每 5 分钟一轮，连续失败 2 次才告警，避免抖动刷屏

## 后来又补的一刀

监控的公开状态页会把三个后端地址全列出来，手动检查接口还没鉴权——爬虫刷 700 次就能把 KV 免费写额度（1000 次/天）耗光，监控先被自己人打死。于是 v5 版把后端地址从公开页去掉，手动检查加 token。

## 教训

- 监控要查**功能**，不是查首页：心跳活着、进程没重启，才叫健康
- 所有出站请求都要有超时，没有例外
- 前端代码本来就是公开的，藏接口地址没用；防御靠鉴权、限流、密钥只放服务端，以及不在公开页无谓暴露后端地址`,
  },
  {
    slug: 'neko-wiki-music-and-media',
    title: '这个站的音乐为什么切页面不断歌',
    date: '2026-12-19',
    summary: '播放器只在首页、切页就卸载是原罪。改成全局单例 + 悬浮小播放器，图片音频走对象存储按需加载，首屏从几 MB 瘦到 200KB 以内。',
    tags: ['Vue', 'Cloudflare', '前端'],
    category: '折腾实录',
    cover: '/media/v2/images/pictures/book-fort.jpg',
    likes: 0,
    content: `这个站刚做出来时有个明显问题：首页放着背景音乐，一切页面就停了。原因不复杂——播放器组件只挂在首页，路由切换时组件卸载，卸载钩子里还顺手 pause 了一下。

## 修法：播放器和页面解耦

把 audio 元素提到 App 根部、永不卸载，播放状态放进全局 store。首页的音乐卡片和其它页面的悬浮小播放器都只是遥控器，真正的播放器只有一个。路由怎么切，歌都不停。

## 媒体按需加载

图片和音频不进仓库，放在对象存储里，页面通过 \`/media/<key>\` 请求：滚动到才加载（lazy），音频支持 Range 拖动，带长缓存和边缘缓存。散步日记 30 篇的照片也走这条路，列表只下 480px 缩略图，点开详情才下大图。

本来想用 R2，结果账号还没开通，先落了同名 KV——46MB 媒体、免费档 1GB，读额度 10 万次/天，这个量级完全够。代码优先认 R2 binding，开通后迁对象换 binding 就行。

## 首屏瘦身

第一版首屏要下 442KB JS（所有页面加 30 篇日记全文一个包）加几张几百 KB 的原图，手机上明显加载不过来。改成路由懒加载、日记索引与详情拆开、图片按显示尺寸重压之后，首屏 200KB 以内。

前端是我的短板，这个站就是边学边改的。`,
  },
  {
    slug: 'esp32-s3-rust-embassy',
    title: '[ESP32-S3] 用 Rust + Embassy 构建异步 Wi-Fi 温湿度节点',
    date: '2026-12-12',
    summary: '基于 esp-hal 与 embassy-executor，在无 std 环境下跑通异步 I2C 采集与 MQTT 上报。',
    tags: ['Rust', 'ESP32', 'Embedded'],
    category: 'Rust & 嵌入式',
    cover: '/media/v2/images/covers/esp32-rust.jpg',
    likes: 1842,
    content: `在嵌入式开发里用上 Rust 的 \`async/await\` 是一件很幸福的事。相比传统 FreeRTOS 多任务切栈开销，\`Embassy\` 通过编译期状态机把多路外设轮询、Wi-Fi 保活与传感器采样塞进极小的 RAM 预算里。

## 硬件与依赖清单

这次实验使用 **ESP32-S3-DevKitC-1** 搭配 **SHT30** 温湿度传感器，通过 I2C0 总线连接：

| 信号线 | ESP32-S3 GPIO | 说明 |
| --- | --- | --- |
| SDA | GPIO8 | 需 4.7kΩ 上拉至 3.3V |
| SCL | GPIO9 | I2C 时钟线 (100kHz / 400kHz) |
| VCC | 3V3 | 严禁接 5V 引脚 |
| GND | GND | 共地 |

> 💡 **提示**：\`esp-hal\` 在 0.22+ 版本统一了异步驱动 Trait（\`embedded-hal-async\`），换传感器型号几乎零成本。

## Embassy 异步主循环实现

把 I2C 采样任务和网络上报任务拆成两个 \`#[embassy_executor::task]\`，通过 \`Channel\` 传递传感器数据：

\`\`\`rust
#![no_std]
#![no_main]

use embassy_executor::Spawner;
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::channel::Channel;
use embassy_time::{Duration, Timer};
use esp_hal::i2c::master::{Config as I2cConfig, I2c};
use esp_println::println;

#[derive(Clone, Copy)]
struct EnvReading {
    temp_c: f32,
    humidity: f32,
}

static READING_CH: Channel<CriticalSectionRawMutex, EnvReading, 4> = Channel::new();

#[embassy_executor::task]
async fn sensor_task(mut i2c: I2c<'static, esp_hal::Async>) {
    let addr = 0x44;
    loop {
        // 发送 SHT30 单次高重复率测量命令 0x2400
        let _ = i2c.write_async(addr, &[0x24, 0x00]).await;
        Timer::after(Duration::from_millis(20)).await;

        let mut buf = [0u8; 6];
        if i2c.read_async(addr, &mut buf).await.is_ok() {
            let raw_t = u16::from_be_bytes([buf[0], buf[1]]) as f32;
            let raw_h = u16::from_be_bytes([buf[3], buf[4]]) as f32;
            let reading = EnvReading {
                temp_c: -45.0 + 175.0 * (raw_t / 65535.0),
                humidity: 100.0 * (raw_h / 65535.0),
            };
            READING_CH.send(reading).await;
        }
        Timer::after(Duration::from_secs(5)).await;
    }
}

#[esp_hal::main]
async fn main(spawner: Spawner) {
    let peripherals = esp_hal::init(esp_hal::Config::default());
    let i2c = I2c::new(peripherals.I2C0, I2cConfig::default())
        .unwrap()
        .with_sda(peripherals.GPIO8)
        .with_scl(peripherals.GPIO9)
        .into_async();

    spawner.spawn(sensor_task(i2c)).ok();

    loop {
        let data = READING_CH.receive().await;
        println!("Temp: {:.2} C, RH: {:.1}%", data.temp_c, data.humidity);
    }
}
\`\`\`

## 实测功耗与内存占用

关闭调试日志后，整个二进制固件体积约 \`312 KB\`，静态 RAM 占用不到 \`48 KB\`，配合 Light Sleep 间歇唤醒在 1200mAh 锂电池上可以稳定运行超过 3 周。下一步准备用 Go 写一个配套的边缘网关把数据落库到 SQLite。`,
  },
  {
    slug: 'go-mqtt-iot-gateway',
    title: 'Go 编写轻量级 MQTT 物联网网关：并发与背压实践',
    date: '2026-11-24',
    summary: '用 Go + Goroutine Worker Pool 承接上百个 ESP32 节点的传感器遥测流，避免慢写入拖垮订阅端。',
    tags: ['Go', 'MQTT', 'IoT'],
    category: 'Go & 后端',
    cover: '/media/v2/images/covers/go-python.jpg',
    likes: 1294,
    content: `家里和实验室的 ESP32 节点越来越多之后，直接让单片机直连数据库显然不现实。最稳妥的架构是在树莓派或小主机上跑一个 Go 写的 MQTT 消费网关，负责协议校验、批量聚合与本地缓冲。

## 为什么选 Go 做边缘网关

- 单二进制静态编译，丢到 ARM64 Linux 或 Docker 镜像里不到 \`15 MB\`
- 原生 \`channel\` + \`select\` 非常适合做带超时与批量刷盘的缓冲队列
- 标准库 \`context.Context\` 能优雅处理信号退出和连接重连

## 带背压的 Worker Pool 模型

如果直接对每条 MQTT 消息开一个 \`go handle(msg)\`，遇到磁盘 IO 抖动时很容易协程暴涨。这里用有界队列 + 批量写盘来吸收突发流量：

\`\`\`go
package main

import (
	"context"
	"encoding/json"
	"log"
	"time"
)

type Telemetry struct {
	DeviceID string  \`json:"device_id"\`
	Temp     float64 \`json:"temp"\`
	RSSI     int     \`json:"rssi"\`
	Ts       int64   \`json:"ts"\`
}

type BatchWriter struct {
	ch chan Telemetry
}

func NewBatchWriter(bufSize int) *BatchWriter {
	return &BatchWriter{ch: make(chan Telemetry, bufSize)}
}

func (w *BatchWriter) Enqueue(raw []byte) {
	var msg Telemetry
	if err := json.Unmarshal(raw, &msg); err != nil {
		return
	}
	select {
	case w.ch <- msg:
	default:
		// 队列满时丢弃最旧样本或记录指标，防止阻塞 MQTT 回调线程
		log.Printf("warn: telemetry buffer full, drop device=%s", msg.DeviceID)
	}
}

func (w *BatchWriter) Run(ctx context.Context) {
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	batch := make([]Telemetry, 0, 64)
	flush := func() {
		if len(batch) == 0 {
			return
		}
		log.Printf("flush %d telemetry points to storage", len(batch))
		batch = batch[:0]
	}

	for {
		select {
		case <-ctx.Done():
			flush()
			return
		case item := <-w.ch:
			batch = append(batch, item)
			if len(batch) >= 64 {
				flush()
			}
		case <-ticker.C:
			flush()
		}
	}
}
\`\`\`

## 压测对比

| 写入策略 | 10k msg/s 延迟 (P99) | RSS 内存峰值 | SQLite 锁冲突 |
| --- | --- | --- | --- |
| 逐条同步写入 | 420 ms | 28 MB | 频繁 Busy |
| 64条批量事务 | 11 ms | 19 MB | 0 次 |

把背压和批量合并加上去之后，哪怕几十个 ESP32 同时断线重连吐出积压数据，树莓派 CPU 占用也稳在 3% 以下。`,
  },
  {
    slug: 'python-esp32-micropython-ota',
    title: 'Python + MicroPython：打造 ESP32 局域网 OTA 固件分发工具',
    date: '2026-10-18',
    summary: '用 FastAPI + SHA256 校验写一个零依赖局域网 OTA Server，让床头的 ESP32 不用再插数据线。',
    tags: ['Python', 'ESP32', 'MicroPython'],
    category: 'Python & 工具',
    cover: '/media/v2/images/covers/go-python.jpg',
    likes: 965,
    content: `每次改两行 Python 控制逻辑就要把粘在墙上的 ESP32 抠下来插 Type-C 线，实在太折磨人了。利用 Python 快速搭一个局域网版本清单服务，设备开机检查 SHA256 差异后自动拉取最新脚本重启，开发体验瞬间起飞。

## 服务端：FastAPI 版本清单接口

\`\`\`python
from hashlib import sha256
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse

app = FastAPI()
FIRMWARE_DIR = Path("./ota_files")

@app.get("/manifest/{device}")
def get_manifest(device: str):
    target = FIRMWARE_DIR / device / "main.py"
    digest = sha256(target.read_bytes()).hexdigest()
    return {
        "device": device,
        "sha256": digest,
        "url": f"/download/{device}/main.py",
    }

@app.get("/download/{device}/{filename}")
def download_file(device: str, filename: str):
    return FileResponse(FIRMWARE_DIR / device / filename)
\`\`\`

## 设备端：MicroPython 安全覆写流程

注意一定要先写入 \`main.py.tmp\` 并校验哈希，确认完整后再 \`os.rename\` 原子替换，防止下载一半断电变砖：

\`\`\`python
import hashlib, os, machine, urequests

SERVER = "http://192.168.31.10:8000"

def check_ota(device_name: str):
    info = urequests.get(f"{SERVER}/manifest/{device_name}").json()
    with open("main.py", "rb") as f:
        local_hash = hashlib.sha256(f.read()).digest().hex()

    if local_hash == info["sha256"]:
        return False

    resp = urequests.get(SERVER + info["url"])
    with open("main.py.tmp", "wb") as f:
        f.write(resp.content)
    os.rename("main.py.tmp", "main.py")
    machine.reset()
\`\`\`

搭配一个 \`watchfiles\` 监听脚本，保存代码后 3 秒内桌上的 ESP32 小屏幕就会自动刷新生效。`,
  },
  {
    slug: 'rust-python-pyo3-serial',
    title: 'PyO3 实战：用 Rust 给 Python 串口日志分析器提速 20 倍',
    date: '2026-09-06',
    summary: '保留 Python 画图与交互的灵活性，把高频串口帧解析和 CRC16 校验下沉到 Rust 原生扩展。',
    tags: ['Rust', 'Python', 'PyO3'],
    category: 'Rust & 嵌入式',
    cover: '/media/v2/images/covers/esp32-rust.jpg',
    likes: 1120,
    content: `在做电机控制和 IMU 姿态解算调试时，ESP32 以 921600 波特率连续吐出二进制遥测帧。纯 Python \`struct.unpack\` 循环解析一分钟几百万字节的录波文件时，界面很容易卡顿掉帧。

## 为什么选择 PyO3 + Maturin

- 不需要手写晦涩的 CPython C API 引用计数
- \`maturin develop\` 一条命令就能生成当前虚拟环境可用的 \`.pyd\` / \`.so\`
- Rust 侧零拷贝切片解析二进制协议，天然免疫越界 panic

## 核心解析扩展代码

\`\`\`rust
use pyo3::prelude::*;

#[pyfunction]
fn parse_imu_frames(raw: &[u8]) -> Vec<(u32, f32, f32, f32)> {
    let mut frames = Vec::with_capacity(raw.len() / 16);
    for chunk in raw.chunks_exact(16) {
        if chunk[0] == 0xAA && chunk[1] == 0x55 {
            let ts = u32::from_le_bytes(chunk[2..6].try_into().unwrap());
            let ax = i16::from_le_bytes(chunk[6..8].try_into().unwrap()) as f32 / 100.0;
            let ay = i16::from_le_bytes(chunk[8..10].try_into().unwrap()) as f32 / 100.0;
            let az = i16::from_le_bytes(chunk[10..12].try_into().unwrap()) as f32 / 100.0;
            frames.push((ts, ax, ay, az));
        }
    }
    frames
}

#[pymodule]
fn serial_fast(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(parse_imu_frames, m)?)?;
    Ok(())
}
\`\`\`

实测解析 50MB 串口录波文件从 \`4.8s\` 降到了 \`0.21s\`，Python 端继续用 \`matplotlib\` / \`pyqtgraph\` 丝滑画波形。`,
  },
  {
    slug: 'esp32-c3-lvgl-pet',
    title: '[硬件折腾] ESP32-C3 + 1.69 寸屏幕制作桌面电子小猫',
    date: '2026-07-19',
    summary: '给桌面搭一个带呼吸灯效和天气同步的 ESP32 迷你摆件，顺便记录 SPI DMA 踩坑。',
    tags: ['ESP32', 'Embedded', 'DIY'],
    category: 'Rust & 嵌入式',
    cover: '/media/v2/images/covers/esp32-rust.jpg',
    likes: 1508,
    content: `一直想在显示器下面放一个像小电视一样能显示当前时间、番茄钟状态和随机颜文字表情的小摆件。手头正好有一块 **ESP32-C3 SuperMini** 和一块 **ST7789 240x280** 彩屏。

## 踩坑记录：为什么刷屏一闪一闪的？

1. 一开始 SPI 时钟只给了 \`10 MHz\`，全屏刷新一次需要 \`90 ms\`，肉眼可见从上往下扫。
2. 改成 **40 MHz SPI + 双缓冲 DMA 局部刷新** 后，只重绘表情眼睛和时钟数字区域，帧率直接拉到 60 FPS。
3. 记得把屏幕背光 \`BLK\` 引脚接到 PWM 通道上，晚上关灯时自动把亮度降到 15%，才不会刺眼。

> 下一步计划在背面加一颗电容触摸芯片 TTP223，摸摸小猫脑袋就能切换番茄钟和今日天气！`,
  },
  {
    slug: 'go-vs-rust-edge-service',
    title: '边缘网关选型记录：Go 还是 Rust？内存与冷启动实测',
    date: '2026-05-11',
    summary: '在 512MB 内存的小型 ARM 开发板上同时部署 Go 与 Rust HTTP/WS 服务的真实对比。',
    tags: ['Go', 'Rust', 'Backend'],
    category: 'Go & 后端',
    cover: '/media/v2/images/covers/go-python.jpg',
    likes: 834,
    content: `最近把家里网关迁移到 512MB 内存的 NanoPi 上时，顺便把同一个 WebSocket 状态转发服务分别用 \`Go (net/http)\` 和 \`Rust (axum)\` 实现了一遍。

## 对比结论

| 指标 | Go 1.24 (net/http) | Rust (axum + tokio) |
| --- | --- | --- |
| 静态二进制体积 | 11.4 MB | 4.6 MB (strip + lto) |
| 空闲常驻内存 (RSS) | ~14 MB | ~3.2 MB |
| 1000 并发 WS 内存 | ~38 MB | ~12 MB |
| 迭代开发速度 | 极快，半小时上线 | 较慢，需处理生命周期 |

我的个人原则很明确：**硬件端 / 性能热点 / 资源极度受限用 Rust，业务逻辑复杂需要快速迭代的服务用 Go，数据分析与自动化脚本全部交给 Python**。`,
  },
  {
    slug: 'embedded-debug-checklist',
    title: '嵌入式踩坑备忘：I2C 锁死、电平匹配与 ESP32 Brownout',
    date: '2026-03-22',
    summary: '整理了这两年焊板子和调驱动时遇到频率最高的五个硬件玄学问题与排查顺序。',
    tags: ['Embedded', 'ESP32', 'Debug'],
    category: '随笔总结',
    cover: '/media/v2/images/covers/esp32-rust.jpg',
    likes: 1673,
    content: `嵌入式调试最怕遇到「昨天还好好的，今天一上电就无限重启」或者「偶尔 I2C 读出全 0xFF」。这里把我的固定排查清单记下来：

## 1. ESP32 反复打印 Brownout detector was triggered

- **90% 的原因**是供电线太细或者 USB 口带不动 Wi-Fi 启动瞬间的峰值电流（~400mA）。
- 优先检查 LDO 选型（AMS1117 压差大易发热），并在 3.3V 引脚旁并一颗 **100uF 电解/钽电容 + 100nF 陶瓷电容**。

## 2. I2C 从机把 SDA 死死拉低

如果在传输中途主控突然复位，从机可能正好卡在输出 \`ACK\` 或 \`0\` 的阶段，导致总线死锁。上电初始化 I2C 外设前，先把 \`SCL\` 配成普通推挽输出手动打 **9 个时钟脉冲**，就能把从机状态机释放出来。

## 3. 串口收到乱码但波特率明明是对的

检查晶振频率配置（ESP32-C3 常见 40MHz vs 26MHz）以及 TX/RX 是否接反、是否共地。`,
  },
  {
    slug: '2026-sakura-desk-setup',
    title: '2026 桌面硬件与工作流：逻辑分析仪、Neovim 与 Cloudflare 部署',
    date: '2026-01-14',
    summary: '分享我的嵌入式 + 全栈日常开发工具链，以及为什么把个人 Wiki 迁移到 Vue + Cloudflare。',
    tags: ['Tools', 'Cloudflare', 'Life'],
    category: '随笔总结',
    cover: '/media/v2/images/wall-art.jpg',
    likes: 2045,
    content: `新的一年把桌面重新收拾了一遍，尽量保持干净、顺手、低噪音。

## 桌面高频工具

- **逻辑分析仪**：百元级 24MHz Saleae 兼容版 + PulseView，抓 SPI/I2C 时序比猜代码快十倍
- **串口工具**：Python 写的自定义彩色高亮终端 + \`probe-rs\` RTT 实时日志
- **博客架构**：用熟悉的 **Vue 3 + Vite** 构建纯静态站点，直接托管在 **Cloudflare Pages / Workers** 上，全球访问几乎零延迟，也不用操心服务器续费。

希望 2026 年能继续多做有趣的小硬件，多写干净的代码！🌸`,
  },
]
