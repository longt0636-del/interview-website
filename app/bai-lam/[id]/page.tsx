// Trang xem BÀI LÀM CHI TIẾT một bài xếp lớp (Long 09/12/2026) — link nằm ở dòng đầu ô "CHI TIẾT BÀI XẾP LỚP MỚI" trong
// sổ Khảo sát test. Đọc file bài làm đã cất lúc nộp (lib/bai-lam.ts) + đề gốc (lib/xep-lop/content-*.ts) rồi bày từng câu:
// em chọn/viết gì, đúng hay sai, đáp án đúng; phần Viết; phần Nói nghe lại ngay trên trang.
// Không có đăng nhập: ai có link là xem (mã link 128 bit, không đoán được); trang không cho máy tìm kiếm lập chỉ mục.
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { docBaiLam, type BaiLamRecord } from '@/lib/bai-lam'
import { isAnswerCorrect } from '@/components/test-exercise/normalize'
import { LocCauSai } from '@/components/xep-lop/LocCauSai'
import type { QuestionGroup, TestSection } from '@/lib/test2-content'
import type { OpenTask, SpeakingItem, XepLopTest } from '@/lib/xep-lop/types'
import { TEST_34 } from '@/lib/xep-lop/content-34'
import { TEST_45 } from '@/lib/xep-lop/content-45'
import { TEST_451 } from '@/lib/xep-lop/content-451'
import { TEST_56 } from '@/lib/xep-lop/content-56'
import { TEST_561 } from '@/lib/xep-lop/content-561'

export const metadata: Metadata = {
  title: 'Bài làm chi tiết · LongIELTS',
  robots: { index: false, follow: false },
}

const TESTS: Record<number, XepLopTest> = { 34: TEST_34, 45: TEST_45, 451: TEST_451, 56: TEST_56, 561: TEST_561 }

type TrangThai = 'dung' | 'sai' | 'trong'

function trangThai(ans: string | undefined, key: string[]): TrangThai {
  if (!ans || !ans.trim()) return 'trong'
  return isAnswerCorrect(ans, key) ? 'dung' : 'sai'
}

const KIEU: Record<TrangThai, { bg: string; border: string; color: string; chu: string }> = {
  dung: { bg: 'var(--mint)', border: 'var(--teal-light)', color: 'var(--navy)', chu: 'Đúng' },
  sai: { bg: '#FDECEC', border: '#F3B4B4', color: '#8A1C1C', chu: 'Sai' },
  trong: { bg: '#FEF3C7', border: '#F5D58A', color: '#7A3E06', chu: 'Bỏ trống' },
}

function DauTrangThai({ t }: { t: TrangThai }) {
  const k = KIEU[t]
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold shrink-0"
      style={{ background: '#fff', color: k.color, border: `1px solid ${k.border}` }}
    >
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
        {t === 'dung' ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : t === 'sai' ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M6 12h12" />}
      </svg>
      {k.chu}
    </span>
  )
}

function thoiGian(s?: number): string {
  if (!s || s < 1) return ''
  const m = Math.floor(s / 60)
  const g = Math.round(s % 60)
  return m ? `${m} phút${g ? ` ${g} giây` : ''}` : `${g} giây`
}

function demTu(t: string) {
  return t.trim() ? t.trim().split(/\s+/).length : 0
}

/** Bảng đáp án của một phần: số câu → các đáp án được chấp nhận. */
function dapAn(section: TestSection): Record<number, string[]> {
  const key: Record<number, string[]> = {}
  for (const g of section.groups) {
    if (g.kind === 'fill') for (const [n, v] of Object.entries(g.answers)) key[+n] = v
    if (g.kind === 'mcq' || g.kind === 'matching') for (const [n, v] of Object.entries(g.answers)) key[+n] = [v]
    if (g.kind === 'mcqMulti') {
      g.numbers.forEach((n, i) => (key[n] = [g.answers[i]]))
    }
  }
  return key
}

function the(children: ReactNode, extra = '') {
  return (
    <section
      className={`bg-white rounded-2xl p-4 sm:p-6 ${extra}`}
      style={{ boxShadow: '0 2px 12px rgba(11,61,92,0.08)' }}
    >
      {children}
    </section>
  )
}

/** Một dòng câu hỏi chọn đáp án (trắc nghiệm / nối): câu hỏi · em chọn · đáp án đúng. */
function DongChon({
  so,
  cauHoi,
  emChon,
  dung,
  t,
  anh,
}: {
  so: number
  cauHoi: string
  emChon: string
  dung: string
  t: TrangThai
  anh?: { src: string; alt: string }
}) {
  const k = KIEU[t]
  return (
    <li
      className={`rounded-xl p-3 border ${t === 'dung' ? 'group-data-[chi-sai=1]:hidden' : ''}`}
      style={{ background: k.bg, borderColor: k.border }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
          <span className="font-mono font-medium mr-1.5" style={{ color: 'var(--navy)' }}>
            {so}.
          </span>
          {cauHoi}
        </p>
        <DauTrangThai t={t} />
      </div>
      {anh && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={anh.src} alt={anh.alt} loading="lazy" className="mt-2 w-full max-w-md rounded-lg border bg-white" style={{ borderColor: k.border }} />
      )}
      <p className="mt-1.5 text-sm" style={{ color: k.color }}>
        Em chọn: <span className="font-semibold">{emChon || '(bỏ trống)'}</span>
        {t !== 'dung' && (
          <>
            {' · '}
            <span style={{ color: 'var(--navy)' }}>
              Đáp án: <span className="font-semibold">{dung}</span>
            </span>
          </>
        )}
      </p>
    </li>
  )
}

function nhanLuaChon(options: { letter: string; label: string }[], letter: string): string {
  if (!letter) return ''
  const o = options.find((x) => x.letter.toLowerCase() === letter.trim().toLowerCase())
  return o && o.label && o.label !== o.letter ? `${o.letter} — ${o.label}` : letter
}

function NhomCau({ g, ans }: { g: QuestionGroup; ans: Record<number, string> }) {
  if (g.kind === 'mcq') {
    return (
      <ul className="space-y-2">
        {g.items.map((it) => (
          <DongChon
            key={it.number}
            so={it.number}
            cauHoi={it.prompt}
            emChon={nhanLuaChon(it.options, ans[it.number] ?? '')}
            dung={nhanLuaChon(it.options, g.answers[it.number])}
            t={trangThai(ans[it.number], [g.answers[it.number]])}
            anh={it.imageSrc ? { src: it.imageSrc, alt: it.imageAlt || '' } : undefined}
          />
        ))}
      </ul>
    )
  }
  if (g.kind === 'matching') {
    return (
      <ul className="space-y-2">
        {g.items.map((it) => (
          <DongChon
            key={it.number}
            so={it.number}
            cauHoi={it.prompt}
            emChon={nhanLuaChon(g.options, ans[it.number] ?? '')}
            dung={nhanLuaChon(g.options, g.answers[it.number])}
            t={trangThai(ans[it.number], [g.answers[it.number]])}
          />
        ))}
      </ul>
    )
  }
  if (g.kind === 'mcqMulti') {
    return (
      <ul className="space-y-2">
        {g.numbers.map((n, i) => (
          <DongChon
            key={n}
            so={n}
            cauHoi={i === 0 ? g.prompt : '(lựa chọn thứ hai)'}
            emChon={nhanLuaChon(g.options, ans[n] ?? '')}
            dung={g.answers.map((l) => nhanLuaChon(g.options, l)).join(' và ')}
            t={trangThai(ans[n], g.answers)}
          />
        ))}
      </ul>
    )
  }
  // Điền từ: giữ nguyên đoạn văn của đề, mỗi chỗ trống là một ô ghi câu em viết (sai thì kèm đáp án).
  return (
    <div className="space-y-2">
      {g.imageSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={g.imageSrc} alt={g.imageAlt || ''} loading="lazy" className="w-full max-w-md rounded-lg border" style={{ borderColor: 'var(--mint)' }} />
      )}
      {g.blocks.map((line, i) => {
        const blanks = line.filter((p) => p.type === 'blank').map((p) => (p.type === 'blank' ? p.number : 0))
        const allOk = blanks.length > 0 && blanks.every((n) => trangThai(ans[n], g.answers[n] || []) === 'dung')
        const hide = blanks.length === 0 || allOk
        return (
          <p
            key={i}
            className={`text-sm leading-8 ${hide ? 'group-data-[chi-sai=1]:hidden' : ''}`}
            style={{ color: blanks.length ? 'var(--ink)' : '#5F6B66' }}
          >
            {line.map((p, j) => {
              if (p.type === 'text') return <span key={j}>{p.value}</span>
              const t = trangThai(ans[p.number], g.answers[p.number] || [])
              const k = KIEU[t]
              const em = ans[p.number]?.trim()
              return (
                <span
                  key={j}
                  className="inline-flex flex-wrap items-baseline gap-x-1 rounded-md px-1.5 mx-0.5 border align-baseline leading-6"
                  style={{ background: k.bg, borderColor: k.border, color: k.color }}
                >
                  <span className="font-mono text-xs opacity-80">({p.number})</span>
                  <span className="font-semibold">{em || '___'}</span>
                  <span className="sr-only">{k.chu}</span>
                  {t !== 'dung' && (
                    <span className="text-xs" style={{ color: 'var(--navy)' }}>
                      → {(g.answers[p.number] || []).join(' / ')}
                    </span>
                  )}
                </span>
              )
            })}
          </p>
        )
      })}
    </div>
  )
}

function PhanTuCham({ section, rec }: { section: TestSection; rec: BaiLamRecord }) {
  const p = rec.auto[section.id]
  const ans = p?.answers ?? {}
  const key = dapAn(section)
  const nums = Object.keys(key).map(Number)
  const dung = nums.filter((n) => trangThai(ans[n], key[n]) === 'dung').length
  const daLam = nums.some((n) => (ans[n] ?? '').trim())
  return the(
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
        <h2 className="font-serif text-xl font-bold" style={{ color: 'var(--navy)' }}>
          {section.label}
        </h2>
        <span className="font-mono text-lg font-medium" style={{ color: 'var(--amber)' }}>
          {dung}/{nums.length}
        </span>
      </div>
      <p className="text-xs mb-4" style={{ color: '#5F6B66' }}>
        {[
          thoiGian(p?.seconds) && `Em làm ${thoiGian(p?.seconds)} (đề cho ${section.timeLabel})`,
          !daLam ? 'Em chưa làm phần này' : p && !p.submitted ? 'Em chưa bấm Hoàn thành phần này' : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {section.passageParagraphs && section.passageParagraphs.length > 0 && (
        <details className="mb-4 rounded-xl border group/doan" style={{ borderColor: 'var(--mint)', background: 'var(--off-white)' }}>
          <summary
            className="min-h-11 flex items-center px-3 text-sm font-semibold cursor-pointer select-none hover:opacity-80 focus-visible:outline-2"
            style={{ color: 'var(--navy)' }}
          >
            Xem đoạn văn của đề{section.passageTitle ? ` · ${section.passageTitle}` : ''}
          </summary>
          <div className="px-3 pb-3 space-y-2 text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
            {section.passageParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </details>
      )}
      <div className="space-y-5">
        {section.groups.map((g, i) => {
          const tieuDe = 'title' in g ? g.title : undefined
          return (
          <div key={i}>
            {(tieuDe || g.instruction) && (
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--navy)' }}>
                {tieuDe ? `${tieuDe} · ` : ''}
                {g.instruction}
              </p>
            )}
            <NhomCau g={g} ans={ans} />
          </div>
          )
        })}
      </div>
    </>
  )
}

function PhanThayCham({ task, rec }: { task: OpenTask; rec: BaiLamRecord }) {
  const diemDich = new Map((rec.dich34?.chiTiet ?? []).map((c) => [String(c.so), c]))
  if (task.kind === 'long') {
    const v = rec.open[`${task.id}:${task.items[0].id}`] ?? ''
    return the(
      <>
        <h2 className="font-serif text-xl font-bold mb-1" style={{ color: 'var(--navy)' }}>
          {task.title}
        </h2>
        <p className="text-xs mb-3" style={{ color: '#5F6B66' }}>
          Thầy cô chấm · <span className="font-mono">{demTu(v)}</span> từ
          {task.minWords ? ` (yêu cầu ít nhất ${task.minWords})` : ''}
        </p>
        <p className="text-sm italic mb-3 p-3 rounded-xl" style={{ background: 'var(--off-white)', color: 'var(--ink)' }}>
          {task.items[0].prompt || task.instruction}
        </p>
        {task.imageSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={task.imageSrc} alt={task.imageAlt || ''} loading="lazy" className="mb-3 w-full max-w-md rounded-lg border" style={{ borderColor: 'var(--mint)' }} />
        )}
        <div className="text-[15px] leading-7 whitespace-pre-wrap break-words" style={{ color: 'var(--ink)' }}>
          {v.trim() || <span style={{ color: '#7A3E06' }}>(Em bỏ trống phần này)</span>}
        </div>
      </>
    )
  }
  return the(
    <>
      <h2 className="font-serif text-xl font-bold mb-1" style={{ color: 'var(--navy)' }}>
        {task.title}
      </h2>
      <p className="text-xs mb-3" style={{ color: '#5F6B66' }}>
        Thầy cô chấm · {task.instruction}
      </p>
      <ol className="space-y-2">
        {task.items.map((it) => {
          const v = (rec.open[`${task.id}:${it.id}`] ?? '').trim()
          const ai = diemDich.get(it.id)
          return (
            <li key={it.id} className="rounded-xl p-3 border" style={{ borderColor: 'var(--mint)', background: v ? '#fff' : '#FEF3C7' }}>
              {(it.prompt || it.hint) && (
                <p className="text-sm" style={{ color: '#5F6B66' }}>
                  <span className="font-mono font-medium mr-1.5" style={{ color: 'var(--navy)' }}>
                    {it.id}.
                  </span>
                  {it.prompt} {it.hint && <span className="italic">{it.hint}</span>}
                </p>
              )}
              <p className="mt-1 text-[15px] font-medium break-words" style={{ color: v ? 'var(--ink)' : '#7A3E06' }}>
                {!it.prompt && !it.hint && (
                  <span className="font-mono font-medium mr-1.5" style={{ color: 'var(--navy)' }}>
                    {it.id}.
                  </span>
                )}
                {v || '(bỏ trống)'}
              </p>
              {ai && (
                <p className="mt-1 text-xs" style={{ color: 'var(--navy)' }}>
                  AI chấm nháp: <span className="font-mono font-medium">{ai.diem}/2</span>
                  {ai.lyDo ? ` · ${ai.lyDo}` : ''}
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function PhanNoi({ items, rec }: { items: SpeakingItem[]; rec: BaiLamRecord }) {
  return the(
    <>
      <h2 className="font-serif text-xl font-bold mb-3" style={{ color: 'var(--navy)' }}>
        Nói (ghi âm)
      </h2>
      <ol className="space-y-3">
        {items.map((s) => {
          const url = rec.speaking[s.id]
          return (
            <li key={s.id} className="rounded-xl p-3 border" style={{ borderColor: 'var(--mint)', background: url ? '#fff' : '#FEF3C7' }}>
              <p className="text-sm" style={{ color: 'var(--ink)' }}>
                <span className="font-mono font-medium mr-1.5" style={{ color: 'var(--navy)' }}>
                  {s.id}.
                </span>
                {s.prompt}
              </p>
              {s.cueCard && s.cueCard.length > 0 && (
                <ul className="mt-1 list-disc pl-5 text-xs" style={{ color: '#5F6B66' }}>
                  {s.cueCard.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
              {url ? (
                <audio controls preload="none" src={url} className="mt-2 w-full" />
              ) : (
                <p className="mt-1 text-sm font-medium" style={{ color: '#7A3E06' }}>
                  (Em không ghi âm câu này)
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function KhongThay() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--off-white)' }}>
      {the(
        <>
          <h1 className="font-serif text-2xl font-bold mb-2" style={{ color: 'var(--navy)' }}>
            Không tìm thấy bài làm
          </h1>
          <p className="text-sm" style={{ color: 'var(--ink)' }}>
            Link này không đúng hoặc đã bị cắt mất một đoạn. Thầy cô mở lại link trong sổ Khảo sát test (dòng đầu ô chi tiết bài
            xếp lớp).
          </p>
        </>,
        'max-w-md'
      )}
    </main>
  )
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  const rec = await docBaiLam(id)
  const test = rec ? TESTS[rec.code] : undefined
  if (!rec || !test) return <KhongThay />

  const tuCham = test.parts.flatMap((p) => (p.type === 'auto' ? [p.part.section] : []))
  const tongDung = tuCham.reduce((a, s) => {
    const key = dapAn(s)
    const ans = rec.auto[s.id]?.answers ?? {}
    return a + Object.keys(key).filter((n) => trangThai(ans[+n], key[+n]) === 'dung').length
  }, 0)
  const tongCau = tuCham.reduce((a, s) => a + Object.keys(dapAn(s)).length, 0)
  const tongGiay = tuCham.reduce((a, s) => a + (rec.auto[s.id]?.seconds ?? 0), 0)

  return (
    <main className="min-h-screen pb-16" style={{ background: 'var(--off-white)' }}>
      <header className="px-4 sm:px-6 pt-8 pb-6" style={{ background: 'var(--navy)' }}>
        <div className="max-w-3xl mx-auto">
          <p className="text-xs font-semibold tracking-wide uppercase mb-1" style={{ color: 'var(--teal-light)' }}>
            Bài làm chi tiết · chỉ dành cho thầy cô
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white break-words">{rec.studentName || '(không ghi tên)'}</h1>
          <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
            {test.title}
            {rec.noiTiep ? ` · làm tiếp ngay sau bài ${String(rec.noiTiep).replace(/^(\d)(\d)$/, '$1-$2')}` : ''}
          </p>
          <p className="mt-0.5 text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Nộp lúc {rec.submittedAt}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full px-3 py-1 text-sm font-mono font-medium" style={{ background: 'var(--amber)', color: '#2C2C2A' }}>
              Máy chấm {tongDung}/{tongCau}
            </span>
            {tongGiay > 0 && (
              <span className="rounded-full px-3 py-1 text-sm" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}>
                Phần máy chấm: {thoiGian(tongGiay)}
              </span>
            )}
            {rec.suggestedClass && (
              <span className="rounded-full px-3 py-1 text-sm" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}>
                Gợi ý tạm: {rec.suggestedClass}
              </span>
            )}
          </div>
        </div>
      </header>

      <div id="bai-lam" data-chi-sai="0" className="group max-w-3xl mx-auto px-4 sm:px-6 mt-6 space-y-4">
        {rec.missingParts && rec.missingParts.length > 0 && (
          <p className="rounded-xl p-3 text-sm" style={{ background: '#FEF3C7', color: '#7A3E06' }}>
            Em nộp khi chưa làm: {rec.missingParts.join(', ')}.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <LocCauSai />
          <p className="text-xs" style={{ color: '#5F6B66' }}>
            Đúng nền xanh · Sai nền đỏ kèm đáp án · Bỏ trống nền vàng
          </p>
        </div>

        {test.parts.map((p, i) =>
          p.type === 'auto' ? (
            <PhanTuCham key={i} section={p.part.section} rec={rec} />
          ) : (
            <PhanThayCham key={i} task={p.task} rec={rec} />
          )
        )}
        {test.speaking.length > 0 && <PhanNoi items={test.speaking} rec={rec} />}
      </div>
    </main>
  )
}
