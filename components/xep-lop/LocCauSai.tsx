'use client'

// Nút "Chỉ xem câu sai / bỏ trống" trên trang bài làm chi tiết (/bai-lam/<mã>). Bật thì ẩn câu đúng + dòng chỉ là chữ dẫn,
// nhờ thuộc tính data-chi-sai trên khung #bai-lam (các dòng đúng có lớp group-data-[chi-sai=1]:hidden).
import { useState } from 'react'

export function LocCauSai() {
  const [on, setOn] = useState(false)
  function toggle() {
    const next = !on
    setOn(next)
    document.getElementById('bai-lam')?.setAttribute('data-chi-sai', next ? '1' : '0')
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className="min-h-11 rounded-full px-4 text-sm font-semibold border transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 hover:opacity-90"
      style={
        on
          ? { background: 'var(--navy)', color: '#fff', borderColor: 'var(--navy)' }
          : { background: '#fff', color: 'var(--navy)', borderColor: 'var(--teal-light)' }
      }
    >
      {on ? 'Đang chỉ hiện câu sai / bỏ trống · Hiện tất cả' : 'Chỉ xem câu sai / bỏ trống'}
    </button>
  )
}
