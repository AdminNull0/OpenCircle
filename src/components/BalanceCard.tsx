/**
 * BalanceCard — hero USDC balance with copyable address.
 */
import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import Svg, { Circle, Path } from 'react-native-svg'
import { Check, Copy, RefreshCw } from 'lucide-react-native'
import type { Hex } from 'viem'
import { shortAddress } from '@/hooks/useCircleWallet'
import { Card, FadeIn, SpectralStrip } from '@/components/ui'
import { colors, fonts, glass } from '@/lib/theme'

interface Props {
  address: Hex
  balance: string
  loading: boolean
  onRefresh: () => void
}

export function BalanceCard({ address, balance, loading, onRefresh }: Props) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    void Clipboard.setStringAsync(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card>
      <SpectralStrip />
      <View style={{ paddingHorizontal: 24, paddingBottom: 24, paddingTop: 20 }}>
        <View style={styles.row}>
          <View style={[styles.row, { gap: 6 }]}>
            <View style={styles.badge}>
              <Svg width={10} height={10} viewBox="0 0 12 12" fill="none">
                <Circle cx={6} cy={6} r={5} stroke={colors.success} strokeWidth={1.6} />
                <Path d="M4 6h4M6 4v4" stroke={colors.success} strokeWidth={1.6} strokeLinecap="round" />
              </Svg>
            </View>
            <Text style={styles.label}>USDC Balance</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh balance" onPress={onRefresh} style={styles.refresh}>
            {loading ? <ActivityIndicator size={13} color={colors.muted} /> : <RefreshCw size={13} color={colors.muted} />}
          </Pressable>
        </View>

        <FadeIn key={balance} offset={4} duration={250} style={styles.amountRow}>
          {loading && balance === '—' ? (
            <View style={styles.skeleton} />
          ) : (
            <Text style={styles.amount} accessibilityLabel={`${balance} USDC`}>{balance}</Text>
          )}
          <Text style={styles.unit}>USDC</Text>
        </FadeIn>

        <Text style={styles.network}>Arc Mainnet</Text>

        <Pressable accessibilityRole="button" accessibilityLabel="Copy wallet address" onPress={copy} style={styles.pill}>
          <Text style={styles.mono}>{shortAddress(address)}</Text>
          {copied ? <Check size={12} color={colors.success} /> : <Copy size={12} color={colors.muted} />}
          <Text style={styles.pillText}>{copied ? 'Copied' : 'Copy'}</Text>
        </Pressable>
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(26,128,71,0.12)' },
  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.muted },
  refresh: { borderRadius: 12, padding: 8, backgroundColor: 'rgba(18,45,69,0.06)' },
  amountRow: { marginTop: 12, flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  amount: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.8, color: colors.ink, fontVariant: ['tabular-nums'] },
  skeleton: { height: 40, width: 112, borderRadius: 12, backgroundColor: 'rgba(18,45,69,0.08)' },
  unit: { fontFamily: fonts.medium, fontSize: 20, color: colors.subtle },
  network: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  pill: { ...glass.inner, marginTop: 16, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  mono: { fontFamily: fonts.mono, fontSize: 12, color: colors.muted },
  pillText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
})
