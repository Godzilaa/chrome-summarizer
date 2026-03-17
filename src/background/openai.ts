const API_URL = 'https://openrouter.ai/api/v1/chat/completions'

// API key is baked in at build time via .env (VITE_OPENROUTER_API_KEY)
const BAKED_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY as string

export async function summarizeText(text: string, retries = 2): Promise<string> {
  const apiKey = BAKED_API_KEY

  if (!apiKey || apiKey === 'sk-or-your-key-here') {
    throw new Error('API_KEY_MISSING')
  }

  // Truncate if too long (keep first 5000 chars)
  const truncatedText = text.length > 5000 ? text.slice(0, 5000) + '...' : text

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/tldr-summarizer', // recommended by OpenRouter
      'X-Title': 'TL;DR Summarizer',
    },
    body: JSON.stringify({
      model: 'openrouter/free',
      messages: [
        {
          role: 'system',
          content: 'Summarize the following text concisely. Keep it clear and actionable.',
        },
        {
          role: 'user',
          content: truncatedText,
        },
      ],
      reasoning: {
        enabled: true,
      },
    }),
    signal: AbortSignal.timeout(15000), // 15s timeout (reasoning models can be slower)
  })

  if (!response.ok) {
    if (retries > 0 && response.status === 429) {
      // Rate limited – wait 1s then retry
      await new Promise((r) => setTimeout(r, 1000))
      return summarizeText(text, retries - 1)
    }
    if (response.status === 401) {
      throw new Error('API_KEY_INVALID')
    }
    throw new Error(`API_ERROR_${response.status}`)
  }

  const data = await response.json()

  // OpenRouter with reasoning: content may be null, actual answer is in message.content
  // Fall back to reasoning text if content is empty/null
  const message = data.choices[0].message
  const content = (message.content as string | null)?.trim()
  const reasoning = (message.reasoning as string | null)?.trim()

  return content || reasoning || ''
}
