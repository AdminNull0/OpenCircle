/**
 * OpenCircle — open-source USDC wallet on Arc Mainnet.
 * Send · Receive · Swap · Bridge · Agent
 */
import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Clipboard from 'expo-clipboard'
import { AlertTriangle, ArrowDownUp, ArrowLeftRight, Bot, LogOut, QrCode, Send, X, type LucideIcon } from 'lucide-react-native'
import type { Hex } from 'viem'
import { useNetwork } from '@/context/NetworkContext'
import { useCircleWallet, shortAddress } from '@/hooks/useCircleWallet'
import { useUsdcBalance } from '@/hooks/useUsdcBalance'
import { useAgent } from '@/hooks/useAgent'
import { useAppKitActions } from '@/hooks/useAppKitActions'
import type { ToolContext } from '@/lib/agent-tools'
import { LogoFull } from '@/components/Logo'
import { WalletSetup } from '@/components/WalletSetup'
import { BalanceCard } from '@/components/BalanceCard'
import { SendPanel } from '@/components/SendPanel'
import { ReceivePanel } from '@/components/ReceivePanel'
import { SwapPanel } from '@/components/SwapPanel'
import { BridgePanel } from '@/components/BridgePanel'
import { AgentPanel } from '@/components/AgentPanel'
import { InstallBanner } from '@/components/InstallBanner'
import { SessionPersistenceWarning } from '@/components/SessionPersistenceWarning'
import { SplashScreen } from '@/components/SplashScreen'
import { useToast } from '@/components/Toast'
import { Backdrop, Button, FadeIn } from '@/components/ui'
import { blur, colors, fonts, MAX_WIDTH } from '@/lib/theme'

type Tab = 'send' | 'receive' | 'swap' | 'bridge' | 'agent'

const TABS: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: 'send', label: 'Send', Icon: Send },
  { id: 'receive', label: 'Receive', Icon: QrCode },
  { id: 'swap', label: 'Swap', Icon: ArrowDownUp },
  { id: 'bridge', label: 'Bridge', Icon: ArrowLeftRight },
  { id: 'agent', label: 'Agent', Icon: Bot },
]

export default function WalletScreen() {
  const { config: netConfig } = useNetwork()
  const wallet = useCircleWallet(netConfig)
  const balance = useUsdcBalance(wallet.state === 'ready' ? wallet.address : null, netConfig)
  const toast = useToast()
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState<Tab>('send')
  const [confirmingLogout, setConfirmingLogout] = useState(false)

  // Sign-out is a two-step gate: this modal proves intent, and
  // `wallet.logout()` proves identity with a WebAuthn re-auth.
  const handleConfirmSignOut = async () => {
    setConfirmingLogout(false)
    const wiped = await wallet.logout()
    if (!wiped) toast.error("Couldn't verify your passkey. Sign out cancelled.")
  }

  // Agent tools execute here, in the browser, where the client key and passkey live.
  const appKit = useAppKitActions()
  const toolCtx: ToolContext | null =
    wallet.state === 'ready'
      ? {
          address: wallet.address,
          clientKey: netConfig.clientKey,
          chainPath: netConfig.chainPath,
          usdcContractAddress: netConfig.usdcContractAddress as Hex,
          sendUsdc: wallet.sendUsdc,
          swapUsdc: appKit.swapUsdc,
          bridgeUsdc: appKit.bridgeUsdc,
        }
      : null
  const agent = useAgent(toolCtx)

  if (wallet.state === 'restoring') return <SplashScreen />

  if (wallet.state !== 'ready') {
    return (
      <WalletSetup
        state={wallet.state}
        error={wallet.txError}
        remember={wallet.remember}
        onRemember={wallet.setRemember}
        onRegister={(u) => void wallet.register(u)}
        onLogin={() => void wallet.login()}
      />
    )
  }

  const copyAddress = () => {
    void Clipboard.setStringAsync(wallet.address)
    toast.success('Address copied')
  }

  return (
    <Backdrop>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: 20 + insets.top, paddingBottom: (tab === 'agent' ? 96 : 112) + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <View style={styles.header}>
            <LogoFull height={34} />
            <Pressable accessibilityRole="button" onPress={() => setConfirmingLogout(true)} style={styles.signOut}>
              <LogOut size={13} color={colors.muted} />
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </View>

          {tab !== 'agent' ? (
            <View style={{ marginBottom: 20 }}>
              <BalanceCard
                address={wallet.address}
                balance={balance.display}
                loading={balance.loading}
                onRefresh={() => void balance.refresh()}
              />
            </View>
          ) : (
            <View style={styles.ticker}>
              <View style={styles.tickerLeft}>
                <View style={styles.liveDot} />
                <Text style={styles.tickerBalance}>{balance.display} USDC</Text>
                <Text style={styles.tickerNet}>· Arc Mainnet</Text>
              </View>
              <View style={styles.tickerLeft}>
                <Pressable accessibilityRole="button" accessibilityLabel="Copy full address" onPress={copyAddress}>
                  <Text style={styles.tickerAddr}>{shortAddress(wallet.address)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={balance.loading} onPress={() => void balance.refresh()}>
                  <Text style={styles.sync}>{balance.loading ? 'Syncing…' : 'Sync'}</Text>
                </Pressable>
              </View>
            </View>
          )}

          <FadeIn key={tab} offset={10} duration={180} style={tab === 'agent' ? styles.agentArea : undefined}>
            {tab === 'send' && (
              <SendPanel
                ownAddress={wallet.address}
                balance={balance.display}
                txState={wallet.txState}
                txHash={wallet.txHash}
                txError={wallet.txError}
                onSend={(to, amount) => { void wallet.sendUsdc(to, amount).catch(() => {}) }}
              />
            )}
            {tab === 'receive' && <ReceivePanel address={wallet.address} />}
            {tab === 'swap' && <SwapPanel />}
            {tab === 'bridge' && <BridgePanel />}
            {tab === 'agent' && (
              <AgentPanel
                messages={agent.messages}
                busy={agent.busy}
                error={agent.error}
                pendingProposals={agent.pendingProposals}
                onSend={(t) => void agent.send(t)}
                onStop={agent.stop}
                onReset={agent.reset}
                onConfirmProposal={agent.confirmProposal}
                onCancelProposal={agent.cancelProposal}
              />
            )}
          </FadeIn>

          {tab !== 'agent' && (
            <>
              <InstallBanner style={{ marginTop: 20 }} />
              <SessionPersistenceWarning style={{ marginTop: 8 }} />
            </>
          )}
        </View>
      </ScrollView>

      <View style={[styles.nav, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
        <View style={styles.navInner}>
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id
            const tint = active ? colors.ink : colors.subtle
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
                onPress={() => setTab(id)}
                style={({ pressed }) => [styles.tabBtn, pressed && { transform: [{ scale: 0.95 }] }]}
              >
                <View style={[styles.tabIcon, active && { backgroundColor: 'rgba(18,45,69,0.10)' }]}>
                  <Icon size={18} color={tint} />
                </View>
                <Text style={[styles.tabLabel, { color: tint }]}>{label}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <Modal visible={confirmingLogout} transparent animationType="fade" onRequestClose={() => setConfirmingLogout(false)}>
        <Pressable style={styles.overlay} onPress={() => setConfirmingLogout(false)} accessibilityLabel="Close dialog">
          <Pressable style={styles.dialog} onPress={(e) => e.stopPropagation()} accessibilityViewIsModal>
            <View style={styles.dialogTop}>
              <View style={styles.warnIcon}><AlertTriangle size={18} color={colors.warn} /></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setConfirmingLogout(false)} style={{ padding: 4 }}>
                <X size={16} color={colors.subtle} />
              </Pressable>
            </View>
            <Text style={styles.dialogTitle} accessibilityRole="header">Sign out?</Text>
            <Text style={styles.dialogBody}>
              You'll need your passkey to sign back in. If the passkey is on this device, you can clear it; if it's stored elsewhere, you won't be able to recover this wallet.
            </Text>
            <View style={{ marginTop: 20, flexDirection: 'row', gap: 8 }}>
              <Button variant="secondary" label="Cancel" onPress={() => setConfirmingLogout(false)} style={{ flex: 1, paddingVertical: 11 }} />
              <Button variant="danger" label="Sign out" onPress={() => void handleConfirmSignOut()} style={{ flex: 1, paddingVertical: 11 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Backdrop>
  )
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16 },
  column: { width: '100%', maxWidth: MAX_WIDTH, flexGrow: 1 },
  header: { marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.60)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.66)',
    ...blur(12),
  },
  signOutText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  ticker: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
    ...blur(20),
  },
  tickerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981', boxShadow: '0 0 0 4px rgba(16,185,129,0.2)' },
  tickerBalance: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  tickerNet: { fontFamily: fonts.regular, fontSize: 11, color: colors.subtle },
  tickerAddr: { fontFamily: fonts.monoMedium, fontSize: 11, color: colors.subtle },
  sync: { fontFamily: fonts.semibold, fontSize: 11, color: colors.accent },
  agentArea: { flex: 1, minHeight: 480 },
  nav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.72)',
    boxShadow: '0 -4px 24px rgba(18,45,69,0.07)',
    ...blur(28),
  },
  navInner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', flexDirection: 'row', paddingHorizontal: 8 },
  tabBtn: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12 },
  tabIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 12 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, backgroundColor: 'rgba(18,45,69,0.42)', ...blur(6) },
  dialog: {
    width: '100%',
    maxWidth: 384,
    borderRadius: 24,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.78)',
    boxShadow: '0 20px 60px rgba(18,45,69,0.18)',
  },
  dialogTop: { marginBottom: 12, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  warnIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,205,131,0.22)' },
  dialogTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  dialogBody: { marginTop: 6, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.body },
})
