export const STORAGE_KEY = 'chatbot_conversations'

export function getConversations() {
  if (typeof window === 'undefined') return []
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch { return [] }
}

export function saveConversations(conversations) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
}

export function createConversation(title = 'New Chat') {
  return {
    id: crypto.randomUUID(),
    title,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export function updateConversationTitle(messages) {
  if (!messages.length) return 'New Chat'
  const first = messages.find(m => m.role === 'user')
  if (!first) return 'New Chat'
  const text = typeof first.content === 'string' ? first.content : first.content?.[0]?.text || ''
  return text.slice(0, 40) + (text.length > 40 ? '...' : '')
}
