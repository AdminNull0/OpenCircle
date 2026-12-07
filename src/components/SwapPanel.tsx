/**
 * SwapPanel — swap a supported token into USDC on Arc via Circle App Kit.
 *
 * Security: keyless App Kit, estimate shown before Swap is enabled, swap() only
 * runs from the explicit button, and the quote is invalidated if the wallet changes.
 */
import { useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ArrowDownUp, ExternalLink, Info } from 'lucide-react-native'
import { AppKit, SwapChain, type SwapEstimate } from '@circle-fin/app-kit'
import { createViemAdapterFromProvider } from '@circle-fin/adapter-viem-v2'
import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { arc } from 'viem/chains'
import type { EIP1193Provider } from 'viem'
import { Button, Card, Chips, FadeIn, Label, StatusBanner, sanitizeAmount } from '@/components/ui'
import { ConnectWallet } from '@/components/ConnectWallet'
import { colors, fonts, glass } from '@/lib/theme'
import { safeErrorText } from '@/lib/wallet-errors'

const kit = new AppKit()
const CHAIN = SwapChain.Arc
const CHAIN_ID = arc.id

const TOKENS_IN = ['USDT', 'EURC', 'DAI', 'WETH'] as const
type TokenIn = (typeof TOKENS_IN)[number]
type SwapPhase = 'idle' | 'estimating' | 'estimated' | 'swapping' | 'success' | 'error'

interface ReviewedSwap { estimate: SwapEstimate; tokenIn: TokenIn; amountIn: string; account: string | undefined }

export function SwapPanel() {
  const { connector, address } = useAccount()
  const chainId = useChainId()
  const { switchChainAsync } = useSwitchChain()

  const [tokenIn, setTokenIn] = useState<TokenIn>('USDT')
  const [amountIn, setAmountIn] = useState('')
  const [reviewed, setReviewed] = useState<ReviewedSwap | null>(null)
  const [phase, setPhase] = useState<SwapPhase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [txUrl, setTxUrl] = useState<string | null>(null)

  const getAdapter = async () => {
    if (!connector) throw new Error('Connect a browser wallet to swap')
    if (chainId !== CHAIN_ID) await switchChainAsync({ chainId: CHAIN_ID })
    const provider = (await connector.getProvider()) as EIP1193Provider
    return createViemAdapterFromProvider({ provider })
  }

  const invalidate = () => { setReviewed(null); setPhase('idle') }

  const reviewSwap = async () => {
    if (!/^\d{1,12}(\.\d{1,6})?$/.test(amountIn) || Number(amountIn) <= 0) { setError('Enter a valid amount'); setPhase('error'); return }
    setError(null)
    setPhase('estimating')
    try {
      const adapter = await getAdapter()
      const est = await kit.estimateSwap({
        from: { adapter, chain: CHAIN },
        tokenIn, tokenOut: 'USDC', amountIn,
        config: { slippageBps: 100 },
      })
      setReviewed({ estimate: est, tokenIn, amountIn, account: address })
      setPhase('estimated')
    } catch (err) {
      setError(safeErrorText(err))
      setPhase('error')
    }
  }

  const executeSwap = async () => {
    if (!reviewed || phase === 'swapping') return
    if (address !== reviewed.account) { setError('Wallet changed since the estimate; get a new quote.'); setPhase('error'); return }
    setPhase('swapping')
    setError(null)
    try {
      const adapter = await getAdapter()
      const result = await kit.swap({
        from: { adapter, chain: CHAIN },
        tokenIn: reviewed.tokenIn, tokenOut: 'USDC', amountIn: reviewed.amountIn,
        config: { slippageBps: 100 },
      })
      const url = result.explorerUrl ?? null
      setTxUrl(url && /^https:\/\//.test(url) ? url : null)
      setPhase('success')
      setReviewed(null)
      setAmountIn('')
    } catch (err) {
      setError(safeErrorText(err))
      setPhase('error')
    }
  }

  const reset = () => { setPhase('idle'); setReviewed(null); setError(null); setTxUrl(null) }
  const out = reviewed?.estimate.estimatedOutput?.amount ?? null

  return (
    <View style={{ gap: 12 }}>
      <ConnectWallet purpose="Swap" />
      <Card>
        <View style={{ padding: 20, gap: 16 }}>
          <View>
            <Label>You pay</Label>
            <Chips
              options={TOKENS_IN.map((t) => ({ value: t, label: t }))}
              value={tokenIn}
              onChange={(t) => { setTokenIn(t); invalidate() }}
            />
            <View style={[glass.inner, styles.inputWrap]}>
              <TextInput
                value={amountIn}
                onChangeText={(t) => { const v = sanitizeAmount(t); if (v !== null) { setAmountIn(v); invalidate() } }}
                inputMode="decimal"
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={`Amount of ${tokenIn} to swap`}
                style={styles.amount}
              />
              <Text style={styles.unit}>{tokenIn}</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center' }}>
            <View style={styles.arrow}><ArrowDownUp size={15} color={colors.muted} /></View>
          </View>

          <View>
            <Label>You receive</Label>
            <View style={[glass.inner, styles.receive]}>
              <Text style={styles.token}>USDC</Text>
              <Text style={[styles.out, { color: out ? colors.success : '#94a3b8' }]}>{out ?? '—'}</Text>
            </View>
          </View>

          <View style={styles.info}>
            <Info size={11} color={colors.subtle} />
            <Text style={styles.infoText}>Routed via LiFi · 1% max slippage · subject to LiFi ToS</Text>
          </View>

          {phase === 'swapping' ? (
            <Button label="Swapping…" loading onPress={() => {}} />
          ) : phase !== 'estimated' ? (
            <Button
              label={phase === 'estimating' ? 'Getting quote…' : 'Get quote'}
              loading={phase === 'estimating'}
              disabled={phase === 'estimating' || !amountIn || !connector}
              onPress={() => void reviewSwap()}
            />
          ) : (
            <FadeIn style={{ gap: 8 }}>
              <View style={[glass.inner, styles.quote]}>
                <Text style={styles.quoteText}>{reviewed?.amountIn} {reviewed?.tokenIn} → USDC</Text>
                <Text style={[styles.quoteText, { color: colors.success, fontFamily: fonts.semibold }]}>≈ {out ?? '—'}</Text>
              </View>
              {reviewed?.estimate.fees?.map((f, i) => (
                <Text key={i} style={styles.fee}>Fee: {String(f.amount ?? '—')} {f.token} ({f.type})</Text>
              ))}
              <Button
                label={`Swap ${reviewed?.amountIn} ${reviewed?.tokenIn} → USDC`}
                onPress={() => void executeSwap()}
              />
              <Button variant="ghost" label="Cancel" onPress={reset} />
            </FadeIn>
          )}
        </View>
      </Card>

      {phase === 'success' && (
        <StatusBanner kind="success" title="Swap complete">
          {txUrl && (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(txUrl)} style={styles.link}>
              <Text style={styles.linkText}>View on explorer</Text>
              <ExternalLink size={11} color={colors.muted} />
            </Pressable>
          )}
        </StatusBanner>
      )}
      {phase === 'error' && error && <StatusBanner kind="error" title={error} />}
    </View>
  )
}

const styles = StyleSheet.create({
  inputWrap: { marginTop: 8, flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  amount: { flex: 1, minWidth: 0, fontFamily: fonts.display, fontSize: 30, letterSpacing: -1, color: colors.ink, outlineStyle: 'none' } as object,
  unit: { fontFamily: fonts.semibold, fontSize: 15, color: colors.subtle },
  arrow: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(18,45,69,0.07)' },
  receive: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  token: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  out: { marginLeft: 'auto', fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.7 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  quote: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  quoteText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  fee: { paddingHorizontal: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  link: { marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textDecorationLine: 'underline' },
})
