# OpenCircle

Open-source, self-custodial USDC wallet on **Arc Mainnet**, built with **Expo** (Expo Router + React Native Web) and deployed with **EAS Hosting**.

Wallets are Circle Modular Wallets: a passkey (WebAuthn) signer on an ERC-4337 smart account. There is no seed phrase, and no private key ever reaches the client.

| Tab | What it does |
| :-- | :-- |
| Send | Send USDC from the passkey wallet (user operation, gas paid in USDC). |
| Receive | Address + scannable QR code. |
| Swap | Swap USDT / EURC / DAI / WETH into USDC on Arc via Circle App Kit (browser wallet). |
| Bridge | Move USDC between Arc, Base and Arbitrum via Circle App Kit + CCTP (browser wallet). |
| Agent | Chat assistant that reads wallet state and proposes transfers, swaps and bridges. Every write needs an in-chat confirmation **and** a passkey/wallet signature. |

Originally generated with [Arc Studio](https://studio.arc.io) as a Vite PWA, then ported to Expo. The original project memory and security audit are in [`docs/`](docs/).

## Architecture

```
src/
├── app/
│   ├── _layout.tsx        # fonts, wagmi, react-query, toasts
│   ├── index.tsx          # wallet screen + tab bar + sign-out gate
│   ├── +html.tsx          # web <head>: PWA manifest, icons, theme
│   └── api/agent+api.ts   # server route → Null AI Gateway (holds GATEWAY_TOKEN)
├── components/            # React Native UI (rendered on web by react-native-web)
├── hooks/                 # useCircleWallet, useUsdcBalance, useAgent, useAppKitActions…
├── lib/                   # Circle config, credential store, agent tools, theme
└── context/               # Arc Mainnet network config
public/                    # icons + manifest.webmanifest (served at /)
contracts/                 # Foundry CREATE2 deploy scripts carried over from the original repo
docs/                      # original Arc Studio project memory and security audit
```

- **Passkey wallet:** `@circle-fin/modular-wallets-core` + viem account abstraction. The public credential is stored in IndexedDB with localStorage and cookie mirrors. Opening the wallet is prompt-free if "Remember me" is on; every send asks the authenticator.
- **Swap / Bridge:** Circle App Kit signs through a wagmi `injected` connector (MetaMask, Rabby…). The passkey smart account is not an EIP-1193 provider, so these two tabs use a browser wallet.
- **Agent:** the model only proposes. Tools run in the browser (`src/lib/agent-tools.ts`), the tool catalog is server-owned, the loop is capped at 4 rounds, and write tools wait for the user's Confirm before running.
- **AI provider:** `/api/agent` calls the [Null AI Gateway](https://null-ai-gateway.admin-null0.workers.dev) (OpenAI-compatible, tool calling, cascade fallback). The token is server-only.

## Run locally

```bash
npm install
cp .env.example .env        # fill EXPO_PUBLIC_CIRCLE_CLIENT_KEY and GATEWAY_TOKEN
npm run web                 # http://localhost:8081
npm run typecheck
```

Passkeys need HTTPS or `localhost`.

## Environment

| Variable | Where | Notes |
| :-- | :-- | :-- |
| `EXPO_PUBLIC_CIRCLE_CLIENT_KEY` | client bundle | Circle client key (public by design). Add the deploy domain to its allowed domains in the Circle Console. |
| `GATEWAY_TOKEN` | server only | Null AI Gateway token for `/api/agent`. |
| `AGENT_MODEL` | server, optional | Gateway model, default `gemini:gemini-flash-latest`. |
| `AGENT_ALLOWED_ORIGINS` | server, optional | Extra allowed origins for `/api/agent`, comma separated. |

## Deploy (EAS Hosting)

```bash
eas init                                   # once, links the project to the admin.null0 account
eas env:create --environment production --name GATEWAY_TOKEN --value "<token>" --visibility secret
eas env:create --environment production --name EXPO_PUBLIC_CIRCLE_CLIENT_KEY --value "<key>" --visibility plaintext
npx expo export --platform web --environment production   # or keep the key in .env at export time
eas deploy --prod --environment production
```

## Security notes

- Amount and address validation is strict (`^\d{1,12}(\.\d{1,6})?$`, 0x-40-hex, no zero address, no send-to-self in the Send form).
- A send in flight blocks a second send (`sendingRef`), and bridge/retry buttons are disabled while running.
- `scrub()` removes the client key from every error string that reaches the UI.
- Sign-out requires a confirm dialog and a WebAuthn re-authentication.
- The Arc Studio telemetry (`tracing.ts`, `console-capture.ts`) was not ported. It posted RPC bodies to the parent frame (audit finding MED-02).

## License

MIT, see [LICENSE](LICENSE).
