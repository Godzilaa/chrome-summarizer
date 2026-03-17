import { useState } from 'react'
import { updateSettings, resetUsage, activatePro } from '../utils/storage'
import { Button } from './components/ui/button'

interface Settings {
  summaryLength: 'short' | 'medium' | 'long'
  autoCopy: boolean
}

interface Props {
  currentSettings?: Settings
  isPro: boolean
  usageCount: number
  onClose: () => void
}

export default function SettingsView({ currentSettings, isPro, usageCount, onClose }: Props) {
  const [settings, setSettings] = useState<Settings>(
    currentSettings ?? { summaryLength: 'medium', autoCopy: false }
  )
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    await updateSettings(settings)
    setSaved(true)
    setTimeout(() => { setSaved(false); onClose() }, 800)
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Summary length */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Summary length</p>
        </div>
        <select
          className="text-xs bg-secondary border border-border rounded-md px-2 py-1.5 text-foreground outline-none"
          value={settings.summaryLength}
          onChange={(e) => setSettings({ ...settings, summaryLength: e.target.value as Settings['summaryLength'] })}
        >
          <option value="short">Short</option>
          <option value="medium">Medium</option>
          <option value="long">Long</option>
        </select>
      </div>

      {/* Auto-copy */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">Auto-copy</p>
        <button
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${settings.autoCopy ? 'bg-primary' : 'bg-secondary border border-border'}`}
          onClick={() => setSettings({ ...settings, autoCopy: !settings.autoCopy })}
        >
          <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${settings.autoCopy ? 'translate-x-4' : 'translate-x-0.5'}`} />
        </button>
      </div>

      {/* Usage */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Used today</span>
        <div className="flex items-center gap-2">
          <span>{usageCount}/5</span>
          {!isPro && (
            <button onClick={async () => { await resetUsage(); onClose() }} className="text-primary hover:underline">
              reset
            </button>
          )}
          {isPro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-medium">PRO</span>}
        </div>
      </div>

      {!isPro && (
        <button
          className="text-xs text-muted-foreground hover:text-primary transition-colors text-left"
          onClick={async () => { await activatePro(); onClose() }}
        >
          Already paid? Activate Pro →
        </button>
      )}

      <div className="flex gap-2 pt-1 border-t border-border">
        <Button id="back-btn" variant="ghost" size="sm" className="flex-1 text-muted-foreground" onClick={onClose}>
          Cancel
        </Button>
        <Button id="save-settings-btn" size="sm" className="flex-1" onClick={handleSave}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>
    </div>
  )
}
