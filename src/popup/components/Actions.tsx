interface Props {
  onCopy: () => void
  onUpgrade: () => void
  copied: boolean
}

export default function Actions({ onCopy, onUpgrade, copied }: Props) {
  return (
    <div className="actions">
      <button
        id="copy-btn"
        className="btn btn-secondary"
        onClick={onCopy}
        title="Copy summary to clipboard"
      >
        {copied ? '✓ Copied!' : '📋 Copy'}
      </button>
      <button
        id="upgrade-btn"
        className="btn btn-upgrade"
        onClick={onUpgrade}
        title="Upgrade to Pro"
      >
        ⭐ Go Pro
      </button>
    </div>
  )
}
