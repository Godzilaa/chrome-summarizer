export interface StorageData {
  apiKey?: string
  usageCount?: number
  lastReset?: string
  isPro?: boolean
  selectedText?: string
  settings?: {
    summaryLength: 'short' | 'medium' | 'long'
    autoCopy: boolean
    showMetrics: boolean
  }
}

/** Get today's date string for reset tracking */
function todayString(): string {
  return new Date().toDateString()
}

/** Returns the current usage count, resetting to 0 at midnight */
export async function getUsageCount(): Promise<number> {
  const data = (await chrome.storage.local.get([
    'usageCount',
    'lastReset',
  ])) as StorageData

  const today = todayString()
  if (data.lastReset !== today) {
    await chrome.storage.local.set({ usageCount: 0, lastReset: today })
    return 0
  }

  return data.usageCount ?? 0
}

/** Increments usage count by 1, returns new count */
export async function incrementUsage(): Promise<number> {
  const count = await getUsageCount()
  const newCount = count + 1
  await chrome.storage.local.set({ usageCount: newCount })
  return newCount
}

/** Save OpenAI API key */
export async function saveApiKey(key: string): Promise<void> {
  await chrome.storage.local.set({ apiKey: key })
}

/** Get all storage data */
export async function getAllData(): Promise<StorageData> {
  return chrome.storage.local.get(null) as Promise<StorageData>
}

/** Update settings */
export async function updateSettings(
  settings: Partial<StorageData['settings']>
): Promise<void> {
  const existing = (await chrome.storage.local.get(['settings'])) as StorageData
  await chrome.storage.local.set({
    settings: { ...existing.settings, ...settings },
  })
}

/** Activate pro mode (local flag for now) */
export async function activatePro(): Promise<void> {
  await chrome.storage.local.set({ isPro: true })
}

/** Reset today's usage (for testing) */
export async function resetUsage(): Promise<void> {
  await chrome.storage.local.set({ usageCount: 0, lastReset: todayString() })
}
