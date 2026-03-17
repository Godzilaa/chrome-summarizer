import { Settings } from 'lucide-react'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'

interface Props {
  isPro: boolean
  onSettingsClick: () => void
}

export default function Header({ isPro, onSettingsClick }: Props) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold tracking-tight text-foreground">TL;DR</span>
        {isPro && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/20 text-primary">
            PRO
          </span>
        )}
      </div>
      <Button
        id="settings-btn"
        variant="ghost"
        size="icon"
        onClick={onSettingsClick}
        className="text-muted-foreground hover:text-foreground"
      >
        <Settings size={14} />
      </Button>
    </div>
  )
}
