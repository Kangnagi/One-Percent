import { MOODS } from '../utils/mood'

/** 기분 고르기. 같은 걸 다시 누르면 선택 해제. */
export default function MoodPicker({ value, onChange }) {
  return (
    <div className="moods" role="radiogroup" aria-label="오늘 기분">
      {MOODS.map((m) => (
        <button
          key={m.value}
          type="button"
          role="radio"
          aria-checked={value === m.value}
          className={`mood ${value === m.value ? 'selected' : ''}`}
          onClick={() => onChange(value === m.value ? null : m.value)}
        >
          <span className="emoji" aria-hidden>{m.emoji}</span>
          <span className="label">{m.label}</span>
        </button>
      ))}
    </div>
  )
}
