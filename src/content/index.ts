// Content script: injects a floating "Summarize" button when text is selected

let floatingBtn: HTMLButtonElement | null = null

function removeButton() {
  if (floatingBtn) {
    floatingBtn.remove()
    floatingBtn = null
  }
}

function showConfirmed(btn: HTMLButtonElement) {
  btn.innerText = '✅ Ready! Click icon ↑'
  btn.style.background = 'linear-gradient(135deg, #10b981, #059669)'
  btn.style.boxShadow = '0 4px 14px rgba(16,185,129,0.5)'
  btn.style.cursor = 'default'
  btn.style.pointerEvents = 'none'
  setTimeout(() => removeButton(), 2500)
}

function createButton(x: number, y: number, text: string) {
  removeButton()

  const btn = document.createElement('button')
  btn.innerText = '✨ Summarize'
  btn.id = 'tldr-summarize-btn'

  Object.assign(btn.style, {
    position: 'fixed',
    left: `${Math.min(x, window.innerWidth - 170)}px`,
    top: `${y - 48}px`,
    zIndex: '2147483647',
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '7px 14px',
    fontSize: '13px',
    fontFamily: 'system-ui, sans-serif',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 14px rgba(99,102,241,0.5)',
    transition: 'transform 0.1s ease, box-shadow 0.1s ease',
    userSelect: 'none',
    whiteSpace: 'nowrap',
  })

  btn.addEventListener('mouseenter', () => {
    btn.style.transform = 'scale(1.05)'
    btn.style.boxShadow = '0 6px 20px rgba(99,102,241,0.65)'
  })
  btn.addEventListener('mouseleave', () => {
    btn.style.transform = 'scale(1)'
    btn.style.boxShadow = '0 4px 14px rgba(99,102,241,0.5)'
  })

  btn.addEventListener('mousedown', (e) => {
    // Prevent mousedown from clearing the selection
    e.preventDefault()
  })

  btn.addEventListener('click', () => {
    chrome.storage.local.set({ selectedText: text }, () => {
      chrome.runtime.sendMessage({ action: 'openPopup' })
      showConfirmed(btn)
    })
  })

  document.body.appendChild(btn)
  floatingBtn = btn
}

document.addEventListener('mouseup', (e) => {
  // Small delay so the selection is fully committed before we read it
  setTimeout(() => {
    const selectedText = window.getSelection()?.toString().trim() ?? ''
    if (selectedText.length >= 50) {
      createButton(e.clientX, e.clientY, selectedText)
    } else {
      removeButton()
    }
  }, 10)
})

// Hide button when user clicks elsewhere
document.addEventListener('mousedown', (e) => {
  if (floatingBtn && e.target !== floatingBtn) {
    removeButton()
  }
})

// Hide button when selection is cleared
document.addEventListener('selectionchange', () => {
  const sel = window.getSelection()?.toString().trim() ?? ''
  if (sel.length < 50) {
    removeButton()
  }
})
