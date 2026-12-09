import { NextRequest, NextResponse } from 'next/server'
import { saveTestResult, TestSubmission, findStudent, listClassesForLevel } from '@/lib/google-sheets'
import { sendResultToLong, EmailExtras } from '@/lib/email'
import { oauthUserFromEnv } from '@/lib/google-lite'
import {
  suggestClassFromScores,
  getClassSpecialNotice,
  analyzeWriting,
  getLevelFeedback,
  estimateGradeFromDOB,
} from '@/lib/test-logic'
import { goiYXepLop, LEN_45_TU_34, type XepLopPayload } from '@/lib/xep-lop/goi-y'
import { chamDich34, type KetQuaDich } from '@/lib/xep-lop/cham-dich'
import { luuBaiLam, linkBaiLam, type BaiLamRecord } from '@/lib/bai-lam'

// 26/10/2026: trên Cloudflare không có khoá Resend — email gửi bằng Gmail của thầy (xem sendMail trong lib/email.ts).
// Trước đây chỉ kiểm khoá Resend nên từ lúc chuyển sang Cloudflare email kết quả bị bỏ qua.
function canSendMail(): boolean {
  const resend = process.env.RESEND_API_KEY || ''
  return (!!resend && !resend.includes('placeholder')) || !!oauthUserFromEnv()
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Bài nộp không có cả tên lẫn SĐT (không phải học sinh thật) → từ chối, không ghi sổ, không gửi thư (02/12/2026:
    // một lần dò máy gửi bài rỗng đã tạo 7 dòng trống + 7 thư "[Học viên mới]" không tên).
    if (!String(body?.studentName || '').trim() && !String(body?.studentPhone || '').trim()) {
      return NextResponse.json({ error: 'Thiếu họ tên và số điện thoại.' }, { status: 400 })
    }

    // Look up student to get exam date, target band, level (needed for class logic + email)
    const studentRecord = await findStudent(body.studentName || '', body.studentPhone || '')
    const examDate    = studentRecord?.examDate   || ''
    const targetBand  = studentRecord?.targetBand  || ''
    const studentLevel = studentRecord?.level      || ''
    const studyTime   = studentRecord?.studyTime   || ''
    const dob         = studentRecord?.dob         || ''
    const workplace   = studentRecord?.workplace   || ''
    const learningFormat = studentRecord?.learningFormat || ''
    const schedule    = studentRecord?.schedule    || ''
    const ieltsStudied = studentRecord?.ieltsStudied || ''
    const gradeEstimate = estimateGradeFromDOB(dob)

    // Bài xếp lớp theo cấp (17/11/2026): gợi ý tạm từ phần máy chấm; Viết/Nói thầy chấm sau.
    // Bài 3-4 điểm máy chấm cao (Long 02/12/2026): AI chấm nháp 4 câu dịch ngay lúc nộp để quyết định mời làm tiếp bài 4-5.
    let dich34: KetQuaDich | null = null
    const xl = body.xepLop as XepLopPayload | undefined
    if (xl && Number(xl.code) === 34 && !(xl.chuaLam ?? 0)) {
      const tong = Object.values(xl.categories || {}).reduce((a, d) => a + (d?.score ?? 0), 0)
      if (tong >= LEN_45_TU_34.tong) {
        const open = (body.openAnswers || {}) as Record<string, string>
        const traLoi = Object.fromEntries(
          Object.entries(open)
            .filter(([k]) => k.startsWith('dich:'))
            .map(([k, v]) => [k.slice(5), String(v ?? '')])
        )
        dich34 = await chamDich34(traLoi)
      }
    }
    const xepLop = xl ? goiYXepLop(xl, { dich34 }) : null
    // Bài làm tiếp ngay sau bài chính (vd 3-4 → 4-5): ghi nối vào cột phần thêm, không đè điểm bài trước.
    const noiTiep = Number(body.noiTiep) || 0

    // Calculate suggested class from actual test scores + exam date
    const suggestedClass = xepLop ? xepLop.suggestedClass : suggestClassFromScores(
      {
        testLevel:      body.testLevel,
        grammarScore:   body.grammarScore,
        vocabScore:     body.vocabScore,
        readingScore:   body.readingScore,
        listeningS1:    body.listeningS1,
        listeningS2:    body.listeningS2,
        listeningScore: body.listeningScore,
      },
      examDate
    )

    // Special notice: weak Test-2 student placed in higher class due to deadline
    const specialNotice = xepLop ? null : getClassSpecialNotice(body.testLevel, body.readingScore, examDate)

    // Writing analysis (general — word count, vocab, grammar)
    const task2Analysis = body.writingTask2 && !xepLop
      ? analyzeWriting(body.writingTask2, 250)
      : undefined
    const task1Analysis = body.writingTask1
      ? analyzeWriting(body.writingTask1, 150)
      : undefined

    // General level feedback for the student result page
    const levelFeedback = xepLop ? xepLop.feedback : getLevelFeedback(body.testLevel, {
      grammarScore:   body.grammarScore,
      vocabScore:     body.vocabScore,
      readingScore:   body.readingScore,
      listeningScore: body.listeningScore,
    })

    const submittedAt = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

    // Bài xếp lớp: cất nguyên bài làm (từng câu, thời gian, ghi âm) để thầy bấm link trong sổ xem lại (Long 09/12/2026).
    // Cất lỗi → bài vẫn ghi sổ như cũ, chỉ thiếu link.
    let linkBai: string | undefined
    if (xl) {
      const rec: BaiLamRecord = {
        v: 1,
        code: Number(xl.code),
        studentName: String(body.studentName || ''),
        studentPhone: String(body.studentPhone || ''),
        submittedAt,
        submittedIso: new Date().toISOString(),
        noiTiep: noiTiep || undefined,
        suggestedClass: xepLop?.suggestedClass,
        auto: (body.baiLam && typeof body.baiLam === 'object' ? body.baiLam : {}) as BaiLamRecord['auto'],
        open: (body.openAnswers && typeof body.openAnswers === 'object' ? body.openAnswers : {}) as Record<string, string>,
        speaking: (body.speaking && typeof body.speaking === 'object' ? body.speaking : {}) as Record<string, string>,
        missingParts: Array.isArray(body.missingParts) ? body.missingParts : [],
        dich34,
      }
      const id = await luuBaiLam(rec)
      if (id) linkBai = linkBaiLam(id, req.nextUrl.origin)
    }

    const submission: TestSubmission = {
      studentName:    body.studentName   || '',
      studentPhone:   body.studentPhone  || '',
      testLevel:      body.testLevel,
      grammarScore:   body.grammarScore,
      vocabScore:     body.vocabScore,
      readingScore:   body.readingScore,
      listeningS1:    body.listeningS1,
      listeningS2:    body.listeningS2,
      listeningScore: body.listeningScore,
      writingTask1:   body.writingTask1,
      writingTask2:   body.writingTask2,
      recordingUrl:   body.recordingUrl,
      suggestedClass,
      testTypeLabel:  body.testTypeLabel ? `${body.testTypeLabel}${noiTiep ? ` · làm tiếp sau bài ${String(noiTiep).replace(/^(\d)(\d)$/, '$1-$2')}` : ''}` : undefined,
      ghiVaoPhanThem: noiTiep > 0,
      detail:         xepLop?.detail,
      linkBaiLam:     linkBai,
      submittedAt,
    }

    // Save to Google Sheet
    await saveTestResult(submission)

    // Send email to Long (skip only when Resend key is a placeholder)
    // Bài xếp lớp chính 3-4/4-5/5-6 (Long 17/11/2026): KHÔNG gửi thư ở đây — mỗi em chỉ 1 thư, do máy đề xuất xếp lớp
    // (routine mỗi giờ 7h10–22h10) gửi sau khi so lịch rảnh và ghi ô P. Phần nâng cao / phần thêm vẫn gửi thư như cũ.
    // Bài làm tiếp (vd 4-5 sau bài 3-4) gửi thư như phần thêm: máy xếp lớp có thể đã chạy xong cho bài trước.
    const routineSendsMail = [34, 45, 56].includes(Number(body.testLevel)) && !noiTiep
    if (canSendMail() && !routineSendsMail) {
      const extras: EmailExtras = {
        examDate,
        targetBand,
        studentLevel,
        studyTime,
        dob,
        workplace,
        learningFormat,
        ieltsStudied,
        schedule,
        gradeEstimate,
        specialNotice,
        classOptions: xepLop
          ? await listClassesForLevel(
              suggestedClass.includes('3-4') ? '3-4' : suggestedClass.includes('5-6') ? '5-6' : '4-5'
            )
          : undefined,
        missingParts: Array.isArray(body.missingParts) ? body.missingParts : [],
        writingFeedback: {
          task1: task1Analysis,
          task2: task2Analysis,
        },
      }
      // Bài đã lưu vào sổ rồi — email lỗi thì chỉ ghi log, không báo lỗi cho học sinh.
      try {
        await sendResultToLong(submission, extras)
      } catch (mailErr) {
        console.error('submit-test: gửi email kết quả cho thầy thất bại:', mailErr)
      }
    } else {
      console.log('[DEV] Email skipped — chưa có RESEND_API_KEY hay khoá Google (GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN)')
    }

    return NextResponse.json({
      success: true,
      suggestedClass,
      // Bài 5-6: Nghe + Đọc cao → trang làm bài chuyển thẳng sang phần thêm 20 phút (Long 02/12/2026).
      // Web mời làm tiếp ngay (Long 02/12/2026): 34 → bài 4-5, 45 → phần nâng cao, 56 → phần thêm.
      moiTiep: xepLop?.moiTiep ?? null,
      moiTiepDiem: xepLop?.moiTiepDiem ?? null,
      specialNotice: specialNotice || null,
      levelFeedback,
      writingFeedback: {
        task1: task1Analysis || null,
        task2: task2Analysis || null,
      },
    })
  } catch (err) {
    console.error('submit-test error:', err)
    return NextResponse.json({ error: 'Lỗi khi lưu kết quả. Vui lòng thử lại.' }, { status: 500 })
  }
}
