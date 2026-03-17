interface Props {
  current: number
  max: number
}

export default function UsageCounter({ current, max }: Props) {
  const remaining = Math.max(0, max - current)
  const percentage = Math.min(100, (current / max) * 100)

  let barClass = ''
  if (percentage >= 100) barClass = 'danger'
  else if (percentage >= 80) barClass = 'warning'

  const label =
    remaining === 0
      ? 'No free uses left today'
      : remaining === 1
        ? '1 free use left today'
        : `${remaining} free uses left today`

  return (
    <div className="usage-section">
      <div className="usage-header">
        <span className="usage-text">{label}</span>
        <span className="usage-count">{current}/{max}</span>
      </div>
      <div className="usage-bar-bg">
        <div
          className={`usage-bar-fill ${barClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
