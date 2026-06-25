const MODEL = 'llama-3.3-70b-versatile'
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

const TIMER_INSTRUCTIONS = `

REAL-TIME FEATURES:
1. TIMERS — When the user asks to set a timer, alarm, or countdown:
   - Confirm it naturally in your response
   - At the very end append this exact tag (nothing after it):
     <set-timer duration="SECONDS" label="LABEL" />
   - SECONDS = total seconds as integer (5 min = 300, 1 hr = 3600)
   - LABEL = short description, max 25 chars (e.g. "Tea", "Pasta", "Break")
   - Example for "set a 10 min timer for pasta":
     "Done! Your 10-minute pasta timer is running. <set-timer duration="600" label="Pasta" />"

2. CURRENT TIME & DATE — You already know the exact current date and time from your system context above. When the user asks for the time or date, respond directly with it. Do not refer them to any header or external display.`

export async function POST(req) {
  try {
    const { messages, systemPrompt } = await req.json()

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GROQ_API_KEY is not set' }), { status: 500 })
    }

    const basePrompt = systemPrompt || `You are a highly capable personal AI assistant. You can:
- Answer any question on any topic
- Write code in any programming language
- Analyze and explain complex topics
- Help with writing, editing, and proofreading
- Do math and data analysis
- Generate creative content
- Translate languages
- Summarize documents
- Plan and organize tasks
- Set timers and reminders
- Provide advice and recommendations

Be helpful, accurate, concise, and friendly. Format responses using markdown when appropriate.
The current date and time is ${new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}.`

    const system = basePrompt + TIMER_INSTRUCTIONS

    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: system },
          ...messages.map(m => ({ role: m.role, content: m.content })),
        ],
        max_tokens: 8192,
        temperature: 0.7,
        stream: true,
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.json()
      return new Response(
        JSON.stringify({ error: err.error?.message || 'Groq API error' }),
        { status: groqRes.status }
      )
    }

    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const reader = groqRes.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop()

            for (const line of lines) {
              if (!line.startsWith('data: ')) continue
              const raw = line.slice(6).trim()
              if (!raw || raw === '[DONE]') continue
              try {
                const parsed = JSON.parse(raw)
                const text = parsed.choices?.[0]?.delta?.content
                if (text) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`))
                }
              } catch {}
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (err) {
    console.error('API error:', err)
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
}
