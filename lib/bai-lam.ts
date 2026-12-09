// Bài làm CHI TIẾT của bài xếp lớp (Long 09/12/2026: "muốn có link bấm vào xem trực tiếp học sinh đã làm gì trên web").
// Lúc em nộp, máy chủ cất nguyên bài làm (từng câu em chọn/viết, thời gian từng phần, link ghi âm) thành 1 file JSON trong
// kho R2 RIÊNG TƯ `longielts-recordings` (binding RECORDINGS), khoá `bai-lam/<mã>.json`. Mã ngẫu nhiên 22 ký tự (128 bit) —
// link /bai-lam/<mã> chỉ nằm trong sổ Khảo sát test (dòng đầu ô "CHI TIẾT BÀI XẾP LỚP MỚI", phần làm tiếp: đầu khối trong
// ô "PHẦN NÂNG CAO"), ai có link là xem được (Long chọn, không bắt đăng nhập). /api/recording chỉ mở khoá `recordings/…`,
// nên không ai đọc thẳng được file JSON này.
// Bài nộp TRƯỚC 09/12/2026 không có link: trước đó web không giữ từng câu, chỉ ghi điểm tổng vào sổ.
// Chạy `next dev` trên máy (không có R2): cất vào thư mục .bai-lam-dev/ (đã nằm ngoài git) để thử trang.
import type { KetQuaDich } from './xep-lop/cham-dich'

export interface BaiLamPhanTuCham {
  /** Câu em trả lời: số câu → chữ em chọn/gõ. */
  answers: Record<number, string>
  /** Số giây em ở trong phần này (đồng hồ của khung làm bài). */
  seconds?: number
  /** Em đã bấm Hoàn thành phần này chưa. */
  submitted?: boolean
}

export interface BaiLamRecord {
  v: 1
  code: number
  studentName: string
  studentPhone: string
  /** Giờ Việt Nam dạng chữ, giống cột E/ô chi tiết trong sổ. */
  submittedAt: string
  submittedIso: string
  /** Bài này làm tiếp ngay sau bài nào (vd 45 sau 34). */
  noiTiep?: number
  suggestedClass?: string
  /** Phần máy chấm: mã phần (vd "nghe", "doc") → câu trả lời. */
  auto: Record<string, BaiLamPhanTuCham>
  /** Phần thầy chấm: "<mã phần>:<mã câu>" → chữ em viết. */
  open: Record<string, string>
  /** Phần Nói: mã câu → link nghe lại. */
  speaking: Record<string, string>
  missingParts?: string[]
  /** AI chấm nháp phần dịch bài 3-4 (chỉ khi phần máy chấm đạt ngưỡng mời làm tiếp). */
  dich34?: KetQuaDich | null
}

interface R2Like {
  get(key: string): Promise<{ text(): Promise<string> } | null>
  put(key: string, value: string, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>
}

const DEV_DIR = '.bai-lam-dev'

async function kho(): Promise<R2Like | null> {
  // next dev trên máy: luôn dùng thư mục .bai-lam-dev (kho R2 giả lập của wrangler, nếu có, thì trống).
  if (process.env.NODE_ENV === 'development') return null
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const ctx = await getCloudflareContext({ async: true })
    const r2 = (ctx.env as unknown as { RECORDINGS?: R2Like }).RECORDINGS
    return r2 ?? null
  } catch {
    return null
  }
}

/** Mã link: 16 byte ngẫu nhiên → base64url 22 ký tự. */
export function maBaiLamMoi(): string {
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const MA_HOP_LE = /^[A-Za-z0-9_-]{22}$/

/** Cất bài làm, trả mã link; lỗi thì trả null (bài vẫn ghi sổ bình thường, chỉ thiếu link). */
export async function luuBaiLam(rec: BaiLamRecord): Promise<string | null> {
  const id = maBaiLamMoi()
  const body = JSON.stringify(rec)
  try {
    const r2 = await kho()
    if (r2) {
      await r2.put(`bai-lam/${id}.json`, body, { httpMetadata: { contentType: 'application/json; charset=utf-8' } })
      return id
    }
    if (process.env.NODE_ENV === 'development') {
      const fs = await import('node:fs/promises')
      await fs.mkdir(DEV_DIR, { recursive: true })
      await fs.writeFile(`${DEV_DIR}/${id}.json`, body, 'utf8')
      return id
    }
    console.error('luuBaiLam: không có kho R2 (RECORDINGS) — bài này không có link xem chi tiết.')
    return null
  } catch (err) {
    console.error('luuBaiLam: cất bài làm lỗi:', err)
    return null
  }
}

export async function docBaiLam(id: string): Promise<BaiLamRecord | null> {
  if (!MA_HOP_LE.test(id)) return null
  try {
    const r2 = await kho()
    let text: string | null = null
    if (r2) {
      const obj = await r2.get(`bai-lam/${id}.json`)
      text = obj ? await obj.text() : null
    } else if (process.env.NODE_ENV === 'development') {
      const fs = await import('node:fs/promises')
      text = await fs.readFile(`${DEV_DIR}/${id}.json`, 'utf8').catch(() => null)
    }
    return text ? (JSON.parse(text) as BaiLamRecord) : null
  } catch (err) {
    console.error('docBaiLam lỗi:', err)
    return null
  }
}

/** Link đặt trong sổ: luôn tên miền chính; chạy thử trên máy thì giữ localhost. */
export function linkBaiLam(id: string, origin: string): string {
  const base = /localhost|127\.0\.0\.1/.test(origin) ? origin : 'https://test.longielts.website'
  return `${base}/bai-lam/${id}`
}
