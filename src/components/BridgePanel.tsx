/**
 * BridgePanel — bridge USDC across chains with Circle App Kit + CCTP.
 *
 * Security: no private key or kit key in the client, bridge() only runs from the
 * explicit button, buttons stay disabled while a bridge is running, and soft
 * failures resume with kit.retryBridge() instead of re-sending.
 */
import { useRef, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Info } from 'lucide-react-native'
import { AppKit, BridgeChain } from '@circle-fin/app-kit'
import { createViemAdapterFromProvider } from '@circle-fin/adapter-viem-v2'
import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { arbitrum, arc, base } from 'viem/chains'
import type { EIP1193Provider } from 'viem'
import { Button, Card, Chips, FadeIn, Label, StatusBanner, sanitizeAmount } from '@/components/ui'
import { ConnectWallet } from '@/components/ConnectWallet'
import { colors, fonts, glass } from '@/lib/theme'
import { safeErrorText } from '@/lib/wallet-errors'

const kit = new AppKit()

const CHAINS = [
  { label: 'Arc', kitName: BridgeChain.Arc, chainId: arc.id },
  { label: 'Base', kitName: BridgeChain.Base, chainId: base.id },
  { label: 'Arbitrum', kitName: BridgeChain.Arbitrum, chainId: arbitrum.id },
] as const

type BridgePhase = 'idle' | 'bridging' | 'success' | 'error'
interface StepInfo { name: string; state: string; txHash?: string }

const STEP_LABELS: Record<string, string> = {
  approve: 'Approve USDC',
  burn: 'Burn on source',
  fetchAttestation: 'Waiting for attestation',
  mint: 'Mint on destination',
}

type BridgeResult = Awaited<ReturnType<typeof kit.bridge>>

export function BridgePanel() {
  const { connector } = useAccount()
  const chainId = useChainId()
  const { switchChainAsync } = useSwitchChain()

  const [sourceIdx, setSourceIdx] = useState(0)
  const [destIdx, setDestIdx] = useState(1)
  const [amount, setAmount] = useState('')
  const [phase, setPhase] = useState<BridgePhase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [steps, setSteps] = useState<StepInfo[]>([])
  const [hasRetry, setHasRetry] = useState(false)
  const lastResult = useRef<BridgeResult | null>(null)

  const source = CHAINS[sourceIdx]
  const dest = CHAINS[destIdx]
  const sameChain = sourceIdx === destIdx
  const running = phase === 'bridging'

  const getAdapter = async (forChainId: number) => {
    if (!connector) throw new Error('Connect a browser wallet to bridge')
    if (chainId !== forChainId) await switchChainAsync({ chainId: forChainId })
    const provider = (await connector.getProvider()) as EIP1193Provider
    return createViemAdapterFromProvider({ provider })
  }

  const extractSteps = (r: BridgeResult): StepInfo[] =>
    (r.steps ?? []).map((s) => ({ name: s.name, state: s.state, txHash: (s as StepInfo).txHash }))

  const settle = (r: BridgeResult, failPrefix: string) => {
    lastResult.current = r
    setSteps(extractSteps(r))
    if (r.state === 'success') { setPhase('success'); setHasRetry(false) }
    else { setError(`${failPrefix}: ${r.state}. You can retry.`); setPhase('error'); setHasRetry(true) }
  }

  const handleBridge = async () => {
    if (running) return
    if (sameChain) { setError('Source and destination must differ'); setPhase('error'); return }
    if (!/^\d{1,12}(\.\d{1,6})?$/.test(amount) || Number(amount) <= 0) { setError('Enter a valid amount'); setPhase('error'); return }
    setError(null); setPhase('bridging'); setSteps([]); setHasRetry(false)
    try {
      const fromAdapter = await getAdapter(source.chainId)
      const toAdapter = await getAdapter(dest.chainId)
      const r = await kit.bridge({
        from: { adapter: fromAdapter, chain: source.kitName },
        to: { adapter: toAdapter, chain: dest.kitName },
        amount,
      })
      settle(r, 'Bridge ended with state')
    } catch (err) {
      setError(safeErrorText(err)); setPhase('error'); setHasRetry(false)
    }
  }

  const handleRetry = async () => {
    if (running) return
    if (!lastResult.current) { setPhase('idle'); return }
    setError(null); setPhase('bridging')
    try {
      const fromAdapter = await getAdapter(source.chainId)
      const toAdapter = await getAdapter(dest.chainId)
      const r = await kit.retryBridge(lastResult.current, { from: fromAdapter, to: toAdapter })
      settle(r, 'Still not complete')
    } catch (err) {
      setError(safeErrorText(err)); setPhase('error')
    }
  }

  const chainOptions = CHAINS.map((c, i) => ({ value: i, label: c.label }))

  return (
    <View style={{ gap: 12 }}>
      <ConnectWallet purpose="Bridge" />
      <Card>
        <View style={{ padding: 20, gap: 16 }}>
          <View>
            <Label>From</Label>
            <Chips options={chainOptions} value={sourceIdx} onChange={(i) => { setSourceIdx(i); setHasRetry(false) }} />
          </View>
          <View>
            <Label>To</Label>
            <Chips options={chainOptions} value={destIdx} onChange={(i) => { setDestIdx(i); setHasRetry(false) }} invalid={sameChain} />
            {sameChain && <Text style={styles.err}>Source and destination must differ</Text>}
          </View>

          <View>
            <Label>Amount</Label>
            <View style={[glass.inner, styles.inputWrap]}>
              <TextInput
                value={amount}
                onChangeText={(t) => { const v = sanitizeAmount(t); if (v !== null) setAmount(v) }}
                inputMode="decimal"
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel="Amount of USDC to bridge"
                style={styles.amount}
              />
              <Text style={styles.unit}>USDC</Text>
            </View>
          </View>

          <View style={styles.info}>
            <Info size={11} color={colors.subtle} />
            <Text style={styles.infoText}>CCTP v2 fast mode (~8–20s) · fees may apply on some routes</Text>
          </View>

          {!hasRetry ? (
            <Button
              label={running ? 'Bridging…' : `Bridge ${amount || '0'} USDC`}
              loading={running}
              disabled={sameChain || !amount || running || !connector}
              onPress={() => void handleBridge()}
            />
          ) : (
            <Button label={running ? 'Retrying…' : 'Retry bridge'} loading={running} disabled={running} onPress={() => void handleRetry()} />
          )}
        </View>
      </Card>

      {steps.length > 0 && (
        <FadeIn>
          <Card>
            <View style={{ paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}>
              <Label style={{ marginBottom: 0 }}>Progress</Label>
              {steps.map((s, i) => (
                <View key={i} style={styles.step}>
                  <View style={[styles.stepDot, { backgroundColor: s.state === 'success' ? colors.success : s.state === 'error' ? colors.danger : colors.subtle }]} />
                  <Text style={styles.stepName}>{STEP_LABELS[s.name] ?? s.name}</Text>
                  <Text style={[styles.stepState, { color: s.state === 'success' ? colors.success : colors.subtle }]}>{s.state}</Text>
                </View>
              ))}
            </View>
          </Card>
        </FadeIn>
      )}

      {phase === 'success' && <StatusBanner kind="success" title="Bridge complete" />}
      {phase === 'error' && error && <StatusBanner kind="error" title={error} />}
    </View>
  )
}

const styles = StyleSheet.create({
  err: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12, color: colors.danger },
  inputWrap: { flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  amount: { flex: 1, minWidth: 0, fontFamily: fonts.display, fontSize: 30, letterSpacing: -1, color: colors.ink, outlineStyle: 'none' } as object,
  unit: { fontFamily: fonts.semibold, fontSize: 16, color: colors.subtle },
  info: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDot: { width: 8, height: 8, borderRadius: 4 },
  stepName: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.ink },
  stepState: { fontFamily: fonts.regular, fontSize: 12 },
})
