'use client'
import { useState } from 'react'

const S = {
  sidebar: {
    width: 260,
    background: '#12121c',
    borderRight: '1px solid rgba(255,255,255,0.07)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    flexShrink: 0,
  },
  header: {
    padding: '18px 16px 14px',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logo: {
    width: 26,
    height: 26,
    borderRadius: 7,
    background: '#4c9fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 10,
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.5px',
    flexShrink: 0,
  },
  wordmark: {
    fontSize: 13,
    fontWeight: 600,
    color: '#e6e6f0',
    letterSpacing: '-0.3px',
  },
  newBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    width: '100%',
    padding: '8px 12px',
    borderRadius: 7,
    border: '1px solid rgba(76, 159, 255, 0.28)',
    background: 'rgba(76, 159, 255, 0.07)',
    color: '#4c9fff',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s',
    letterSpacing: '-0.1px',
  },
  convItem: (active) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 10px 8px 12px',
    borderRadius: 7,
    cursor: 'pointer',
    marginBottom: 1,
    transition: 'background 0.12s',
    background: active ? 'rgba(76, 159, 255, 0.1)' : 'transparent',
    borderLeft: `2px solid ${active ? '#4c9fff' : 'transparent'}`,
    marginLeft: 2,
  }),
  convTitle: (active) => ({
    flex: 1,
    fontSize: 13,
    color: active ? '#d0d0e8' : '#7070a0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    letterSpacing: '-0.1px',
  }),
  iconBtn: {
    padding: '3px 4px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    borderRadius: 4,
    color: '#7070a0',
    display: 'flex',
    alignItems: 'center',
    transition: 'color 0.12s',
    flexShrink: 0,
  },
  footer: {
    padding: '12px 16px',
    borderTop: '1px solid rgba(255,255,255,0.07)',
  },
  footerText: {
    fontSize: 10,
    color: '#383856',
    textAlign: 'center',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
}

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onCreate,
  onDelete,
  onRename,
  isOpen,
  onClose,
}) {
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [hoverNewBtn, setHoverNewBtn] = useState(false)
  const [hoverItems, setHoverItems] = useState({})

  const startEdit = (e, conv) => {
    e.stopPropagation()
    setEditingId(conv.id)
    setEditTitle(conv.title)
  }

  const saveEdit = (id) => {
    if (editTitle.trim()) onRename(id, editTitle.trim())
    setEditingId(null)
  }

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
            zIndex: 20, display: 'none',
          }}
          className="xl:hidden"
        />
      )}

      <aside
        className={`fixed xl:relative z-30 xl:z-auto transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full xl:translate-x-0'
        }`}
        style={S.sidebar}
      >
        {/* Header */}
        <div style={S.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={S.logo}>AI</div>
            <span style={S.wordmark}>Personal AI</span>
          </div>
          <button
            onClick={onClose}
            className="xl:hidden"
            style={{ ...S.iconBtn, padding: 4 }}
            onMouseEnter={e => e.currentTarget.style.color = '#e6e6f0'}
            onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* New Chat */}
        <div style={{ padding: '12px 10px 6px' }}>
          <button
            onClick={onCreate}
            style={{
              ...S.newBtn,
              background: hoverNewBtn ? 'rgba(76,159,255,0.13)' : 'rgba(76,159,255,0.07)',
              borderColor: hoverNewBtn ? 'rgba(76,159,255,0.45)' : 'rgba(76,159,255,0.28)',
            }}
            onMouseEnter={() => setHoverNewBtn(true)}
            onMouseLeave={() => setHoverNewBtn(false)}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New conversation
          </button>
        </div>

        {/* Conversation list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
          {conversations.length === 0 && (
            <p style={{ textAlign: 'center', color: '#383856', fontSize: 12, marginTop: 44, lineHeight: 1.7, padding: '0 20px' }}>
              No conversations yet.
              <br />Start one above.
            </p>
          )}

          {[...conversations].reverse().map(conv => {
            const active = activeId === conv.id
            const hovered = hoverItems[conv.id]
            return (
              <div
                key={conv.id}
                onClick={() => { onSelect(conv.id); onClose() }}
                onMouseEnter={() => setHoverItems(h => ({ ...h, [conv.id]: true }))}
                onMouseLeave={() => setHoverItems(h => ({ ...h, [conv.id]: false }))}
                style={{
                  ...S.convItem(active),
                  background: active
                    ? 'rgba(76,159,255,0.1)'
                    : hovered ? 'rgba(255,255,255,0.04)' : 'transparent',
                }}
              >
                {editingId === conv.id ? (
                  <input
                    autoFocus
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    onBlur={() => saveEdit(conv.id)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') saveEdit(conv.id)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    onClick={e => e.stopPropagation()}
                    style={{
                      flex: 1, background: '#1a1a28', border: '1px solid rgba(76,159,255,0.4)',
                      borderRadius: 5, padding: '3px 7px', color: '#e6e6f0', fontSize: 13,
                      outline: 'none', fontFamily: 'inherit',
                    }}
                  />
                ) : (
                  <span style={S.convTitle(active)}>{conv.title}</span>
                )}

                {editingId !== conv.id && hovered && (
                  <div style={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                    <button
                      onClick={e => startEdit(e, conv)}
                      style={S.iconBtn}
                      onMouseEnter={e => e.currentTarget.style.color = '#e6e6f0'}
                      onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); onDelete(conv.id) }}
                      style={S.iconBtn}
                      onMouseEnter={e => e.currentTarget.style.color = '#ff6b6b'}
                      onMouseLeave={e => e.currentTarget.style.color = '#7070a0'}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div style={S.footer}>
          <p style={S.footerText}>Powered by Claude</p>
        </div>
      </aside>
    </>
  )
}
