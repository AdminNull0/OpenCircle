# OpenCircle — project memory (Expo)

Self-custodial USDC wallet on Arc Mainnet. Expo SDK 58, Expo Router (`src/app`), React Native Web, web-only (`"platforms": ["web"]`). Deployed with EAS Hosting under the `admin.null0` Expo account. Git remote: `AdminNull0/OpenCircle`.

Ported from the Arc Studio Vite app (`C:\Users\VAI\Github\OpenCircle`, remote `altaga/OpenCircle`). The original memory is `docs/ARC_STUDIO_PROJECT_MEMORY.md` and the original audit is `docs/security-audit.md` (it targets an older testnet build).

## What changed in the port
- UI rewritten from DOM + Tailwind + framer-motion to React Native primitives (`src/components/ui.tsx`), lucide-react-native, react-native-svg, react-native-qrcode-svg, expo-linear-gradient, expo-clipboard. `sonner` replaced by `src/components/Toast.tsx`.
- Logic copied unchanged: `useCircleWallet`, `useUsdcBalance`, `useAgent`, `useAppKitActions`, `useSessionPersistence`, `credential-store`, `agent-tools`, `agent-tools-schema`, `NetworkContext`. `useCircleWallet` got one type fix (`accountAddress: Hex`).
- Netlify Function → Expo API route `src/app/api/agent+api.ts`. MiniMax → Null AI Gateway (workspace rule: the gateway is the only AI provider). OpenAI tool format, `<think>` blocks split into `thinking`.
- `VITE_CLIENT_KEY_MAINNET` → `EXPO_PUBLIC_CIRCLE_CLIENT_KEY`. `MINIMAX_APIKEY` → `GATEWAY_TOKEN` (server only).
- Swap/Bridge: the original declared a wagmi `injected` connector but never let the user connect it, so both tabs always failed with "Connect a wallet". `src/components/ConnectWallet.tsx` adds that step.
- wagmi `injected` comes from `@wagmi/core`. Do not import `wagmi/connectors`: it bundles Porto, whose nested `ox` copy breaks Metro.
- `viem` is pinned once through `"overrides": { "viem": "$viem" }`. Duplicate viem copies break the account types between modular-wallets-core and the app.
- Send form: allowed again after a success or error (the original stayed locked until reload), and blocks send-to-self.
- Telemetry (`tracing.ts`, `console-capture.ts`), the service worker, and the "Built with Arc Studio" fixed watermark were not ported. A small credit link is on the sign-in screen.

## Gotchas
- EAS Hosting overwrites the `Origin` request header with the deployment's own origin, so an Origin allowlist always passes there. `/api/agent` filters on `Sec-Fetch-Site: same-origin` (browser-set, required in production) plus `Content-Type: application/json`. This is cost control only: a script can forge both headers. Real abuse protection needs rate limiting or auth.
- Agent model: `gemini:gemini-3-flash-preview` (~1–2 s, correct tool calls). `gemini-flash-latest` hung >40 s through the gateway. The route aborts the gateway call after 45 s (504 `upstream_timeout`).
- A new EAS deployment takes a short while to serve on the production alias; re-test a minute after `eas deploy`.
- SDK 58 `+html.tsx` must spread `useServerDocumentContext()` (`headNodes`/`bodyNodes`), otherwise no JS bundles are injected and the page never hydrates. Output is `static` + `apiRoutes: true`.
- Passkeys are bound to the domain (rpId). Wallets created on the old Netlify domain do not open on the new domain; users create a new wallet or sign in where it was made.
- The Circle client key must list the deploy domain in the Circle Console, or every Circle call returns 401.
- Safari evicts IndexedDB/localStorage after 7 days unless the site is installed to the Home Screen; `InstallBanner` and `SessionPersistenceWarning` handle that.
- Sign-out = confirm modal + WebAuthn re-auth. Both are required before `forgetCredential`.
- Every error string shown to users goes through `friendlyWalletError` or `safeErrorText` (both call `scrub`).

## Commands
`npm run web`, `npm run typecheck`, `npx expo export --platform web`, `eas deploy --prod --environment production`.
