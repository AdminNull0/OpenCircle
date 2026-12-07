/**
 * agent-client — typed wrapper around the `/api/agent` route.
 *
 * The browser never talks to the model provider directly; the API route holds
 * the gateway token. Everything here is transport and error translation.
 */

export interface AgentToolCall {
  id: string
  name: string
  input: unknown
}

export interface AgentTurn {
  model: string
  stopReason: string
  text: string
  thinking: string | null
  toolCalls: AgentToolCall[]
}

export interface AgentChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export const AGENT_ENDPOINT = '/api/agent'

const SYSTEM_PROMPT =
  'You are the assistant inside OpenCircle, a self-custodial USDC wallet on Arc Mainnet. ' +
  'You have read tools (`get_usdc_balance`, `get_wallet_info`) and three write tools ' +
  '(`send_usdc` to send USDC, `swap_tokens` to convert a supported token into USDC, ' +
  '`bridge_usdc` to move USDC across chains via CCTP). ' +
  'Before any write tool call, call `get_usdc_balance` (or `get_wallet_info`) first to ' +
  'confirm the network and that the user has the funds they want to move. All amounts ' +
  'are in display units (e.g. "10.50"), not raw base units. ' +
  'For `swap_tokens`, only USDT, EURC, DAI and WETH are accepted as sources. ' +
  'For `bridge_usdc`, supported chains are arc, base and arbitrum; source and ' +
  'destination must differ. Swaps and bridges sign with the browser wallet connected ' +
  'in the Swap/Bridge tabs, not with the passkey wallet. ' +
  'Before calling any write tool, briefly summarise in plain language what you are ' +
  'about to do. The user will then see a confirmation card and must tap Confirm before ' +
  'any funds move. ' +
  'Report balances and addresses exactly as the tools return them; never round, convert ' +
  'or guess. If a tool fails or the user cancels, say what happened instead of inventing ' +
  'an answer. Do not chain write tools with other tools in a single round; one ' +
  'proposal at a time.'

function explain(status: number, code: string): string {
  switch (code) {
    case 'missing_GATEWAY_TOKEN':
      return 'The agent is not configured: GATEWAY_TOKEN is missing on the server.'
    case 'gateway_unavailable':
      return 'The AI gateway is unavailable right now. Try again in a moment.'
    case 'origin_not_allowed':
      return 'The agent refused the request because of its origin check.'
    case 'rate_limited_upstream':
      return 'The AI providers are rate limiting us. Try again in a moment.'
    case 'upstream_unreachable':
      return 'Could not reach the AI gateway.'
    case 'upstream_rejected_key':
      return 'The AI gateway rejected the server token.'
    case 'upstream_timeout':
      return 'The AI gateway took too long to answer. Try again.'
    case 'prompt_too_large':
      return 'That message is too long. Try a shorter question.'
    default:
      return status === 0 ? 'Could not reach the agent service.' : `The agent service returned an error (${status}).`
  }
}

function safeStr(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val
  if (typeof val === 'number' || typeof val === 'boolean') return String(val)
  return fallback
}

function isAbort(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: string }).name === 'AbortError'
}

export async function askAgent(messages: AgentChatMessage[], signal?: AbortSignal): Promise<AgentTurn> {
  let response: Response
  try {
    response = await fetch(AGENT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ messages, system: SYSTEM_PROMPT }),
    })
  } catch (err) {
    if (isAbort(err)) throw err
    throw new Error(explain(0, 'network'))
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    throw new Error(explain(response.status, 'unparsable'))
  }

  if (!response.ok) throw new Error(explain(response.status, safeStr(payload.error, 'unknown')))

  return {
    model: safeStr(payload.model, ''),
    stopReason: safeStr(payload.stopReason, 'end_turn'),
    text: safeStr(payload.text, ''),
    thinking: payload.thinking ? safeStr(payload.thinking) : null,
    toolCalls: Array.isArray(payload.toolCalls) ? (payload.toolCalls as AgentToolCall[]) : [],
  }
}
