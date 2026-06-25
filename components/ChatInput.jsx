'use client'
import { useState, useRef, useEffect } from 'react'

export default function ChatInput({ onSend, isLoading, onStop }) {
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 180) + 'px'
    }
  }, [input])

  const handleSend = () => {
    if (!input.trim() || isLoading) return
    onSend(input.trim())
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const canSend = input.trim().length > 0 && !isLoading

  return (
    <div style={{
      borderTop: '1px solid rgba(255,255,255,0.07)',
      background: '#0d0d14',
      padding: '12px 20px 16px',
    }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        {/* Input area */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
          background: '#1a1a28',
          borderRadius: 11,
          padding: '10px 10px 10px 16px',
          border: focused
            ? '1px solid rgba(76,159,255,0.45)'
            : '1px solid rgba(255,255,255,0.07)',
          transition: 'border-color 0.15s',
        }}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask anything…"
            rows={1}
            disabled={isLoading}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#e6e6f0',
              fontSize: '0.9rem',
              lineHeight: 1.6,
              resize: 'none',
              fontFamily: 'inherit',
              maxHeight: 180,
              padding: 0,
              letterSpacing: '-0.1px',
            }}
          />

          {/* Send / Stop */}
          {isLoading ? (
            <button
              onClick={onStop}
              title="Stop generating"
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: '1px solid rgba(255,107,107,0.4)',
                background: 'rgba(255,107,107,0.1)',
                color: '#ff6b6b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,107,0.2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,107,107,0.1)'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="5" width="14" height="14" rx="2" />
              </svg>
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!canSend}
              title="Send message"
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: 'none',
                background: canSend ? '#4c9fff' : 'rgba(255,255,255,0.06)',
                color: canSend ? '#fff' : '#383856',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: canSend ? 'pointer' : 'default',
                flexShrink: 0,
                transition: 'background 0.15s, color 0.15s',
              }}
              onMouseEnter={e => { if (canSend) e.currentTarget.style.background = '#3d8fe8' }}
              onMouseLeave={e => { if (canSend) e.currentTarget.style.background = '#4c9fff' }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Hint */}
        <p style={{
          textAlign: 'center',
          fontSize: 11,
          color: '#383856',
          marginTop: 8,
          letterSpacing: '0.02em',
        }}>
          Enter to send · Shift + Enter for new line
        </p>
      </div>
    </div>
  )
}
