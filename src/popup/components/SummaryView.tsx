import { useState } from 'react'
import { Copy, Check, Zap } from 'lucide-react'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'
import { Progress } from './ui/progress'

interface Props {
  summary: string
  originalLength: number
  usageCount: number
  isPro: boolean
  onUpgrade: () => void
}

export default function SummaryView({ summary, originalLength, usageCount, isPro, onUpgrade }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const usagePct = Math.min(100, (usageCount / 5) * 100)
  const reduction = originalLength > 0
    ? Math.round((1 - summary.length / originalLength) * 100)
    : 0

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Summary text */}
      <Card>
        <CardContent className="p-3">
          <p className="text-sm text-foreground leading-relaxed">{summary}</p>
        </CardContent>
      </Card>

      {/* Stats row */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground px-0.5">
        <span>{originalLength.toLocaleString()} → {summary.length.toLocaleString()} chars</span>
        {reduction > 0 && (
          <>
            <span className="text-border">·</span>
            <span className="text-primary">{reduction}% shorter</span>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          id="copy-btn"
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={handleCopy}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </Button>

        {!isPro && (
          <Button
            id="upgrade-btn"
            size="sm"
            className="flex-1"
            onClick={onUpgrade}
          >
            <Zap size={13} />
            Upgrade
          </Button>
        )}
      </div>

      {/* Usage */}
      {!isPro && (
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between items-center text-[11px] text-muted-foreground">
            <span>{5 - usageCount} free {5 - usageCount === 1 ? 'summary' : 'summaries'} left today</span>
            <span>{usageCount}/5</span>
          </div>
          <Progress value={usagePct} />
        </div>
      )}
    </div>
  )
}
