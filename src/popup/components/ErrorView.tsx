import { Button } from './ui/button'

interface Props {
  error: string
  onRetry: () => void
  onGoToSettings: () => void
}

function getError(code: string): { title: string; message: string } {
  if (code === 'API_KEY_MISSING') return { title: 'API key missing', message: 'The extension is not configured.' }
  if (code === 'API_KEY_INVALID') return { title: 'Invalid API key', message: 'The API key is not working.' }
  if (code === 'AbortError') return { title: 'Timed out', message: 'Request took too long. Try again.' }
  if (code.includes('429')) return { title: 'Rate limited', message: 'Too many requests. Wait a moment.' }
  return { title: 'Something went wrong', message: 'Check your connection and retry.' }
}

export default function ErrorView({ error, onRetry, onGoToSettings }: Props) {
  const { title, message } = getError(error)
  const isKeyError = error === 'API_KEY_MISSING' || error === 'API_KEY_INVALID'

  return (
    <div className="flex flex-col gap-3 p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{message}</p>
      </div>
      <Button
        id={isKeyError ? 'goto-settings-btn' : 'retry-btn'}
        variant="outline"
        size="sm"
        className="self-start"
        onClick={isKeyError ? onGoToSettings : onRetry}
      >
        {isKeyError ? 'Open Settings' : 'Retry'}
      </Button>
    </div>
  )
}
