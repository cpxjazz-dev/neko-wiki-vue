export interface PictureEntry {
  id: string
  url: string
  description?: string
  uploadedAt: string
}

export const DEFAULT_PICTURES: PictureEntry[] = [
  {
    id: 'pic-windowsill-nap',
    url: '/media/v2/images/pictures/windowsill-nap.jpg',
    description: '窗台午睡的小三花，旁边是热茶和一块 ESP32 板子，窗外樱花落在湖面上 🌸',
    uploadedAt: '2026-12-19T15:00:00Z',
  },
  {
    id: 'pic-coding-cat',
    url: '/media/v2/images/pictures/coding-cat.jpg',
    description: '戴耳机写代码的白猫，黑胶在转，咖啡拉花还没凉 🎧',
    uploadedAt: '2026-12-19T15:00:00Z',
  },
  {
    id: 'pic-sakura-picnic',
    url: '/media/v2/images/pictures/sakura-picnic.jpg',
    description: '樱花树下野餐的两只小猫，饭团和热茶都备齐了 🍙',
    uploadedAt: '2026-12-19T15:00:00Z',
  },
  {
    id: 'pic-book-fort',
    url: '/media/v2/images/pictures/book-fort.jpg',
    description: '雨夜躲进书本小屋睡觉，纸灯笼和热可可守在旁边 📚',
    uploadedAt: '2026-12-19T15:00:00Z',
  },
  {
    id: 'pic-wall-art',
    url: '/media/v2/images/wall-art.jpg',
    description: '桌面手账拍立得：ESP32、热茶与打盹的小三花 🐾',
    uploadedAt: '2026-12-12T10:20:00Z',
  },
  {
    id: 'pic-esp32-rust',
    url: '/media/v2/images/covers/esp32-rust.jpg',
    description: '用 Rust + Embassy 焊板子调温湿度节点的一天 🦀',
    uploadedAt: '2026-11-28T15:40:00Z',
  },
  {
    id: 'pic-go-python',
    url: '/media/v2/images/covers/go-python.jpg',
    description: '窗外樱花正开着，和 Go / Python 小玩偶一起写网关 ☕',
    uploadedAt: '2026-10-19T09:15:00Z',
  },
  {
    id: 'pic-avatar',
    url: '/media/v2/images/avatar.jpg',
    description: 'cpxjazz 的暖杏樱粉小猫头像 🌸',
    uploadedAt: '2026-09-05T18:00:00Z',
  },
  {
    id: 'pic-sakura-street',
    url: '/media/v2/images/pictures/sakura-sunset.jpg',
    description: '傍晚的橘粉云朵和漂落的樱花，听着 Jazz 放空一下午 🌇',
    uploadedAt: '2026-08-14T17:50:00Z',
  },
  {
    id: 'pic-vinyl-cafe',
    url: '/media/v2/images/pictures/vinyl-cafe.jpg',
    description: '夜晚的黑胶爵士角落与呼呼大睡的小白猫 🎵',
    uploadedAt: '2026-06-08T22:30:00Z',
  },
]
