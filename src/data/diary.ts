import raw from './diary.json'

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

// 散步日记数据：照片在 R2（/media/diary/...），页面滚动到才发请求加载
export const DIARY_ENTRIES = raw as DiaryEntry[]
