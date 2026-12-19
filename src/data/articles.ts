import type { BlogPost } from '@/types/site'

export const DEFAULT_ARTICLES: BlogPost[] = [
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
