import { summarizeText } from './openai'
import { getUsageCount, incrementUsage } from '../utils/storage'

const FREE_LIMIT = 5

chrome.runtime.onMessage.addListener(
  (
    request: { action: string; text?: string },
    _sender,
    sendResponse: (response: Record<string, unknown>) => void
  ) => {
    if (request.action === 'openPopup') {
      chrome.windows.create({
        url: chrome.runtime.getURL('popup.html'),
        type: 'popup',
        width: 400,
        height: 520,
      })
      sendResponse({})
      return false
    }

    if (request.action === 'summarize' && request.text) {
      handleSummarize(request.text, sendResponse)
      return true // Keep message channel open for async response
    }
    return false
  }
)

async function handleSummarize(
  text: string,
  sendResponse: (response: Record<string, unknown>) => void
): Promise<void> {
  try {
    const usageCount = await getUsageCount()
    const { isPro } = await chrome.storage.local.get(['isPro'])

    if (!isPro && usageCount >= FREE_LIMIT) {
      sendResponse({ error: 'LIMIT_EXCEEDED', usageCount })
      return
    }

    const summary = await summarizeText(text)
    const newCount = await incrementUsage()

    sendResponse({
      success: true,
      summary,
      newUsageCount: newCount,
    })
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'UNKNOWN_ERROR'
    sendResponse({ error: errMsg })
  }
}
