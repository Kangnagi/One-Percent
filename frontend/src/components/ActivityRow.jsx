import { useEffect, useRef } from 'react'

export const isZeroAmount = (amount) => amount.trim() !== '' && Number(amount.replace(',', '.')) === 0

/**
 * 자기개발 항목 한 줄: [카테고리][수치][단위][×] + 메모.
 * 수치가 0이면 "못 한 날"로 보고 메모 칸이 "못 한 이유"로 바뀐다.
 */
export default function ActivityRow({ row, onChange, onRemove, focusField }) {
  const refs = { category: useRef(null), amount: useRef(null), memo: useRef(null) }

  // 빠른 선택 버튼으로 추가된 줄은 바로 입력할 칸에 커서를 둔다
  useEffect(() => {
    if (focusField) refs[focusField]?.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusField])

  const zero = isZeroAmount(row.amount)

  return (
    <div className={`activity ${zero ? 'zero' : ''}`}>
      <div className="activity-main">
        <input
          ref={refs.category}
          className="cat"
          list="haru-categories"
          placeholder="카테고리"
          maxLength={50}
          value={row.category}
          onChange={(e) => onChange({ category: e.target.value })}
          aria-label="카테고리"
        />
        <input
          ref={refs.amount}
          className="amt"
          inputMode="decimal"
          placeholder="0"
          value={row.amount}
          onChange={(e) => onChange({ amount: e.target.value })}
          aria-label="수치"
        />
        <input
          className="unit"
          list="haru-units"
          placeholder="단위"
          maxLength={20}
          value={row.unit}
          onChange={(e) => onChange({ unit: e.target.value })}
          aria-label="단위"
        />
        <button type="button" className="icon-btn remove" onClick={onRemove} aria-label="항목 삭제">
          ×
        </button>
      </div>
      <input
        ref={refs.memo}
        className="memo"
        placeholder={zero ? '못 한 이유' : '메모 (선택)'}
        maxLength={500}
        value={row.memo}
        onChange={(e) => onChange({ memo: e.target.value })}
        aria-label={zero ? '못 한 이유' : '메모'}
      />
    </div>
  )
}
