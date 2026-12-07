/**
 * SendPanel — send USDC. Validates address and amount before any signing.
 */
import { useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ExternalLink, Send } from 'lucide-react-native'
import { isAddress, type Hex } from 'viem'
import type { TxState } from '@/hooks/useCircleWallet'
import { ARC_MAINNET } from '@/lib/circle-config'
import { Button, Card, FadeIn, Label, StatusBanner, sanitizeAmount } from '@/components/ui'
import { colors, fonts, glass } from '@/lib/theme'

interface Props {
  ownAddress: Hex
  balance: string
  txState: TxState
  txHash: string | null
  txError: string | null
  onSend: (to: Hex, amount: string) => void
}

const AMOUNT_RE = /^\d{1,12}(\.\d{1,6})?$/

function explorerTx(hash: string): string | null {
  return /^0x[0-9a-fA-F]{64}$/.test(hash) ? `${ARC_MAINNET.explorer}/tx/${hash}` : null
}

export function SendPanel({ ownAddress, balance, txState, txHash, txError, onSend }: Props) {
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [focus, setFocus] = useState<'to' | null>(null)

  const addressValid = /^0x[0-9a-fA-F]{40}$/.test(to) && isAddress(to, { strict: false })
  const isSelf = addressValid && to.toLowerCase() === ownAddress.toLowerCase()
  const amountValid = AMOUNT_RE.test(amount) && Number(amount) > 0
  const isBusy = txState === 'signing' || txState === 'confirming'
  const canSend = addressValid && !isSelf && amountValid && !isBusy

  const url = txHash ? explorerTx(txHash) : null

  const buttonLabel =
    txState === 'signing' ? 'Confirm in passkey…'
      : txState === 'confirming' ? 'Confirming on-chain…'
        : `Send ${amount ? `${amount} USDC` : 'USDC'}`

  return (
    <View style={{ gap: 12 }}>
      <Card>
        <View style={{ padding: 20 }}>
          <View style={[glass.inner, { padding: 16, marginBottom: 16 }]}>
            <View style={styles.amountRow}>
              <TextInput
                value={amount}
                onChangeText={(t) => {
                  const v = sanitizeAmount(t)
                  if (v !== null) setAmount(v)
                }}
                inputMode="decimal"
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel="Amount to send in USDC"
                style={styles.amountInput}
              />
              <Text style={styles.unit}>USDC</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.meta}>Amount to send</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const raw = balance.replace(/[^0-9.]/g, '')
                  if (raw) setAmount(raw)
                }}
              >
                <Text style={styles.max}>Balance: {balance} · Max</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Label>To</Label>
            <TextInput
              value={to}
              onChangeText={(t) => setTo(t.trim())}
              placeholder="0x…"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              onFocus={() => setFocus('to')}
              onBlur={() => setFocus(null)}
              accessibilityLabel="Recipient address"
              style={[
                styles.addr,
                focus === 'to' && styles.focus,
                to && (!addressValid || isSelf) ? { borderColor: colors.danger } : null,
              ]}
            />
            {to !== '' && !addressValid && <Text style={styles.fieldError}>Must be a valid 0x address</Text>}
            {isSelf && <Text style={styles.fieldError}>That is your own address</Text>}
          </View>

          <Button
            label={buttonLabel}
            loading={isBusy}
            disabled={!canSend}
            icon={<Send size={15} color={colors.white} />}
            onPress={() => canSend && onSend(to as Hex, amount)}
          />
          {isBusy && <Text style={styles.gas}>Gas is paid from your USDC balance</Text>}
        </View>
      </Card>

      {txState === 'success' && txHash && (
        <StatusBanner kind="success" title="Sent successfully">
          {url && (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)} style={styles.link}>
              <Text style={styles.linkText}>View on ArcScan</Text>
              <ExternalLink size={11} color={colors.muted} />
            </Pressable>
          )}
        </StatusBanner>
      )}
      {txState === 'error' && txError && <StatusBanner kind="error" title={txError.slice(0, 200)} />}
    </View>
  )
}

const styles = StyleSheet.create({
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  amountInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.display,
    fontSize: 36,
    letterSpacing: -1.4,
    color: colors.ink,
    outlineStyle: 'none',
  } as object,
  unit: { fontFamily: fonts.semibold, fontSize: 18, color: colors.subtle },
  metaRow: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  max: { fontFamily: fonts.semibold, fontSize: 12, color: colors.accent },
  addr: {
    ...glass.inner,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.ink,
    outlineStyle: 'none',
  } as object,
  focus: { borderColor: colors.focus, boxShadow: '0 0 0 3px rgba(133,177,237,0.18)' },
  fieldError: { marginTop: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.danger },
  gas: { marginTop: 8, textAlign: 'center', fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  link: { marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textDecorationLine: 'underline' },
})
