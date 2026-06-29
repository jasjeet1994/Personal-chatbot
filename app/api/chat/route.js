const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const MODELS = [
  // Large / flagship free
  'openai/gpt-oss-120b:free',
  'moonshotai/kimi-k2:free',
  'meta-llama/llama-4-maverick:free',
  'meta-llama/llama-4-scout:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'nvidia/llama-3.1-nemotron-70b-instruct:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
  'tngtech/deepseek-r1t-chimera:free',
  'deepseek/deepseek-prover-v2:free',
  'featherless/qwerky-72b:free',
  // Mid-size free
  'qwen/qwen3-235b-a22b:free',
  'qwen/qwen3-30b-a3b:free',
  'qwen/qwen3-14b:free',
  'qwen/qwen-2.5-72b-instruct:free',
  'qwen/qwen-2.5-vl-72b-instruct:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'mistralai/devstral-small:free',
  'google/gemma-3-27b-it:free',
  'google/gemma-2-27b-it:free',
  'microsoft/phi-3-medium-128k-instruct:free',
  'poolside/laguna-xs.2:free',
  'cohere/north-mini-code:free',
  'liquid/lfm-40b:free',
  // Small free
  'meta-llama/llama-3.1-8b-instruct:free',
  'qwen/qwen3-8b:free',
  'qwen/qwen3-4b:free',
  'qwen/qwen-2.5-7b-instruct:free',
  'qwen/qwen-2.5-vl-7b-instruct:free',
  'qwen/qwen-2-7b-instruct:free',
  'google/gemma-3-12b-it:free',
  'google/gemma-3-4b-it:free',
  'google/gemma-2-9b-it:free',
  'mistralai/mistral-7b-instruct:free',
  'microsoft/phi-3-mini-128k-instruct:free',
  'amazon/nova-lite-v1:free',
  'amazon/nova-micro-v1:free',
  'openchat/openchat-7b:free',
  'huggingfaceh4/zephyr-7b-beta:free',
  'sarvamai/sarvam-m:free',
  'thudm/glm-4-9b:free',
  'nousresearch/nous-capybara-7b:free',
  'undi95/toppy-m-7b:free',
  'gryphe/mythomist-7b:free',
]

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

async function tryFetch(model, body, apiKey) {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'http://localhost:3000',
      'X-Title': 'Personal AI Chatbot',
    },
    body: JSON.stringify({ ...body, model }),
  })

  if (!res.ok) {
    const err = await res.json()
    const msg = err.error?.message || ''
    console.warn(`Model ${model} failed: ${msg}`)
    return null
  }

  return res
}

export async function POST(req) {
  try {
    const { messages, systemPrompt } = await req.json()

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), { status: 400 })
    }

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'OPENROUTER_API_KEY is not set' }), { status: 500 })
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

    const body = {
      messages: [
        { role: 'system', content: system },
        ...messages.map(m => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 4096,
      temperature: 0.7,
      stream: true,
    }

    let apiRes = null
    for (const model of MODELS) {
      apiRes = await tryFetch(model, body, apiKey)
      if (apiRes) {
        console.log(`Using model: ${model}`)
        break
      }
    }

    if (!apiRes) {
      return new Response(
        JSON.stringify({ error: 'All models are currently unavailable. Please try again shortly.' }),
        { status: 503 }
      )
    }

    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const reader = apiRes.body.getReader()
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
