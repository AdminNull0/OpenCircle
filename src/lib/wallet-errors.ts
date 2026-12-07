/**
 * wallet-errors — turn SDK noise into something a person can act on.
 *
 * Every rule produces a plain sentence plus the action to take, scrubbed on the
 * way out so a payload can never carry the client key to the screen.
 */
import { CLIENT_KEY } from '@/lib/circle-config'

const REDACTED = '[REDACTED]'

/** Strip the client key out of any text bound for the screen or the console. */
export function scrub(input: string): string {
  if (!CLIENT_KEY) return input
  return input.includes(CLIENT_KEY) ? input.split(CLIENT_KEY).join(REDACTED) : input
}

const MAX_LENGTH = 220

/** First match wins, so the order is most-specific-first. */
const RULES: ReadonlyArray<{ test: RegExp; message: string }> = [
  {
    test: /username is duplicated/i,
    message:
      'A wallet with that name already exists on Circle. Switch to "Sign in" to open it, or pick a different name.',
  },
  {
    test: /invalid credentials|unauthorized|status:\s*401|status code 401/i,
    message:
      'Circle rejected the client key for this domain. Check EXPO_PUBLIC_CIRCLE_CLIENT_KEY and the allowed domains in the Circle Console, then redeploy.',
  },
  {
    test: /api parameter invalid|invalid parameter|invalid request/i,
    message:
      'Circle accepted the client key but rejected the request. Reload the page. If it persists, the app is sending something malformed.',
  },
  {
    test: /invalid authenticator|credential[^.]*(not found|does not exist|no credential)/i,
    message:
      'This device has no passkey for that wallet. Create one under a new name, or sign in from the device that made it.',
  },
  {
    test: /secure context|https is required|only on https/i,
    message: 'Passkeys only work over HTTPS (or on localhost). Open the app on its real domain.',
  },
  {
    test: /notallowederror|not allowed|timed out or was not allowed|user (cancell|abort|dismiss|declin)/i,
    message: 'The passkey prompt was dismissed or timed out. Tap the button again to retry.',
  },
  {
    test: /failed to fetch|networkerror|network error|load failed|econnrefused|err_internet/i,
    message: 'Could not reach Circle. Check your connection and try again.',
  },
]

function unwrap(raw: string): string {
  return raw
    .replace(/^An unknown RPC error occurred\.\s*Details:\s*/i, '')
    .replace(/\s*Version:\s*\S+$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function clip(text: string, max = MAX_LENGTH): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** Map a thrown value to a user-facing sentence. Never returns the client key. */
export function friendlyWalletError(err: unknown, _ctx: { username?: string } = {}): string {
  const errMsg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err && typeof err === 'object' && 'message' in err && typeof (err as Record<string, unknown>).message === 'string'
          ? ((err as Record<string, unknown>).message as string)
          : ''
  const raw = scrub(errMsg)
  const name = err instanceof Error ? err.name : ''

  const rule = RULES.find((r) => r.test.test(raw))
  if (rule) return clip(rule.message)
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return 'The passkey prompt was dismissed or timed out. Tap the button again to retry.'
  }
  const clean = unwrap(raw)
  if (!clean) return 'Something went wrong. Try again.'
  return clip(`Circle returned an unexpected response: ${clean}`)
}

/** Scrubbed, clipped text for any other error that reaches the UI. */
export function safeErrorText(err: unknown, max = 200): string {
  const msg = err instanceof Error ? err.message : String(err)
  return clip(scrub(msg), max)
}
