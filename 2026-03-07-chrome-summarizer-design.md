# Chrome Text Summarizer Extension - Design Document

**Date:** March 7, 2026  
**Status:** Approved  
**Goal:** Ship MVP tonight, launch on Chrome Web Store + Product Hunt tomorrow

---

## Overview

A Chrome extension that lets users highlight any text on a webpage and get an instant AI-powered summary. Freemium model: 5 free summaries/day, $2.99/month unlimited.

**Value Proposition:** People waste 2 hours/day reading blogs when they need TL;DR. We solve real friction with speed (2-second summaries) and simplicity.

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Chrome        │     │   Extension      │     │   OpenAI        │
│   Webpage       │────▶│   (React Popup)  │────▶│   API           │
│   (Selected     │     │   - Content      │     │   (gpt-4o-mini) │
│    Text)        │     │   - Background   │     │                 │
└─────────────────┘     │   - Storage      │     └─────────────────┘
                        └──────────────────┘
                                 │
                                 ▼
                        ┌──────────────────┐
                        │   Local Storage  │
                        │   - Usage count  │
                        │   - API key      │
                        │   - Settings     │
                        └──────────────────┘
```

### Components

1. **Content Script** - Captures selected text from webpage
2. **Popup (React)** - Main UI for displaying summary + metrics
3. **Background Service Worker** - Handles API calls, usage tracking
4. **Local Storage** - Persists usage data, API key, settings

---

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Extension Framework | Manifest V3 | Chrome's current standard, required for Web Store |
| UI Framework | React 18 + Vite | Component-based, fast dev, easy to scale |
| Build Tool | CRXJS (Vite plugin) | Hot reload, streamlined Chrome extension dev |
| Summarization API | OpenAI gpt-4o-mini | Fast (~2s), cheap ($0.15/1M tokens), reliable |
| Storage | Chrome local storage | No backend needed for MVP, instant access |
| Payments | Stripe payment link | No auth required, simple integration |

---

## User Flow

### Happy Path (Free Tier)

1. User highlights text on any webpage (100-5000 characters)
2. User clicks extension icon in Chrome toolbar
3. Popup opens immediately with:
   - Loading state ("Summarizing...")
   - Progress indicator
4. Background script sends text to OpenAI API
5. Summary returns (~2 seconds)
6. Popup displays:
   - Summary in clean readable box
   - Metrics: original length, summary length, estimated time saved
   - Usage counter: "3/5 free uses today" with progress bar
   - Copy button, upgrade CTA, settings link
7. User can copy summary or close popup
8. Usage counter increments in local storage

### Paywall Flow (6th Use)

1. On 6th summary request, popup detects limit exceeded
2. Instead of summary, shows upgrade modal:
   - "You've used all 5 free summaries today!"
   - "Upgrade to Pro for unlimited summaries"
   - "$2.99/month - Cancel anytime"
   - Stripe checkout button
3. After payment, user gets unlimited access (no auth, local flag)

### Error States

| Scenario | User Experience |
|----------|----------------|
| Text too short (<50 chars) | "Text too short to summarize. Highlight at least 50 characters." |
| Text too long (>5000 chars) | "Text is too long. We'll summarize the first 5000 characters." (auto-truncate) |
| API timeout (>10s) | "Taking longer than expected. [Retry] button appears" |
| Network error | "Network issue. Check your connection and [try again]." |
| API rate limit | "Too many requests. Wait a moment and retry." |
| Invalid API key | "Configuration error. Please add your API key in settings." |

---

## Data Model

### Local Storage Schema

```javascript
{
  "apiKey": "sk-...",  // User's OpenAI API key (MVP: user provides own)
  "usageCount": 3,     // Summaries used today
  "lastReset": "2026-03-07T00:00:00Z",  // When counter last reset
  "isPro": false,      // True if user upgraded
  "settings": {
    "summaryLength": "medium",  // short/medium/long
    "autoCopy": false,          // Auto-copy summary to clipboard
    "showMetrics": true         // Show length/time metrics
  }
}
```

### API Request Format

```javascript
POST https://api.openai.com/v1/chat/completions
Headers: {
  "Authorization": "Bearer ${apiKey}",
  "Content-Type": "application/json"
}
Body: {
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "Summarize the following text concisely. Keep it clear and actionable."
    },
    {
      "role": "user",
      "content": "${selectedText}"
    }
  ],
  "max_tokens": 500,
  "temperature": 0.7
}
```

---

## UI Components (React)

### Popup Structure

```
<Popup>
  <Header>
    - Logo + "TL;DR Summarizer"
  </Header>
  
  <LoadingState> (visible during API call)
    - Spinner
    - "Summarizing..."
  
  <SummaryView> (visible after success)
    <Metrics>
      - Original: 1,234 chars
      - Summary: 156 chars
      - Time saved: ~2 min
    </Metrics>
    
    <SummaryBox>
      - The actual summary text
    </SummaryBox>
    
    <UsageCounter>
      - Progress bar: ████░ 3/5
      - "X free uses left today"
    </UsageCounter>
    
    <Actions>
      - [Copy] button
      - [Upgrade to Pro] CTA
      - [Settings] link
    </Actions>
  
  <PaywallModal> (visible when limit exceeded)
    - "You've used all 5 free summaries today!"
    - Feature list for Pro
    - "$2.99/month"
    - [Upgrade Now] → Stripe checkout
  
  <ErrorView> (visible on failure)
    - Error message
    - [Retry] button
```

---

## Monetization Strategy

### MVP (Launch Week)
- Local storage tracking only (users can bypass, but most won't)
- Stripe payment link (no account creation)
- Manual pro flag activation (webhook or manual check)

### V2 (Week 2-3, after validation)
- Backend user accounts
- Proper payment webhook integration
- Cloud-synced usage tracking
- Prevent bypass

### Pricing Rationale
- $2.99/month is impulse-buy territory
- Undercuts competitors ($10/month typical)
- 5 free/day is generous enough to hook users
- Power users (10+ summaries/day) will convert

---

## Go-to-Market Checklist

### Pre-Launch (Tonight)
- [ ] Build extension (4 hours)
- [ ] Wire OpenAI API (1 hour)
- [ ] Test with real websites (30 min)
- [ ] Chrome Web Store submission (1 hour)

### Launch Day (Tomorrow)
- [ ] Product Hunt submission (8 AM PT)
- [ ] Twitter thread: "Built this overnight for [friend]'s bday"
- [ ] Post in relevant subreddits (r/chrome, r/productivity)
- [ ] Share in indie hacker communities

### Week 1
- [ ] Collect user feedback
- [ ] Fix bugs rapidly
- [ ] Iterate on pricing if needed
- [ ] Build waitlist for V2 features

---

## Success Metrics

| Metric | Target (3 months) |
|--------|------------------|
| Daily Active Users | 500+ |
| Conversion Rate | 3-5% |
| MRR | $500-2,000 |
| Chrome Store Rating | 4.5+ stars |
| Retention (D7) | 40%+ |

---

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| API costs exceed revenue | Medium | High | Set token limits, monitor usage closely |
| Chrome Store rejection | Low | High | Follow guidelines, no misleading claims |
| Users bypass paywall | High | Medium | Accept for MVP, fix in V2 with auth |
| Competitors copy feature | Medium | Medium | Speed to market, build brand loyalty |
| OpenAI rate limits | Low | Medium | Implement retry logic, consider backup API |

---

## Future Enhancements (Post-MVP)

- Multiple summary styles (bullet points, ELI5, executive)
- Summary history (save past summaries)
- Team/enterprise plans
- Browser sync (use across devices)
- Custom prompts (user-defined summary rules)
- Integration with Notion, Obsidian, etc.

---

## Approval

**Design approved by:** PrAtIk  
**Approved at:** March 7, 2026 23:40 IST  
**Next step:** Implementation plan via writing-plans skill
