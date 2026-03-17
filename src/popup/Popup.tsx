import { useState, useEffect } from 'react'
import Header from './components/Header'
import LoadingView from './components/LoadingView'
import SummaryView from './components/SummaryView'
import ErrorView from './components/ErrorView'
import PaywallModal from './components/PaywallModal'
import SettingsView from './Settings'

type View = 'loading' | 'summary' | 'error' | 'paywall' | 'empty' | 'settings'

export default function Popup() {
  const [view, setView] = useState<View>('loading')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const [usageCount, setUsageCount] = useState(0)
  const [isPro, setIsPro] = useState(false)
  const [originalLength, setOriginalLength] = useState(0)
  const [settings, setSettings] = useState<{
    summaryLength: 'short' | 'medium' | 'long'
    autoCopy: boolean
  }>({ summaryLength: 'medium', autoCopy: false })

  useEffect(() => {
    chrome.storage.local.get(
      ['selectedText', 'usageCount', 'isPro', 'lastReset', 'settings'],
      (result) => {
        setUsageCount(result.usageCount ?? 0)
        setIsPro(result.isPro ?? false)
        if (result.settings) setSettings(result.settings)

        const selectedText: string = (result.selectedText ?? '').trim()

        // Clear selectedText now that we've read it
        chrome.storage.local.remove('selectedText')

        if (!selectedText || selectedText.length < 50) {
          setView('empty')
          return
        }

        setOriginalLength(selectedText.length)
        handleSummarize(selectedText)
      }
    )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSummarize = (text: string) => {
    setView('loading')
    setError('')

    chrome.runtime.sendMessage(
      { action: 'summarize', text },
      (response: {
        success?: boolean
        summary?: string | null
        error?: string
        newUsageCount?: number
      }) => {
        if (chrome.runtime.lastError) {
          setError('EXTENSION_ERROR')
          setView('error')
          return
        }

        if (response.error === 'LIMIT_EXCEEDED') {
          setView('paywall')
          return
        }

        if (response.error) {
          setError(response.error)
          setView('error')
          return
        }

        // BUG FIX: handle null/empty content from OpenRouter reasoning mode
        const summaryText = (response.summary ?? '').trim()

        if (response.success && summaryText) {
          setSummary(summaryText)
          setUsageCount(response.newUsageCount ?? usageCount + 1)
          setView('summary')

          if (settings.autoCopy) {
            navigator.clipboard.writeText(summaryText).catch(() => {})
          }
        } else {
          // API returned success but empty content (e.g. reasoning-only response)
          setError('EMPTY_RESPONSE')
          setView('error')
        }
      }
    )
  }

  const handleRetry = () => {
    // Since we already cleared selectedText from storage, retry uses the text we captured
    if (originalLength > 0) {
      // Can't retry without the original text - direct user to re-select
      setView('empty')
    }
  }

  const prevView: View = summary ? 'summary' : 'empty'

  return (
    <div className="flex flex-col w-[380px] bg-background min-h-[100px]">
      <Header
        isPro={isPro}
        onSettingsClick={() => setView(view === 'settings' ? prevView : 'settings')}
      />

      {view === 'loading' && <LoadingView />}

      {view === 'summary' && (
        <SummaryView
          summary={summary}
          originalLength={originalLength}
          usageCount={usageCount}
          isPro={isPro}
          onUpgrade={() => setView('paywall')}
        />
      )}

      {view === 'paywall' && <PaywallModal />}

      {view === 'error' && (
        <ErrorView
          error={error}
          onRetry={handleRetry}
          onGoToSettings={() => setView('settings')}
        />
      )}

      {view === 'empty' && (
        <div className="flex flex-col gap-1 p-4 py-8 items-center text-center">
          <p className="text-sm font-medium text-foreground">No text selected</p>
          <p className="text-xs text-muted-foreground">
            Highlight at least 50 characters on a page, then click the icon.
          </p>
        </div>
      )}

      {view === 'settings' && (
        <SettingsView
          currentSettings={settings}
          isPro={isPro}
          usageCount={usageCount}
          onClose={() => setView(prevView)}
        />
      )}
    </div>
  )
}
