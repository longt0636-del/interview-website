// 1/2 = bài cũ (Oxford mất gốc / partial) — từ 17/11/2026 không còn tự giao.
// 34/45/56 = bài xếp lớp theo cấp; 451 = phần nâng cao 4-5; 561 = phần thêm 5-6 (thầy gõ chỉ định rồi gửi link); 3 = Test full.
export type TestLevel = 1 | 2 | 3 | 34 | 45 | 56 | 451 | 561

export interface StudentRecord {
  name: string
  phone: string
  dob: string            // col F: Ngày tháng năm sinh
  level: string          // col G: Mất gốc / Cơ bản / Trung bình / Khá / Giỏi
  ieltsStudied: string   // col V: Bạn đã từng học IELTS bao giờ chưa?
  ieltsTested: string    // col AF: Bạn đã từng thi IELTS bao giờ chưa?
  examDate: string       // col X: Bạn dự kiến thi IELTS vào thời điểm nào?
  targetBand: string     // col Z: Band IELTS bạn đang hướng tới
  skills: string         // col J: Kỹ năng muốn tập trung
  studyTime: string      // col N: Thời gian học mỗi ngày
  bestTime: string       // col O: Thời gian học tốt nhất
  workplace: string      // col S: Nơi học tập hoặc làm việc hiện tại
  learningFormat: string // col AD: Bạn thích học hình thức nào?
  testOverride: string   // cột "BÀI TEST CHỈ ĐỊNH" — thầy gõ tay để ép loại bài test
  schedule: string       // câu "Lịch trong tuần của con…" (thêm 26/10/2026) — tìm theo TÊN cột, không theo vị trí
  rowIndex: number
}

// Ước tính "học lớp mấy" từ ngày sinh, theo quy tắc tuyển sinh VN
// (xếp lớp theo NĂM sinh, không theo ngày/tháng cụ thể — lớp 1 vào năm tròn 6 tuổi).
export function estimateGradeNumberFromDOB(dobStr: string): number | null {
  if (!dobStr) return null

  const match = dobStr.trim().match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})|(\d{4})[/\-](\d{1,2})[/\-](\d{1,2})/)
  const birthYear = match ? parseInt(match[3] || match[4]) : NaN
  if (!birthYear || Number.isNaN(birthYear)) return null

  const now = new Date()
  // Năm học VN bắt đầu tháng 9 — trước tháng 9 vẫn tính là năm học bắt đầu từ tháng 9 năm trước
  const schoolYearStart = now.getMonth() + 1 >= 9 ? now.getFullYear() : now.getFullYear() - 1
  return schoolYearStart - birthYear - 5
}

export function estimateGradeFromDOB(dobStr: string): string {
  const grade = estimateGradeNumberFromDOB(dobStr)
  if (grade === null) return ''

  if (grade < 1) return 'Chưa vào lớp 1'
  if (grade > 12) return 'Đã tốt nghiệp THPT / người đi làm'
  return `Lớp ${grade}`
}

// Học sinh THCS = lớp 6–9 (cấp 2), suy ra từ năm sinh ở cột F.
// Không có ngày sinh hợp lệ thì trả về false để các luật phía sau xử lý như cũ.
export function isSecondarySchoolStudent(dobStr: string): boolean {
  const grade = estimateGradeNumberFromDOB(dobStr)
  return grade !== null && grade >= 6 && grade <= 9
}

function monthsUntilExam(examDateStr: string): number | null {
  if (!examDateStr) return null
  const now = new Date()
  const lower = examDateStr.toLowerCase()

  // "Trong 3–4 tháng tới" style multiple-choice responses → use midpoint
  const rangeMatch = lower.match(/trong\s*(\d+)[–\-]\s*(\d+)\s*tháng/)
  if (rangeMatch) {
    return (parseInt(rangeMatch[1]) + parseInt(rangeMatch[2])) / 2
  }

  // "Trong X tháng tới"
  const singleMatch = lower.match(/trong\s*(\d+)\s*tháng/)
  if (singleMatch) {
    return parseInt(singleMatch[1])
  }

  // "tháng X/YYYY" specific month
  const monthMatch = lower.match(/tháng\s*(\d{1,2})\s*[/\-]?\s*(\d{4})/)
  if (monthMatch) {
    const month = parseInt(monthMatch[1]) - 1
    const year = parseInt(monthMatch[2])
    const target = new Date(year, month, 1)
    return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30))
  }

  // Standard date string
  const parsed = new Date(examDateStr)
  if (!isNaN(parsed.getTime())) {
    return Math.round((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30))
  }

  return null
}

// ── "Đã học IELTS thật sự chưa?" ───────────────────────────────────────────
// Cột V ("Bạn đã từng học IELTS bao giờ chưa?") và AF ("…đã từng thi IELTS…?") là chữ tự do.
// Luật thầy chốt 01/12/2026 cho em thi trong 5–6 tháng: chỉ tính là ĐÃ HỌC khi
//   • học IELTS (trung tâm/lớp) từ 3 tháng trở lên, hoặc
//   • đã thi IELTS thật (có điểm / "thi rồi"; thi thử không tính).
// KHÔNG tính: tự học (YouTube, tại nhà), học vài buổi, dưới 3 tháng, trả lời mơ hồ "Có"/"Dạ rồi ạ".

const LEAD_FILLER = /^((dạ|da|em|e|con|cháu|mình|tôi|tớ|đã)[\s,.!]+)+/u
// "chx", "chuw", "ch ạ"… là cách gõ tắt/gõ nhầm của "chưa"
const NEGATIVE_START = /^(chưa|chua|chx|chuw|chauw|ch|không|khong|ko|k|no)(?=$|[\s.,;:!?()\-–])/u
const SELF_STUDY = /tự\s*học|youtube|trên\s*mạng|qua\s*mạng/u
const TAUGHT_BY_SOMEONE = /trung\s*tâm|center|khóa|khoá|thầy|cô(?=$|[\s.,])|gia\s*sư|lớp\s*học|course/u

const WORD_NUM: Record<string, number> = {
  'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9, 'mười': 10,
}
const NUM = '(\\d+(?:[.,]\\d+)?|một|hai|ba|bốn|sáu|bảy|tám|chín|mười)'

function cleanAnswer(raw: string): string {
  return (raw || '').normalize('NFC').trim().toLowerCase().replace(LEAD_FILLER, '')
}

function toNum(s: string): number {
  return WORD_NUM[s] ?? parseFloat(s.replace(',', '.'))
}

/** Ước tính số tháng đã học IELTS từ câu trả lời tự do. 0 = không đọc ra được. */
export function monthsStudiedIelts(raw: string, now: Date = new Date()): number {
  const t = cleanAnswer(raw)
  let best = 0
  const take = (m: number) => { if (Number.isFinite(m) && m > best) best = m }

  if (/nửa\s*năm/u.test(t)) take(6)
  // "2 năm", "gần 2 năm", "1,5 năm" — bỏ "tháng 10 năm 2025" (năm theo sau là số) và "lớp 10 năm…"
  for (const m of t.matchAll(new RegExp(`(?<!(?:lớp|tháng|t)\\s*)${NUM}\\s*năm(?!\\s*\\d)`, 'gu'))) take(toNum(m[1]) * 12)
  // "3 tháng", "hơn 1 tháng"
  for (const m of t.matchAll(new RegExp(`${NUM}\\s*tháng`, 'gu'))) take(toNum(m[1]))
  // "học từ tháng 10 năm 2025", "bắt đầu học từ t7/2025"
  for (const m of t.matchAll(/(?:từ|bắt\s*đầu)\D{0,15}?(?:tháng|t)\s*(\d{1,2})\s*(?:[/\-.]|năm|\s)\s*(\d{4})/gu)) {
    take((now.getFullYear() - parseInt(m[2])) * 12 + (now.getMonth() + 1 - parseInt(m[1])))
  }
  // "học từ năm 2024"
  for (const m of t.matchAll(/(?:từ|bắt\s*đầu)\D{0,10}?năm\s*(\d{4})/gu)) take((now.getFullYear() - parseInt(m[1])) * 12)
  // "năm 2023-2024"
  for (const m of t.matchAll(/(\d{4})\s*[-–]\s*(\d{4})/gu)) {
    const a = parseInt(m[1]), b = parseInt(m[2])
    if (a >= 2000 && b > a) take((b - a) * 12)
  }
  return best
}

/** Cột AF: đã thi IELTS thật (không phải thi thử)? */
export function hasTakenRealIeltsExam(raw: string): boolean {
  const t = cleanAnswer(raw)
  if (!/[\p{L}\d]/u.test(t)) return false
  if (NEGATIVE_START.test(t)) return false
  if (/thử|test|mock/u.test(t)) return false
  return true
}

/** Luật 5–6 tháng: đã học IELTS ≥3 tháng (không phải tự học) hoặc đã thi IELTS thật. */
export function hasSeriousIeltsBackground(ieltsStudied: string, ieltsTested: string, now: Date = new Date()): boolean {
  if (hasTakenRealIeltsExam(ieltsTested)) return true

  const t = cleanAnswer(ieltsStudied)
  if (!t || NEGATIVE_START.test(t)) return false
  // Cột V có ghi đã thi thật và có điểm: "Thi 2019 được 6.0", "đã học và đạt 6.5"
  if (!/thử/u.test(t) && /(?:thi|đạt)[^\n]{0,30}?\b[3-9][.,][05]\b/u.test(t)) return true
  if (SELF_STUDY.test(t) && !TAUGHT_BY_SOMEONE.test(t)) return false
  return monthsStudiedIelts(t, now) >= 3
}

// Manual override typed by the teacher in the "BÀI TEST CHỈ ĐỊNH" column.
// Accepts "1"/"2"/"3", "test 2", or the sheet labels ("test mất gốc" / "partial test" / "test full").
export function parseTestOverride(raw: string): TestLevel | null {
  const text = (raw || '').trim().toLowerCase().normalize('NFC')
  if (!text) return null

  // Bài xếp lớp mới (17/11/2026) — xét trước, vì "3-4" có chữ số 3 trùng mã Test full.
  const nangCao = text.includes('nâng cao') || text.includes('nang cao')
  const them = text.includes('thêm') || text.includes('them')
  if (/4\s*[-–.]?\s*5/.test(text)) return nangCao ? 451 : 45
  if (/5\s*[-–.]?\s*6/.test(text)) return them ? 561 : 56
  if (/3\s*[-–.]?\s*4/.test(text)) return 34
  if (text.includes('full')) return 3

  // Chữ cũ của cột chỉ định: nay chuyển sang bài mới tương ứng (Long 17/11/2026: thay bài cũ).
  if (text.includes('mất gốc')) return 34
  if (text.includes('partial')) return 56
  const digit = text.match(/\b([123])\b/)
  if (digit) return ({ 1: 34, 2: 56, 3: 3 } as const)[parseInt(digit[1]) as 1 | 2 | 3]

  return null
}

export function determineTestLevel(student: StudentRecord): TestLevel {
  // Teacher's manual assignment always wins over the automatic rules below
  const override = parseTestOverride(student.testOverride)
  if (override) return override

  // Học sinh cấp 2 (lớp 6–9) luôn làm bài xếp lớp Nền Tảng 3-4, bất kể lịch thi hay trình độ tự khai
  // — chỉ cột "BÀI TEST CHỈ ĐỊNH" ở trên mới ghi đè được luật này. (Long 17/11/2026: cấp 2 không làm bài 5-6.)
  if (isSecondarySchoolStudent(student.dob)) return 34

  const months = monthsUntilExam(student.examDate)

  // Primary rule: exam coming up within 4 months → full test (Test 3) immediately
  if (months !== null && months <= 4) return 3

  // Thi trong 5–6 tháng (luật thầy chốt 01/12/2026): đã học IELTS ≥3 tháng hoặc đã thi thật → Test full,
  // còn lại → bài xếp lớp 5-6 cho tất cả (bài thay Partial test cũ), không xét trình độ tự khai.
  // Cấp 2 đã rẽ sang 3-4 ở trên nên không tới đây.
  if (months !== null && months <= 6) {
    return hasSeriousIeltsBackground(student.ieltsStudied, student.ieltsTested) ? 3 : 56
  }

  // Theo trình độ tự khai + lớp (Long 17/11/2026):
  //   mất gốc / cơ bản → 3-4 · khá / giỏi hoặc đang học lớp 11 → 5-6 · còn lại (trung bình, lớp 10/12, đi làm) → 4-5
  const lvl = student.level.toLowerCase()
  if (lvl.includes('mất gốc') || lvl.includes('cơ bản')) return 34
  if (lvl.includes('khá') || lvl.includes('giỏi')) return 56
  if (estimateGradeNumberFromDOB(student.dob) === 11) return 56

  return 45
}

export interface WritingAnalysis {
  wordCount: number
  hasEnoughWords: boolean
  vocabLevel: string
  grammarNote: string
}

export interface LevelFeedback {
  headline: string
  detail: string
}

/** Analyze a writing submission for word count, vocab complexity, and sentence variety. */
export function analyzeWriting(text: string, minWords: number): WritingAnalysis {
  if (!text || !text.trim()) {
    return {
      wordCount: 0,
      hasEnoughWords: false,
      vocabLevel: 'Chưa có bài viết',
      grammarNote: 'Chưa có bài viết',
    }
  }
  const words = text.trim().split(/\s+/).filter(Boolean)
  const wordCount = words.length
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0)
  const avgSentenceLength = wordCount / Math.max(sentences.length, 1)
  // Complex words: length > 7 letters (rough indicator of academic vocabulary)
  const complexWords = words.filter(w => w.replace(/[^a-zA-Z]/g, '').length > 7).length
  const complexRatio = complexWords / Math.max(wordCount, 1)

  const vocabLevel =
    complexRatio > 0.22
      ? 'Từ vựng đa dạng, phù hợp với yêu cầu IELTS'
      : complexRatio > 0.12
      ? 'Từ vựng ở mức trung bình — có thể phong phú hơn'
      : 'Từ vựng cơ bản — nên bổ sung từ học thuật'

  const grammarNote =
    avgSentenceLength > 18
      ? 'Cấu trúc câu đa dạng, sử dụng câu phức tốt'
      : avgSentenceLength > 11
      ? 'Cấu trúc câu trung bình — có thể thêm câu phức'
      : 'Câu văn ngắn và đơn giản — nên luyện câu phức hơn'

  return { wordCount, hasEnoughWords: wordCount >= minWords, vocabLevel, grammarNote }
}

/** Return a general (non-score-specific) level headline + detail for the student result page. */
export function getLevelFeedback(
  testLevel: number,
  submission: {
    grammarScore?: string
    vocabScore?: string
    readingScore?: string
    listeningScore?: string
  }
): LevelFeedback {
  if (testLevel === 1) {
    const g = parseRawScore(submission.grammarScore || '')
    const v = parseRawScore(submission.vocabScore   || '')
    return (g + v) >= 55
      ? { headline: 'Nền tảng đang hình thành', detail: 'Bạn có vốn từ và ngữ pháp cơ bản, sẵn sàng bắt đầu lộ trình IELTS có cấu trúc.' }
      : { headline: 'Cần củng cố nền tảng', detail: 'Bạn đang ở giai đoạn đặt nền tảng tiếng Anh — đây là khởi điểm quan trọng trước khi luyện IELTS chuyên sâu.' }
  }
  if (testLevel === 2) {
    const r = parseRawScore(submission.readingScore || '')
    if (r >= 10) return { headline: 'Trình độ khá', detail: 'Kỹ năng đọc hiểu và ngôn ngữ của bạn khá tốt. Lớp luyện IELTS chuyên sâu sẽ giúp bạn đạt band mục tiêu nhanh hơn.' }
    if (r >= 5)  return { headline: 'Trình độ trung bình', detail: 'Bạn có nền tảng cơ bản và đang phát triển kỹ năng IELTS. Cần luyện thêm Reading và Listening để tăng band.' }
    return { headline: 'Cần cải thiện', detail: 'Bạn cần tập trung củng cố từ vựng và ngữ pháp để sẵn sàng cho các kỹ năng IELTS chuyên sâu.' }
  }
  if (testLevel === 3) {
    const r = parseRawScore(submission.readingScore   || '')
    const l = parseRawScore(submission.listeningScore || '')
    const rBand = test3Band(submission.readingScore || '')
    const lBand = test3Band(submission.listeningScore || '')
    const avg = r > 0 && l > 0 ? (rBand + lBand) / 2 : Math.max(rBand, lBand)
    if (avg >= 7.0) return { headline: 'Trình độ giỏi', detail: 'Kỹ năng IELTS của bạn rất vững. Cần luyện sâu Writing và Speaking để chốt band mục tiêu.' }
    if (avg >= 5.5) return { headline: 'Trình độ khá', detail: 'Bạn có nền tảng IELTS tốt. Cần tinh chỉnh kỹ năng và luyện đề thật để nâng band đúng mục tiêu.' }
    return { headline: 'Đang phát triển', detail: 'Bạn có nền tảng nhất định nhưng cần rèn luyện thêm để chạm đến target band.' }
  }
  return { headline: 'Kết quả đã ghi nhận', detail: 'Thầy Long sẽ xem xét chi tiết và tư vấn lộ trình phù hợp nhất.' }
}

/**
 * If a student scored weak (reading ≤ 4/13) on Test 2 but has an urgent deadline,
 * they are placed in Căn Bản instead of their natural Nền Tảng level.
 * Return a notice string to surface this mismatch.
 */
export function getClassSpecialNotice(
  testLevel: number,
  readingScore: string | undefined,
  examDate: string
): string | null {
  if (testLevel !== 2) return null
  const months = monthsUntilExam(examDate)
  const isUrgent = months !== null && months <= 12
  if (!isUrgent) return null
  const reading = parseRawScore(readingScore || '')
  if (reading < 5) {
    return 'Lưu ý: Năng lực thực tế của học viên phù hợp với lớp Nền Tảng (3–4), nhưng do thời gian thi gấp, đề xuất vào lớp Căn Bản (4–5) để đẩy nhanh tiến độ.'
  }
  return null
}

export function suggestClass(testLevel: TestLevel, studentLevel: string): string {
  const lvl = studentLevel.toLowerCase()
  if (testLevel === 34) return 'IELTS Nền Tảng (Trình độ 3-4)'
  if (testLevel === 45 || testLevel === 451) return 'IELTS Căn Bản (Trình độ 4-5)'
  if (testLevel === 56 || testLevel === 561) return 'Complete IELTS (Trình độ 5-6+)'
  if (testLevel === 1 || lvl.includes('mất gốc') || lvl.includes('cơ bản')) {
    return 'IELTS Nền Tảng (Trình độ 3-4)'
  }
  if (testLevel === 2 || lvl.includes('trung bình') || lvl.includes('khá')) {
    return 'IELTS Căn Bản (Trình độ 4-5)'
  }
  return 'Complete IELTS (Trình độ 5-6+)'
}

// Điểm Test 3 → band. Trang Test 3 luôn gửi "số câu đúng/40" — KHÔNG đoán theo độ lớn của số: trước 26/10/2026 mọi điểm
// ≤ 10 bị coi là band, nên em 8/40 Reading + 5/40 Listening được xếp "Trình độ khá", gợi ý Complete IELTS 5-6+.
// Chỉ chuỗi không có "/" (điểm thầy nhập tay kiểu cũ) mới còn đoán: ≤ 10 là band, > 10 là số câu /40.
function test3Band(scoreStr: string): number {
  const m = scoreStr.replace(',', '.').match(/^\s*(\d+\.?\d*)\s*\/\s*(\d+)/)
  if (m) return (parseFloat(m[1]) / (parseFloat(m[2]) || 40)) * 9
  const n = parseRawScore(scoreStr)
  return n > 10 ? (n / 40) * 9 : n
}

// Parse a score string like "9/13", "8,5", "8.5", or "8" → numeric value
function parseRawScore(scoreStr: string): number {
  if (!scoreStr) return 0
  const cleaned = scoreStr.replace(',', '.').trim()
  const slashMatch = cleaned.match(/^(\d+\.?\d*)\//)
  if (slashMatch) return parseFloat(slashMatch[1])
  return parseFloat(cleaned) || 0
}

/**
 * Suggest a class based on ACTUAL test scores + time until exam.
 * Called after the student submits results, so we have real data.
 *
 * Time rules (per Long's instruction):
 *   ≤ 12 months → bump up one level (urgency)
 *   12–18 months → follow scores, Road to IELTS only if strong
 *   > 18 months → purely score-based
 *
 * Test 2 thresholds (reading /13):
 *   ≥ 10 → strong, ≥ 5 → medium, < 5 → weak
 *
 * Test 3 thresholds:
 *   Scores > 10 are treated as raw /40; ≤ 10 as IELTS band.
 *   Effective band ≥ 5.0 → Road to IELTS.
 */
export function suggestClassFromScores(
  submission: {
    testLevel: number
    grammarScore?: string
    vocabScore?: string
    readingScore?: string
    listeningS1?: string
    listeningS2?: string
    listeningScore?: string
  },
  examDate: string
): string {
  const months = monthsUntilExam(examDate)
  const isUrgent   = months !== null && months <= 12
  const isModerate = months !== null && months > 12 && months <= 18

  // Test 1 (mất gốc): fundamentals are missing → always Nền Tảng
  if (submission.testLevel === 1) {
    return 'IELTS Nền Tảng (Trình độ 3-4)'
  }

  // Test 2 (partial): Reading /13, Listening S1+S2 /10 each
  if (submission.testLevel === 2) {
    const reading = parseRawScore(submission.readingScore || '')
    const readingLevel = reading >= 10 ? 'high' : reading >= 5 ? 'medium' : 'low'

    if (isUrgent) {
      // < 1 year: bump up
      if (readingLevel === 'low') return 'IELTS Căn Bản (Trình độ 4-5)'
      return 'Complete IELTS (Trình độ 5-6+)'
    }
    if (isModerate) {
      // 1–1.5 years: high score → Road, otherwise Căn Bản
      if (readingLevel === 'high') return 'Complete IELTS (Trình độ 5-6+)'
      return 'IELTS Căn Bản (Trình độ 4-5)'
    }
    // > 1.5 years or no deadline: pure score
    if (readingLevel === 'high')   return 'Complete IELTS (Trình độ 5-6+)'
    if (readingLevel === 'medium') return 'IELTS Căn Bản (Trình độ 4-5)'
    return 'IELTS Nền Tảng (Trình độ 3-4)'
  }

  // Test 3 (full IELTS): reading + listening scores
  if (submission.testLevel === 3) {
    const r = parseRawScore(submission.readingScore  || '')
    const l = parseRawScore(submission.listeningScore || '')
    const rBand = test3Band(submission.readingScore || '')
    const lBand = test3Band(submission.listeningScore || '')
    const avg = r > 0 && l > 0 ? (rBand + lBand) / 2 : Math.max(rBand, lBand)
    if (avg < 5.0) return 'IELTS Căn Bản (Trình độ 4-5)'
    return 'Complete IELTS (Trình độ 5-6+)'
  }

  return 'IELTS Căn Bản (Trình độ 4-5)'
}
