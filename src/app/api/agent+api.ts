/**
 * Expo Router API route: the agent's only door to the model.
 *
 * Replaces the Netlify Function of the Vite app. It calls the Null AI Gateway
 * (the workspace's single AI provider, OpenAI-compatible) with a server-owned
 * tool catalog. GATEWAY_TOKEN is a server-only env var (no EXPO_PUBLIC_ prefix),
 * so it never reaches the browser bundle.
 *
 * This route never touches the wallet. It only returns a plan; tools execute in
 * the browser, where the passkey lives.
 */
import { AGENT_TOOLS } from '@/lib/agent-tools-schema'

const GATEWAY_URL = 'https://null-ai-gateway.admin-null0.workers.dev'
/** Tool calling needs a provider that honours `tools`; fallback cascades on failure. */
// Benchmarked: ~2 s with correct tool calls. `gemini-flash-latest` hung (>40 s).
const DEFAULT_MODEL = 'gemini:gemini-3-flash-preview'

const MAX_TOKENS = 800
const MAX_INPUT_BYTES = 16_000
const MAX_TURNS = 24
const MODEL_RE = /^[\w.:/-]{1,96}$/

function json(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

/**
 * Same-origin check. A cost control against the endpoint being used as an open
 * relay, not authentication: a non-browser client can forge every header.
 *
 * Measured on EAS Hosting: the platform overwrites `Origin` with the
 * deployment's own origin, so an Origin allowlist alone always passes there.
 * `Sec-Fetch-Site` is a browser-set (forbidden) header and does reach the
 * function, so it is the check that actually stops cross-site browser calls,
 * including "simple" no-cors POSTs that skip the CORS preflight.
 */
function requestAllowed(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site !== null && site !== 'same-origin') return false
  // Production requires the browser header; plain scripts (curl, fetch from Node) don't send it.
  if (site === null && process.env.NODE_ENV === 'production') return false
  // A JSON content type forces a CORS preflight for any cross-origin browser call.
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return false
  return originAllowed(request)
}

function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  let o: URL
  try {
    o = new URL(origin)
  } catch {
    return false
  }
  // Explicit allowlist. Host headers are not trusted: behind EAS Hosting they do
  // not reflect the public origin, and comparing against them failed open.
  if (PROD_ORIGINS.includes(o.origin) || PREVIEW_ORIGIN_RE.test(o.origin)) return true
  const extra = (process.env.AGENT_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (extra.includes(o.origin)) return true
  // Local development only; in production anyone can send `Origin: http://localhost`.
  if (process.env.NODE_ENV !== 'production' && (o.hostname === 'localhost' || o.hostname === '127.0.0.1')) return true
  return false
}

const PROD_ORIGINS = ['https://opencircle.expo.app']
/** EAS Hosting preview deployments of this project, e.g. https://opencircle--abc123.expo.app */
const PREVIEW_ORIGIN_RE = /^https:\/\/opencircle--[a-z0-9]+\.expo\.app$/

/** Upper bound on one gateway round-trip, so a slow cascade cannot hang the route. */
const UPSTREAM_TIMEOUT_MS = 45_000

interface OpenAiToolCall { id?: string; function?: { name?: string; arguments?: string } }
interface OpenAiCompletion {
  model?: string
  choices?: Array<{ finish_reason?: string; message?: { content?: string | null; reasoning_content?: string | null; tool_calls?: OpenAiToolCall[] } }>
  usage?: Record<string, unknown>
  _null_gateway?: { provider?: string; model?: string }
}

/** Split `<think>` blocks out of the visible text so reasoning never leaks into replies. */
function splitThinking(content: string): { text: string; thinking: string } {
  let thinking = ''
  const text = content.replace(/<think>([\s\S]*?)<\/think>/gi, (_m, inner: string) => {
    thinking += inner
    return ''
  })
  return { text: text.trim(), thinking: thinking.trim() }
}

function normalise(payload: OpenAiCompletion) {
  const choice = payload.choices?.[0]
  const msg = choice?.message ?? {}
  const { text, thinking } = splitThinking(typeof msg.content === 'string' ? msg.content : '')
  const reasoning = [thinking, typeof msg.reasoning_content === 'string' ? msg.reasoning_content.trim() : '']
    .filter(Boolean)
    .join('\n')

  const toolCalls = (msg.tool_calls ?? [])
    .map((c) => {
      let input: unknown = {}
      try {
        input = c.function?.arguments ? JSON.parse(c.function.arguments) : {}
      } catch {
        input = {}
      }
      return { id: String(c.id ?? ''), name: String(c.function?.name ?? ''), input }
    })
    .filter((c) => c.name)

  const via = payload._null_gateway
  return {
    model: via?.provider && via?.model ? `${via.provider}:${via.model}` : (payload.model ?? DEFAULT_MODEL),
    stopReason: toolCalls.length > 0 ? 'tool_use' : (choice?.finish_reason ?? 'end_turn'),
    text,
    thinking: reasoning || null,
    toolCalls,
    usage: payload.usage ?? null,
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!requestAllowed(request)) return json(403, { error: 'origin_not_allowed' })

  const token = process.env.GATEWAY_TOKEN
  if (!token) return json(500, { error: 'missing_GATEWAY_TOKEN' })

  const raw = await request.text()
  if (raw.length > MAX_INPUT_BYTES * 2) return json(413, { error: 'prompt_too_large' })

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return json(400, { error: 'invalid_json' })
  }

  const { messages, system } = (parsed ?? {}) as { messages?: unknown; system?: unknown }
  if (!Array.isArray(messages) || messages.length === 0) return json(400, { error: 'messages_required' })
  if (new TextEncoder().encode(JSON.stringify(messages)).length > MAX_INPUT_BYTES) {
    return json(413, { error: 'prompt_too_large' })
  }

  // Only string-role/string-content chat turns survive; nothing else is forwarded.
  const safeMessages = messages
    .filter(
      (m): m is { role: string; content: string } =>
        typeof m === 'object' && m !== null &&
        typeof (m as { role?: unknown }).role === 'string' &&
        typeof (m as { content?: unknown }).content === 'string',
    )
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content.slice(0, 8000) }))
  if (safeMessages.length === 0) return json(400, { error: 'no_valid_messages' })

  const envModel = process.env.AGENT_MODEL
  const model = envModel && MODEL_RE.test(envModel) ? envModel : DEFAULT_MODEL

  let upstream: Response
  try {
    upstream = await fetch(`${GATEWAY_URL}/v1/chat/completions`, {
      method: 'POST',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-null-fallback': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        temperature: 0.2,
        // Server-owned catalog. Tools supplied by the caller are ignored.
        tools: AGENT_TOOLS,
        tool_choice: 'auto',
        messages: [
          ...(typeof system === 'string' ? [{ role: 'system', content: system.slice(0, 4000) }] : []),
          ...safeMessages,
        ],
      }),
    })
  } catch (err) {
    if ((err as { name?: string })?.name === 'TimeoutError') return json(504, { error: 'upstream_timeout' })
    return json(502, { error: 'upstream_unreachable' })
  }

  const text = await upstream.text()
  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) return json(502, { error: 'upstream_rejected_key' })
    if (upstream.status === 429) return json(429, { error: 'rate_limited_upstream' })
    if (upstream.status === 503) return json(503, { error: 'gateway_unavailable' })
    // The upstream body is not forwarded: it can echo request context.
    return json(502, { error: 'upstream_error', status: upstream.status })
  }

  try {
    return json(200, normalise(JSON.parse(text) as OpenAiCompletion))
  } catch {
    return json(502, { error: 'upstream_returned_unexpected_shape' })
  }
}

export function GET(): Response {
  return json(405, { error: 'method_not_allowed' })
}
