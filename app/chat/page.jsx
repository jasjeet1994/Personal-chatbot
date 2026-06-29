'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import Sidebar from '@/components/Sidebar'
import Message from '@/components/Message'
import ChatInput from '@/components/ChatInput'
import {
  getConversations,
  saveConversations,
  createConversation,
  updateConversationTitle,
} from '@/lib/storage'

const SUGGESTIONS = [
  { icon: '⌨️', text: 'Write a React component for a modal dialog' },
  { icon: '✉️', text: 'Draft a professional email about a project deadline' },
  { icon: '🧠', text: 'Explain how neural networks work, simply' },
  { icon: '⏱️', text: 'Set a 5 minute timer for my coffee' },
  { icon: '📋', text: 'Create a beginner workout plan for the week' },
  { icon: '🕐', text: 'What time is it right now?' },
]

/* ── helpers ── */
function formatCountdown(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function parseTimer(content) {
  const match = content.match(/<set-timer\s+duration="(\d+)"\s+label="([^"]*)"\s*\/>/)
  if (!match) return null
  return { duration: parseInt(match[1]), label: match[2] }
}

function stripTimerTag(content) {
  return content.replace(/<set-timer[^/]*\/>/g, '').trim()
}

/* ── continuous alarm sound ── */
function startAlarmSound(ref) {
  stopAlarmSound(ref)
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()

    const playPattern = () => {
      
      const now = ctx.currentTime
      const beep = (freq, start, dur) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(0.35, start + 0.02)
        gain.gain.setValueAtTime(0.35, start + dur - 0.04)
        gain.gain.linearRampToValueAtTime(0, start + dur)
        osc.start(start)
        osc.stop(start + dur)
      }
      beep(880, now, 0.15)
      beep(880, now + 0.2, 0.15)
      beep(660, now + 0.45, 0.28)
    }

    playPattern()
    const interval = setInterval(playPattern, 1400)
    ref.current = { ctx, interval }
  } catch {}
}

function stopAlarmSound(ref) {
  if (ref.current) {
    clearInterval(ref.current.interval)
    try { ref.current.ctx.close() } catch {}
    ref.current = null
  }
}

/* ── full-screen alarm modal ── */
function AlarmModal({ alarm, onDismiss }) {
  if (!alarm) return null
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.88)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
      onClick={onDismiss}
    >
      <div
        className="alarm-glow"
        onClick={e => e.stopPropagation()}
        style={{
          background: '#12121c',
          border: '1px solid rgba(76,159,255,0.35)',
          borderRadius: 24,
          padding: '56px 72px',
          textAlign: 'center',
          maxWidth: 460,
          width: '90%',
        }}
      >
        <div className="alarm-shake" style={{ fontSize: 72, marginBottom: 24, display: 'inline-block' }}>
          ⏰
        </div>
        <h2 style={{
          fontSize: '2rem', fontWeight: 700, color: '#e6e6f0',
          margin: '0 0 10px', letterSpacing: '-0.6px',
        }}>
          Time&apos;s Up!
        </h2>
        <p style={{
          fontSize: '1.15rem', color: '#4c9fff', margin: '0 0 40px',
          fontWeight: 500, letterSpacing: '-0.2px',
        }}>
          {alarm.label}
        </p>
        <button
          onClick={onDismiss}
          style={{
            padding: '14px 48px',
            background: '#4c9fff',
            border: 'none',
            borderRadius: 12,
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 650,
            cursor: 'pointer',
            letterSpacing: '-0.2px',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#3d8fe8'}
          onMouseLeave={e => e.currentTarget.style.background = '#4c9fff'}
        >
          Dismiss
        </button>
        <p style={{ marginTop: 16, fontSize: 11, color: '#383856' }}>
          Click anywhere or Dismiss to stop the alarm
        </p>
      </div>
    </div>
  )
}

/* ── timer card shown inside chat ── */
function TimerCard({ timer, onCancel, tick }) {
  const remaining = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000))
  const pct = Math.max(0, Math.min(100, (remaining / timer.duration) * 100))

  return (
    <div style={{ display: 'flex', gap: 12, padding: '6px 24px', alignItems: 'flex-start' }}>
      <div style={{
        width: 28, height: 28, borderRadius: 7, background: 'rgba(76,159,255,0.15)',
        border: '1px solid rgba(76,159,255,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, flexShrink: 0, marginTop: 2,
      }}>
        ⏱️
      </div>
      <div style={{
        flex: 1,
        padding: '14px 16px',
        background: '#161622',
        borderRadius: '3px 12px 12px 12px',
        border: '1px solid rgba(76,159,255,0.18)',
        borderLeft: '2px solid rgba(76,159,255,0.5)',
        maxWidth: 280,
      }}>
        <div style={{ fontSize: 11, color: '#7070a0', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Active Timer
        </div>
        <div style={{ fontSize: '0.95rem', color: '#c8c8e8', fontWeight: 600, marginBottom: 8 }}>
          {timer.label}
        </div>
        {/* countdown */}
        <div style={{
          fontSize: '2rem', color: '#4c9fff',
          fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums',
          fontWeight: 700, letterSpacing: '-1px', lineHeight: 1, marginBottom: 10,
        }}>
          {formatCountdown(remaining)}
        </div>
        {/* progress bar */}
        <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 99, marginBottom: 10, overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: 99,
            background: '#4c9fff',
            width: `${pct}%`,
            transition: 'width 1s linear',
          }} />
        </div>
        <button
          onClick={() => onCancel(timer.id)}
          style={{
            fontSize: 11, color: '#7070a0', background: 'none', border: 'none',
            cursor: 'pointer', padding: 0, fontFamily: 'inherit',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#ff6b6b'}
          onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}
        >
          Cancel timer
        </button>
      </div>
    </div>
  )
}

/* ── empty state ── */
function EmptyState({ onSend }) {
  const [hovered, setHovered] = useState(null)
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '100%', padding: '40px 24px', textAlign: 'center',
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12, background: '#4c9fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18, fontWeight: 700, color: '#fff', letterSpacing: '-0.5px', marginBottom: 20,
      }}>AI</div>
      <h2 style={{ fontSize: '1.35rem', fontWeight: 650, color: '#e6e6f0', margin: '0 0 8px', letterSpacing: '-0.5px' }}>
        What&apos;s on your mind?
      </h2>
      <p style={{ fontSize: '0.875rem', color: '#7070a0', margin: '0 0 36px', maxWidth: 360, lineHeight: 1.65 }}>
        Ask me anything — code, writing, math, or set a timer.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, width: '100%', maxWidth: 580 }}>
        {SUGGESTIONS.map((s, i) => (
          <button key={i} onClick={() => onSend(s.text)}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '12px 14px', borderRadius: 9, cursor: 'pointer', textAlign: 'left',
              background: hovered === i ? '#1a1a28' : '#161622',
              border: hovered === i ? '1px solid rgba(76,159,255,0.25)' : '1px solid rgba(255,255,255,0.07)',
              transition: 'background 0.15s, border-color 0.15s', fontFamily: 'inherit',
            }}>
            <span style={{ fontSize: 15, flexShrink: 0, lineHeight: 1.4 }}>{s.icon}</span>
            <span style={{ fontSize: '0.82rem', color: '#a0a0c0', lineHeight: 1.55 }}>{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ── settings panel ── */
function SettingsPanel({ systemPrompt, onSystemPromptChange, onClearAll, onClose }) {
  return (
    <div style={{ background: '#12121c', borderBottom: '1px solid rgba(255,255,255,0.07)', padding: '14px 20px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <label style={{ fontSize: 11, color: '#7070a0', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            System Prompt
          </label>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={onClearAll} style={{ fontSize: 11, color: '#ff6b6b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>
              Delete all chats
            </button>
            <button onClick={onClose} style={{ fontSize: 11, color: '#7070a0', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>
              Done
            </button>
          </div>
        </div>
        <textarea
          value={systemPrompt} onChange={e => onSystemPromptChange(e.target.value)}
          placeholder="Optional — e.g. You are a concise coding assistant."
          rows={2}
          style={{
            width: '100%', background: '#1a1a28', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '9px 12px', color: '#e6e6f0', fontSize: '0.85rem',
            outline: 'none', resize: 'none', fontFamily: 'inherit', lineHeight: 1.6,
          }}
          onFocus={e => e.target.style.borderColor = 'rgba(76,159,255,0.45)'}
          onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
        />
      </div>
    </div>
  )
}

/* ── main page ── */
export default function ChatPage() {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [streamingContent, setStreamingContent] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [showSettings, setShowSettings] = useState(false)

  // timer state
  const [timers, setTimers] = useState([])      // active countdowns
  const [alarmModal, setAlarmModal] = useState(null) // {id, label} when fired
  const [tick, setTick] = useState(0)           // increments every second → re-renders countdowns

  const alarmSoundRef = useRef(null)
  const firedRef = useRef(new Set())
  const abortRef = useRef(null)
  const scrollAreaRef = useRef(null)
  const stickToBottom = useRef(true)

  // 1-second tick: update countdowns + fire alarms
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1)
      const now = Date.now()
      setTimers(prev => {
        if (!prev.some(t => !firedRef.current.has(t.id) && now >= t.endsAt)) return prev
        return prev.map(t => {
          if (!firedRef.current.has(t.id) && now >= t.endsAt) {
            firedRef.current.add(t.id)
            setAlarmModal({ id: t.id, label: t.label })
            startAlarmSound(alarmSoundRef)
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`⏰ ${t.label}`, { body: "Time's up!" })
            }
          }
          return t
        })
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // request notification permission once
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  const dismissAlarm = useCallback(() => {
    stopAlarmSound(alarmSoundRef)
    if (alarmModal) {
      setTimers(prev => prev.filter(t => t.id !== alarmModal.id))
      firedRef.current.delete(alarmModal.id)
    }
    setAlarmModal(null)
  }, [alarmModal])

  const cancelTimer = useCallback((id) => {
    setTimers(prev => prev.filter(t => t.id !== id))
    firedRef.current.delete(id)
  }, [])

  const addTimer = useCallback(({ duration, label }) => {
    setTimers(prev => [...prev, {
      id: Date.now(),
      label,
      duration,
      endsAt: Date.now() + duration * 1000,
    }])
  }, [])

  useEffect(() => {
    const saved = getConversations()
    setConversations(saved)
    if (saved.length > 0) setActiveId(saved[saved.length - 1].id)
  }, [])

  // Scroll to bottom — only if user hasn't scrolled up
  const scrollToBottom = useCallback(() => {
    const el = scrollAreaRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [])

  // Track whether user is at the bottom
  useEffect(() => {
    const el = scrollAreaRef.current
    if (!el) return
    const onScroll = () => {
      stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 10
    }
    const onWheel = (e) => {
      if (e.deltaY < 0) stickToBottom.current = false
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      el.removeEventListener('wheel', onWheel)
    }
  }, [])

  useEffect(() => { scrollToBottom() }, [conversations, streamingContent, timers, scrollToBottom])

  const activeConversation = conversations.find(c => c.id === activeId)
  const messages = activeConversation?.messages || []

  const save = useCallback((updated) => {
    setConversations(updated)
    saveConversations(updated)
  }, [])

  const handleCreate = useCallback(() => {
    const conv = createConversation()
    const updated = [...conversations, conv]
    save(updated)
    setActiveId(conv.id)
  }, [conversations, save])

  const handleSelect = useCallback((id) => setActiveId(id), [])

  const handleDelete = useCallback((id) => {
    const updated = conversations.filter(c => c.id !== id)
    save(updated)
    if (activeId === id) setActiveId(updated.length > 0 ? updated[updated.length - 1].id : null)
  }, [conversations, activeId, save])

  const handleRename = useCallback((id, title) => {
    save(conversations.map(c => c.id === id ? { ...c, title } : c))
  }, [conversations, save])

  const handleStop = () => abortRef.current?.abort()
  const handleClearAll = () => {
    if (confirm('Delete all conversations?')) { save([]); setActiveId(null) }
  }

  const handleSend = async (text) => {
    stickToBottom.current = true   // always scroll down when user sends
    let convId = activeId
    let currentConvs = conversations

    if (!convId) {
      const conv = createConversation()
      currentConvs = [...conversations, conv]
      convId = conv.id
      setActiveId(convId)
    }

    const userMessage = { role: 'user', content: text }
    const updatedMessages = [...(currentConvs.find(c => c.id === convId)?.messages || []), userMessage]
    const withUser = currentConvs.map(c =>
      c.id === convId ? { ...c, messages: updatedMessages, updatedAt: Date.now() } : c
    )
    save(withUser)
    setIsLoading(true)
    setStreamingContent('')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages, systemPrompt: systemPrompt || undefined }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Request failed')
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        for (const line of chunk.split('\n')) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            try {
              const parsed = JSON.parse(data)
              full += parsed.text
              setStreamingContent(full)
            } catch {}
          }
        }
      }

      // parse timer command
      const timerData = parseTimer(full)
      if (timerData) addTimer(timerData)

      const cleanContent = stripTimerTag(full)
      const assistantMessage = { role: 'assistant', content: cleanContent }
      const finalMessages = [...updatedMessages, assistantMessage]
      const title = updateConversationTitle(finalMessages)

      save(withUser.map(c =>
        c.id === convId ? { ...c, messages: finalMessages, title, updatedAt: Date.now() } : c
      ))
    } catch (err) {
      if (err.name !== 'AbortError') {
        const errMsg = { role: 'assistant', content: `Error: ${err.message}` }
        save(withUser.map(c =>
          c.id === convId ? { ...c, messages: [...updatedMessages, errMsg], updatedAt: Date.now() } : c
        ))
      }
    } finally {
      setIsLoading(false)
      setStreamingContent('')
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#0d0d14' }}>

      {/* Full-screen alarm modal */}
      <AlarmModal alarm={alarmModal} onDismiss={dismissAlarm} />

      <Sidebar
        conversations={conversations} activeId={activeId}
        onSelect={handleSelect} onCreate={handleCreate}
        onDelete={handleDelete} onRename={handleRename}
        isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0, alignItems: 'stretch', justifyContent: 'center' }}>
      <div style={{ width: '50%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, minHeight: 0 }}>

        {/* Topbar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 16px', height: 52,
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          background: '#0d0d14', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={() => setSidebarOpen(true)} className="xl:hidden"
              style={{ padding: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#7070a0', borderRadius: 6, display: 'flex' }}
              onMouseEnter={e => e.currentTarget.style.color = '#e6e6f0'}
              onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="3" y1="7" x2="21" y2="7" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="17" x2="21" y2="17" />
              </svg>
            </button>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#7070a0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 240 }}>
              {activeConversation?.title || 'Personal AI'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button onClick={() => setShowSettings(s => !s)} title="Settings"
              style={{ padding: 7, background: 'none', border: 'none', cursor: 'pointer', color: showSettings ? '#4c9fff' : '#7070a0', borderRadius: 6, display: 'flex' }}
              onMouseEnter={e => { if (!showSettings) e.currentTarget.style.color = '#e6e6f0' }}
              onMouseLeave={e => { if (!showSettings) e.currentTarget.style.color = '#7070a0' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
            </button>
            <button onClick={handleCreate} title="New chat"
              style={{ padding: 7, background: 'none', border: 'none', cursor: 'pointer', color: '#7070a0', borderRadius: 6, display: 'flex' }}
              onMouseEnter={e => e.currentTarget.style.color = '#e6e6f0'}
              onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </div>
        </div>

        {/* Settings panel */}
        {showSettings && (
          <SettingsPanel systemPrompt={systemPrompt} onSystemPromptChange={setSystemPrompt}
            onClearAll={handleClearAll} onClose={() => setShowSettings(false)} />
        )}

        {/* Messages area */}
        <div ref={scrollAreaRef} className="no-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '8px 0', minHeight: 0 }}>
          {messages.length === 0 && !isLoading && timers.length === 0 ? (
            <EmptyState onSend={handleSend} />
          ) : (
            <div style={{ maxWidth: 768, margin: '0 auto', paddingBottom: 16 }}>
              {messages.map((msg, i) => (
                <Message key={i} message={msg} isStreaming={false} />
              ))}

              {isLoading && streamingContent && (
                <Message message={{ role: 'assistant', content: streamingContent }} isStreaming={true} />
              )}

              {isLoading && !streamingContent && (
                <div style={{ display: 'flex', gap: 12, padding: '10px 24px', alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: '#4c9fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#fff', flexShrink: 0, marginTop: 2 }}>AI</div>
                  <div style={{ padding: '12px 16px', background: '#161622', borderRadius: '3px 12px 12px 12px', border: '1px solid rgba(255,255,255,0.07)', borderLeft: '2px solid #4c9fff', display: 'flex', gap: 5, alignItems: 'center' }}>
                    {[0, 150, 300].map(delay => (
                      <span key={delay} style={{ display: 'inline-block', width: 5, height: 5, borderRadius: '50%', background: '#7070a0', animation: `dotPop 1.2s ${delay}ms ease-in-out infinite` }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Active timer cards — shown in chat area */}
              {timers.map(t => (
                <TimerCard key={t.id} timer={t} onCancel={cancelTimer} tick={tick} />
              ))}

              <div />
            </div>
          )}
        </div>

        <ChatInput onSend={handleSend} isLoading={isLoading} onStop={handleStop} />
      </div>
      </div>
    </div>
  )
}
