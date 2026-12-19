import indexRaw from './diary-index.json'

export interface DiaryStop {
  icon: string
  name: string
  img: string | null
  cap: string
  text: string
}

export interface DiaryEntry {
  slug: string
  date: string
  place: string
  en: string
  chips: string[]
  note: string
  closing: string
  stops: DiaryStop[]
}

export interface DiaryIndexEntry {
  slug: string
  date: string
  place: string
  en: string
  chips: string[]
  stopCount: number
  cover: string | null
}

// 列表只带索引（几 KB）；详情按篇动态 import，不进首屏包。
// 照片在对象存储（/media/diary/...），滚动到才发请求加载。
export const DIARY_INDEX = indexRaw as DiaryIndexEntry[]

const entryModules = import.meta.glob<{ default: DiaryEntry }>('./diary-entries/*.json')

export async function loadDiaryEntry(slug: string): Promise<DiaryEntry | null> {
  const loader = entryModules[`./diary-entries/${slug}.json`]
  if (!loader) return null
  return (await loader()).default
}
