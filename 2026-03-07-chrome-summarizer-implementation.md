# Chrome Summarizer Extension - Implementation Plan

**Based on:** 2026-03-07-chrome-summarizer-design.md  
**Estimated Time:** 6-7 hours  
**Goal:** Ship MVP tonight, submit to Chrome Web Store

---

## Phase 1: Project Setup (30 minutes)

### 1.1 Initialize Project Structure

```bash
cd /home/godzilaa/.openclaw/workspace
npm create vite@latest chrome-summarizer -- --template react
cd chrome-summarizer
npm install
npm install @crxjs/vite-plugin
```

### 1.2 Configure Vite for Chrome Extension

Create `vite.config.js`:
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './manifest.json'

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest })
  ]
})
```

### 1.3 Create Manifest V3 File

Create `manifest.json`:
```json
{
  "manifest_version": 3,
  "name": "TL;DR Summarizer",
  "version": "1.0.0",
  "description": "Highlight text, get instant AI summaries. 5 free/day, then $2.99/mo.",
  "permissions": [
    "activeTab",
    "storage",
    "contextMenus"
  ],
  "action": {
    "default_popup": "src/popup/main.tsx",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "background": {
    "service_worker": "src/background/index.ts",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/content/index.ts"],
      "run_at": "document_end"
    }
  ],
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

---

## Phase 2: Core Extension Logic (2 hours)

### 2.1 Content Script - Text Selection Capture

File: `src/content/index.ts`

**Tasks:**
- Listen for user text selection
- Store selected text in Chrome storage
- Add context menu item "Summarize with TL;DR"

```typescript
// Get selected text when user highlights
document.addEventListener('mouseup', () => {
  const selectedText = window.getSelection()?.toString().trim()
  if (selectedText) {
    chrome.storage.local.set({ selectedText })
  }
})

// Create context menu
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "summarize",
    title: "Summarize with TL;DR",
    contexts: ["selection"]
  })
})
```

### 2.2 Background Service Worker - API Handler

File: `src/background/index.ts`

**Tasks:**
- Listen for popup messages
- Call OpenAI API
- Track usage count
- Handle errors + retries

```typescript
import { summarizeText } from './openai'

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarize') {
    handleSummarize(request.text, sendResponse)
    return true // Keep channel open for async response
  }
})

async function handleSummarize(text: string, sendResponse: Function) {
  // Check usage limit
  const { usageCount, isPro } = await chrome.storage.local.get(['usageCount', 'isPro'])
  
  if (!isPro && usageCount >= 5) {
    sendResponse({ error: 'LIMIT_EXCEEDED' })
    return
  }
  
  try {
    const summary = await summarizeText(text)
    
    // Increment usage
    await chrome.storage.local.set({ usageCount: (usageCount || 0) + 1 })
    
    sendResponse({ 
      success: true, 
      summary,
      newUsageCount: (usageCount || 0) + 1
    })
  } catch (error) {
    sendResponse({ error: error.message })
  }
}
```

### 2.3 OpenAI API Integration

File: `src/background/openai.ts`

**Tasks:**
- Configure API client
- Create summarize function with retry logic
- Handle rate limits

```typescript
const API_URL = 'https://api.openai.com/v1/chat/completions'

export async function summarizeText(text: string, retries = 2): Promise<string> {
  const { apiKey } = await chrome.storage.local.get(['apiKey'])
  
  if (!apiKey) {
    throw new Error('API_KEY_MISSING')
  }
  
  // Truncate if too long
  const truncatedText = text.length > 5000 ? text.slice(0, 5000) + '...' : text
  
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Summarize the following text concisely. Keep it clear and actionable.'
        },
        {
          role: 'user',
          content: truncatedText
        }
      ],
      max_tokens: 500,
      temperature: 0.7
    })
  })
  
  if (!response.ok) {
    if (retries > 0 && response.status === 429) {
      await new Promise(r => setTimeout(r, 1000))
      return summarizeText(text, retries - 1)
    }
    throw new Error(`API Error: ${response.status}`)
  }
  
  const data = await response.json()
  return data.choices[0].message.content
}
```

---

## Phase 3: React Popup UI (2.5 hours)

### 3.1 Popup Entry Point

File: `src/popup/main.tsx`

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import Popup from './Popup'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>
)
```

### 3.2 Main Popup Component

File: `src/popup/Popup.tsx`

**State to manage:**
- `loading`: boolean
- `summary`: string | null
- `error`: string | null
- `usageCount`: number
- `isPro`: boolean
- `metrics`: { originalLength, summaryLength, timeSaved }

```tsx
import { useState, useEffect } from 'react'
import SummaryView from './components/SummaryView'
import LoadingView from './components/LoadingView'
import ErrorView from './components/ErrorView'
import PaywallModal from './components/PaywallModal'

export default function Popup() {
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [usageCount, setUsageCount] = useState(0)
  const [isPro, setIsPro] = useState(false)
  const [metrics, setMetrics] = useState({ originalLength: 0, summaryLength: 0, timeSaved: 0 })

  useEffect(() => {
    // Get selected text from content script
    chrome.storage.local.get(['selectedText', 'usageCount', 'isPro'], (result) => {
      if (result.selectedText) {
        handleSummarize(result.selectedText)
      }
      setUsageCount(result.usageCount || 0)
      setIsPro(result.isPro || false)
    })
  }, [])

  const handleSummarize = async (text: string) => {
    setLoading(true)
    setError(null)
    
    chrome.runtime.sendMessage(
      { action: 'summarize', text },
      (response) => {
        setLoading(false)
        
        if (response.error === 'LIMIT_EXCEEDED') {
          setError('LIMIT_EXCEEDED')
          return
        }
        
        if (response.error) {
          setError(response.error)
          return
        }
        
        setSummary(response.summary)
        setMetrics({
          originalLength: text.length,
          summaryLength: response.summary.length,
          timeSaved: Math.round((text.length - response.summary.length) / 200 * 2) // ~200 wpm reading
        })
        setUsageCount(response.newUsageCount)
      }
    )
  }

  if (loading) return <LoadingView />
  if (error === 'LIMIT_EXCEEDED') return <PaywallModal />
  if (error) return <ErrorView error={error} onRetry={() => {/* retry logic */}} />
  if (summary) return <SummaryView summary={summary} metrics={metrics} usageCount={usageCount} isPro={isPro} />
  
  return <LoadingView />
}
```

### 3.3 UI Components

**File: `src/popup/components/LoadingView.tsx`**
- Spinner animation
- "Summarizing..." text
- Clean, minimal design

**File: `src/popup/components/SummaryView.tsx`**
```tsx
interface Props {
  summary: string
  metrics: { originalLength: number, summaryLength: number, timeSaved: number }
  usageCount: number
  isPro: boolean
}

export default function SummaryView({ summary, metrics, usageCount, isPro }: Props) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary)
  }

  return (
    <div className="popup-container">
      <Header />
      
      <MetricsBar metrics={metrics} />
      
      <SummaryBox text={summary} />
      
      {!isPro && (
        <UsageCounter current={usageCount} max={5} />
      )}
      
      <Actions onCopy={copyToClipboard} />
      
      <Footer isPro={isPro} />
    </div>
  )
}
```

**File: `src/popup/components/PaywallModal.tsx`**
- "You've used all 5 free summaries today!"
- Feature list for Pro
- "$2.99/month - Cancel anytime"
- Stripe checkout button (links to payment page)

**File: `src/popup/components/ErrorView.tsx`**
- Error message (friendly, actionable)
- Retry button
- Link to settings if API key missing

### 3.4 Styling

File: `src/popup/index.css`

**Design tokens:**
- Primary color: #6366f1 (indigo)
- Success: #22c55e (green)
- Warning: #f59e0b (amber)
- Error: #ef4444 (red)
- Font: Inter or system-ui
- Popup size: 400px × 500px

**Key styles:**
- Clean, modern UI
- Good contrast for readability
- Loading spinner animation
- Progress bar for usage counter

---

## Phase 4: Settings & Storage (45 minutes)

### 4.1 Settings Page (Optional for MVP)

File: `src/popup/Settings.tsx`

**Settings to include:**
- OpenAI API key input (user provides their own for MVP)
- Summary length preference (short/medium/long)
- Auto-copy toggle
- Reset usage counter button

### 4.2 Storage Utilities

File: `src/utils/storage.ts`

```typescript
export async function getUsageCount(): Promise<number> {
  const { usageCount, lastReset } = await chrome.storage.local.get(['usageCount', 'lastReset'])
  
  // Reset at midnight
  const today = new Date().toDateString()
  if (lastReset !== today) {
    await chrome.storage.local.set({ usageCount: 0, lastReset: today })
    return 0
  }
  
  return usageCount || 0
}

export async function incrementUsage(): Promise<number> {
  const count = await getUsageCount()
  const newCount = count + 1
  await chrome.storage.local.set({ usageCount: newCount })
  return newCount
}
```

---

## Phase 5: Testing & Polish (1 hour)

### 5.1 Manual Testing Checklist

- [ ] Highlight text on various websites (news, blogs, docs)
- [ ] Test with short text (50-100 chars)
- [ ] Test with long text (3000-5000 chars)
- [ ] Test with very long text (>5000 chars, verify truncation)
- [ ] Test 5 free uses, verify 6th triggers paywall
- [ ] Test network error handling
- [ ] Test API key missing error
- [ ] Test copy to clipboard
- [ ] Test loading states
- [ ] Verify usage counter resets at midnight

### 5.2 Edge Cases to Test

- No text selected
- Text with special characters
- Non-English text
- Slow network (timeout handling)
- Multiple tabs open

---

## Phase 6: Chrome Web Store Submission (1 hour)

### 6.1 Prepare Store Assets

**Screenshots needed:**
- Popup showing summary (1280×800 or 640×400)
- Popup showing usage counter
- Paywall modal
- Extension icon in toolbar

**Store listing content:**
- Title: "TL;DR Summarizer - Instant AI Text Summaries"
- Short description: "Highlight any text, get instant AI summaries. 5 free per day."
- Detailed description: (use value prop from design doc)
- Category: Productivity
- Language: English

### 6.2 Build for Production

```bash
npm run build
```

This creates `build/` folder with all extension files.

### 6.3 Submit to Chrome Web Store

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Pay $5 one-time developer fee (if first time)
3. Click "New Item"
4. Upload ZIP of `build/` folder
5. Fill out store listing
6. Submit for review (typically 1-3 days, but can be faster)

---

## Phase 7: Launch Prep (30 minutes)

### 7.1 Product Hunt Submission

- Prepare thumbnail (600×600)
- Write tagline: "Highlight text, get TL;DR in 2 seconds. Built overnight."
- Prepare first comment explaining the story
- Schedule for 8 AM PT tomorrow

### 7.2 Twitter Thread

Draft thread:
```
1/ Built this overnight for my friend's birthday - he wastes 2 hours/day reading blogs when he just needs TL;DR

2/ [GIF showing the extension in action]

3/ Highlight any text → click icon → get summary in 2 seconds

4/ 5 free summaries/day, then $2.99/mo unlimited

5/ Way cheaper than competitors ($10/mo) and actually fast

6/ Launching on Product Hunt tomorrow! Link in bio

#buildinpublic #chromeextension #ai
```

---

## File Structure

```
chrome-summarizer/
├── manifest.json
├── vite.config.js
├── package.json
├── public/
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
├── src/
│   ├── popup/
│   │   ├── main.tsx
│   │   ├── Popup.tsx
│   │   ├── index.css
│   │   └── components/
│   │       ├── Header.tsx
│   │       ├── LoadingView.tsx
│   │       ├── SummaryView.tsx
│   │       ├── ErrorView.tsx
│   │       ├── PaywallModal.tsx
│   │       ├── MetricsBar.tsx
│   │       ├── UsageCounter.tsx
│   │       └── Actions.tsx
│   ├── background/
│   │   ├── index.ts
│   │   └── openai.ts
│   ├── content/
│   │   └── index.ts
│   └── utils/
│       └── storage.ts
└── build/ (generated)
```

---

## Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/chrome": "^0.0.260",
    "@vitejs/plugin-react": "^4.0.0",
    "@crxjs/vite-plugin": "^2.0.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0"
  }
}
```

---

## API Key Strategy (MVP)

For MVP speed, users provide their own OpenAI API key:
- Add settings page with API key input
- Store securely in Chrome storage
- Provide link to OpenAI signup
- V2: We provide API key backend, user accounts

This avoids backend complexity for tonight's build.

---

## Success Criteria

- [ ] Extension builds without errors
- [ ] Summarization works on real websites
- [ ] Usage tracking functions correctly
- [ ] Paywall appears at 6th use
- [ ] Error handling is graceful
- [ ] UI looks polished (not janky)
- [ ] Chrome Web Store submission complete
- [ ] Product Hunt + Twitter scheduled

---

**Ready to build?** Let me know if you want me to start scaffolding the project! 🦞
