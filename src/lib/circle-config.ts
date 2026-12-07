/**
 * Circle config — Arc Mainnet only.
 *
 * Every value here is a constant except the client key. A Circle client key is
 * designed to ship in a browser bundle, so it uses the EXPO_PUBLIC_ prefix and
 * is inlined at build time. It is still never committed: it lives in `.env`.
 */
export const CIRCLE_RPC_URL = 'https://modular-sdk.circle.com/v1/rpc/w3s/buidl'

export const ARC_MAINNET = {
  chainId: 5042,
  chainPath: '/arc',
  usdcContractAddress: '0x3600000000000000000000000000000000000000',
  explorer: 'https://explorer.arc.io',
} as const

/** The only client-side environment variable this app needs. */
export const CLIENT_KEY = process.env.EXPO_PUBLIC_CIRCLE_CLIENT_KEY ?? ''
