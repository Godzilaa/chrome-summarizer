interface Metrics {
  originalLength: number
  summaryLength: number
  timeSaved: number
}

interface Props {
  metrics: Metrics
}

function formatNumber(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`
}

export default function MetricsBar({ metrics }: Props) {
  const ratio = metrics.originalLength > 0
    ? Math.round((1 - metrics.summaryLength / metrics.originalLength) * 100)
    : 0

  return (
    <div className="metrics-bar">
      <div className="metric-item">
        <span className="metric-value">{formatNumber(metrics.originalLength)}</span>
        <span className="metric-label">Original</span>
      </div>
      <div className="metric-divider" />
      <div className="metric-item">
        <span className="metric-value">{formatNumber(metrics.summaryLength)}</span>
        <span className="metric-label">Summary</span>
      </div>
      <div className="metric-divider" />
      <div className="metric-item">
        <span className="metric-value">{ratio}%</span>
        <span className="metric-label">Reduced</span>
      </div>
      <div className="metric-divider" />
      <div className="metric-item">
        <span className="metric-value">~{Math.max(1, metrics.timeSaved)}m</span>
        <span className="metric-label">Saved</span>
      </div>
    </div>
  )
}
