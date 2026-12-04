// 기분 1(나쁨) ~ 5(좋음). 서버에는 숫자로 저장하고 화면에서는 이모지로 보여 준다.
export const MOODS = [
  { value: 1, emoji: '😞', label: '힘듦' },
  { value: 2, emoji: '😕', label: '별로' },
  { value: 3, emoji: '😐', label: '보통' },
  { value: 4, emoji: '🙂', label: '좋음' },
  { value: 5, emoji: '😄', label: '최고' },
]

export const moodEmoji = (v) => MOODS.find((m) => m.value === v)?.emoji ?? ''
