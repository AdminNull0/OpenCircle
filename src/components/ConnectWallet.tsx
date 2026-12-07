/**
 * ConnectWallet — browser-wallet (EIP-1193 injected) connection for Swap and Bridge.
 *
 * Circle App Kit signs through a wagmi connector. The passkey smart account is
 * not an EIP-1193 provider, so swaps and bridges run from an injected wallet
 * (MetaMask, Rabby, Coinbase Wallet extension…). The original app declared the
 * connector but never exposed a way to connect it; this component is that way.
 */
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { PlugZap, Unplug } from 'lucide-react-native'
import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { shortAddress } from '@/hooks/useCircleWallet'
import { Button } from '@/components/ui'
import { colors, fonts, glass } from '@/lib/theme'
import { safeErrorText } from '@/lib/wallet-errors'

function hasInjectedProvider(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' && Boolean((window as { ethereum?: unknown }).ethereum)
}

export function ConnectWallet({ purpose }: { purpose: string }) {
  const { address, isConnected, connector } = useAccount()
  const { connect, connectors, isPending, error } = useConnect()
  const { disconnect } = useDisconnect()

  if (isConnected && address) {
    return (
      <View style={[glass.inner, styles.row]}>
        <View style={styles.dot} />
        <Text style={styles.text} numberOfLines={1}>
          {connector?.name ?? 'Browser wallet'} · <Text style={styles.mono}>{shortAddress(address)}</Text>
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Disconnect browser wallet" onPress={() => disconnect()} style={styles.icon}>
          <Unplug size={14} color={colors.muted} />
        </Pressable>
      </View>
    )
  }

  const injected = connectors.find((c) => c.type === 'injected') ?? connectors[0]
  const available = hasInjectedProvider()

  return (
    <View style={[glass.inner, { padding: 14, gap: 10 }]}>
      <Text style={styles.body}>
        {purpose} signs with a browser wallet on the source chain. Your passkey wallet holds USDC on Arc; to {purpose.toLowerCase()} from it, send the funds to your browser wallet first.
      </Text>
      {available ? (
        <Button
          label={isPending ? 'Connecting…' : 'Connect browser wallet'}
          loading={isPending}
          disabled={!injected}
          icon={<PlugZap size={15} color={colors.white} />}
          onPress={() => injected && connect({ connector: injected })}
          style={{ paddingVertical: 12 }}
        />
      ) : (
        <Text style={[styles.body, { color: colors.warn }]}>No browser wallet detected. Install MetaMask, Rabby, or another EIP-1193 wallet extension.</Text>
      )}
      {error && <Text accessibilityRole="alert" style={[styles.body, { color: colors.danger }]}>{safeErrorText(error, 160)}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981' },
  text: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, color: colors.ink },
  mono: { fontFamily: fonts.mono, color: colors.muted },
  icon: { padding: 4 },
  body: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.muted },
})
