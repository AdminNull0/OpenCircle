/**
 * wagmi configuration for the browser-wallet path used by Swap and Bridge.
 * Arc Mainnet plus the CCTP destinations the Bridge tab supports.
 *
 * `injected` is imported from @wagmi/core, not `wagmi/connectors`: the latter
 * re-exports every connector (Porto, Coinbase, WalletConnect…), which bloats the
 * bundle and pulls modules Metro cannot resolve.
 */
import { createConfig, http, injected } from '@wagmi/core'
import { arbitrum, arc, base, mainnet } from 'viem/chains'

export const wagmiConfig = createConfig({
  chains: [arc, base, arbitrum, mainnet],
  connectors: [injected()],
  ssr: true,
  transports: {
    [arc.id]: http(),
    [base.id]: http(),
    [arbitrum.id]: http(),
    [mainnet.id]: http(),
  },
})
