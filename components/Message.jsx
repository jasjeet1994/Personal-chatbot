'use client'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

/* ── code block component ── */
function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ margin: '12px 0', borderRadius: 9, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
      {/* Code header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '7px 14px',
        background: '#0d0d14',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <span style={{
          fontSize: 11, color: '#7070a0',
          fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,monospace",
          letterSpacing: '0.04em',
        }}>
          {language || 'code'}
        </span>
        <button
          onClick={handleCopy}
          style={{
            fontSize: 11, color: copied ? '#4c9fff' : '#7070a0',
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '2px 6px', borderRadius: 4,
            transition: 'color 0.15s',
            fontFamily: 'inherit',
          }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Syntax highlighted code */}
      <SyntaxHighlighter
        style={oneDark}
        language={language || 'text'}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: 0,
          background: '#0a0a13',
          padding: '14px 16px',
          fontSize: '0.82rem',
          lineHeight: 1.65,
        }}
        codeTagProps={{
          style: {
            fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,monospace",
          },
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

/* ── markdown component overrides ── */
const mdComponents = {
  pre({ children }) {
    return <>{children}</>
  },
  code({ className, children }) {
    const match = /language-(\w+)/.exec(className || '')
    const str = String(children).replace(/\n$/, '')
    if (match) return <CodeBlock language={match[1]} code={str} />
    if (str.includes('\n')) return <CodeBlock language="" code={str} />
    return (
      <code style={{
        background: 'rgba(76,159,255,0.1)',
        color: '#88bbff',
        padding: '1px 6px',
        borderRadius: 4,
        fontSize: '0.84em',
        fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,monospace",
        border: '1px solid rgba(76,159,255,0.18)',
      }}>
        {children}
      </code>
    )
  },
}

/* ── main message component ── */
export default function Message({ message, isStreaming }) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const copyMessage = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="msg-enter"
      style={{
        display: 'flex',
        gap: 12,
        padding: '10px 24px',
        flexDirection: isUser ? 'row-reverse' : 'row',
        alignItems: 'flex-start',
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 7,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '-0.3px',
          marginTop: 2,
          ...(isUser
            ? { background: '#1c2540', color: '#7baeff' }
            : { background: '#4c9fff', color: '#fff' }
          ),
        }}
      >
        {isUser ? 'You' : 'AI'}
      </div>

      {/* Bubble + copy */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: isUser ? 'flex-end' : 'flex-start',
          maxWidth: 'min(640px, calc(100% - 52px))',
        }}
      >
        <div
          style={{
            padding: isUser ? '10px 14px' : '12px 16px',
            borderRadius: isUser ? '12px 3px 12px 12px' : '3px 12px 12px 12px',
            fontSize: '0.9rem',
            lineHeight: 1.72,
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            ...(isUser
              ? {
                  background: '#1c2540',
                  color: '#c8d8f8',
                  border: '1px solid rgba(76,159,255,0.15)',
                }
              : {
                  background: '#161622',
                  color: '#e6e6f0',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderLeft: '2px solid #4c9fff',
                }
            ),
          }}
        >
          {isUser ? (
            <p style={{ margin: 0, whiteSpace: 'pre-wrap', letterSpacing: '-0.1px' }}>
              {message.content}
            </p>
          ) : (
            <div className="md">
              <ReactMarkdown components={mdComponents}>
                {message.content}
              </ReactMarkdown>
              {isStreaming && <span className="typing-cursor" />}
            </div>
          )}
        </div>

        {/* Copy button */}
        {!isStreaming && (
          <button
            onClick={copyMessage}
            style={{
              marginTop: 5,
              padding: '3px 8px',
              fontSize: 11,
              color: copied ? '#4c9fff' : '#383856',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              transition: 'color 0.15s',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => { if (!copied) e.currentTarget.style.color = '#7070a0' }}
            onMouseLeave={e => { if (!copied) e.currentTarget.style.color = '#383856' }}
          >
            {copied ? (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
                Copy
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
