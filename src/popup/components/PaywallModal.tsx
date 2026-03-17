import { Zap } from 'lucide-react'
import { Button } from './ui/button'

const STRIPE_URL = 'https://buy.stripe.com/your-link-here'

export default function PaywallModal() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <p className="text-sm font-semibold text-foreground">Daily limit reached</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          You've used all 5 free summaries today. Upgrade for unlimited access.
        </p>
      </div>

      <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        {['Unlimited summaries', 'Priority processing', 'No daily reset'].map(f => (
          <li key={f} className="flex items-center gap-2">
            <span className="text-primary">✓</span> {f}
          </li>
        ))}
      </ul>

      <Button
        id="paywall-upgrade-btn"
        className="w-full"
        onClick={() => chrome.tabs.create({ url: STRIPE_URL })}
      >
        <Zap size={14} />
        Upgrade · $2.99/mo
      </Button>
    </div>
  )
}
