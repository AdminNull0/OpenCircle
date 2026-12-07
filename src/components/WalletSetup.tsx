/**
 * WalletSetup — passkey registration / sign-in screen.
 */
import { useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { AlertCircle, Check, Fingerprint, LogIn } from 'lucide-react-native'
import type { WalletState } from '@/hooks/useCircleWallet'
import { LogoMark, Wordmark } from '@/components/Logo'
import { InstallBanner } from '@/components/InstallBanner'
import { Backdrop, Button, Card, FadeIn, Label, SpectralStrip } from '@/components/ui'
import { colors, fonts, glass, MAX_WIDTH } from '@/lib/theme'
import { CLIENT_KEY } from '@/lib/circle-config'

interface Props {
  state: WalletState
  error: string | null
  remember: boolean
  onRemember: (on: boolean) => void
  onRegister: (username: string) => void
  onLogin: () => void
}

/** Opt-in device persistence. It only removes the prompt needed to open the wallet. */
function RememberToggle({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.toggleRow}
    >
      <View style={[styles.box, checked && { backgroundColor: colors.ink }]}>
        {checked && <Check size={11} strokeWidth={3} color={colors.white} />}
      </View>
      <View>
        <Text style={styles.toggleText}>Remember me on this device</Text>
        <Text style={[styles.toggleText, { color: colors.subtle }]}>Opens without a prompt. Sending always asks.</Text>
      </View>
    </Pressable>
  )
}

export function WalletSetup({ state, error, remember, onRemember, onRegister, onLogin }: Props) {
  const [username, setUsername] = useState('')
  const [tab, setTab] = useState<'register' | 'login'>('register')
  const [focused, setFocused] = useState(false)
  const busy = state === 'registering' || state === 'logging_in'

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={styles.scroll}>
        <FadeIn offset={24} duration={400} style={styles.column}>
          <View style={styles.hero}>
            <View style={styles.markShadow}>
              <LogoMark size={80} />
            </View>
            <View style={{ marginTop: 20 }}>
              <Wordmark />
            </View>
            <Text style={styles.tagline}>Your self-custodial USDC wallet</Text>
          </View>

          <Card>
            <SpectralStrip />
            <View style={{ padding: 24, paddingTop: 20 }}>
              <View style={styles.segment} accessibilityRole="tablist">
                {(['register', 'login'] as const).map((t) => {
                  const active = tab === t
                  return (
                    <Pressable
                      key={t}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => setTab(t)}
                      style={[styles.segmentBtn, active && styles.segmentActive]}
                    >
                      <Text style={[styles.segmentText, { color: active ? colors.ink : colors.muted }]}>
                        {t === 'register' ? 'New wallet' : 'Sign in'}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>

              {!CLIENT_KEY && (
                <Text style={styles.config} accessibilityRole="alert">
                  This build has no Circle client key (EXPO_PUBLIC_CIRCLE_CLIENT_KEY). Passkey wallets will not work until it is set.
                </Text>
              )}

              {tab === 'register' ? (
                <FadeIn key="register" style={{ gap: 16 }}>
                  <View>
                    <Label>Wallet name</Label>
                    <TextInput
                      value={username}
                      onChangeText={setUsername}
                      placeholder="alice"
                      placeholderTextColor={colors.placeholder}
                      maxLength={64}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="username"
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onSubmitEditing={() => username.trim() && !busy && onRegister(username.trim())}
                      accessibilityLabel="Wallet name"
                      style={[styles.input, focused && styles.inputFocus]}
                    />
                  </View>
                  <RememberToggle checked={remember} onChange={onRemember} />
                  <Button
                    label={state === 'registering' ? 'Creating wallet…' : 'Create with passkey'}
                    loading={state === 'registering'}
                    disabled={busy || !username.trim()}
                    icon={<Fingerprint size={16} color={colors.white} />}
                    onPress={() => onRegister(username.trim())}
                  />
                  <Text style={styles.hint}>Stored on your device · No seed phrase · No passwords</Text>
                </FadeIn>
              ) : (
                <FadeIn key="login" style={{ gap: 16 }}>
                  <RememberToggle checked={remember} onChange={onRemember} />
                  <Button
                    label={state === 'logging_in' ? 'Signing in…' : 'Sign in with passkey'}
                    loading={state === 'logging_in'}
                    disabled={busy}
                    icon={<LogIn size={16} color={colors.white} />}
                    onPress={onLogin}
                  />
                  <Text style={styles.hint}>Use the passkey registered on this device.</Text>
                </FadeIn>
              )}

              {error && (
                <FadeIn style={styles.error}>
                  <AlertCircle size={14} color={colors.danger} style={{ marginTop: 1 }} />
                  {/* friendlyWalletError already bounds and scrubs this string. */}
                  <Text accessibilityRole="alert" style={styles.errorText}>{error.slice(0, 240)}</Text>
                </FadeIn>
              )}
            </View>
          </Card>

          <InstallBanner style={{ marginTop: 16 }} />

          <Text style={styles.footer}>Open source · 100% Circle · Arc Mainnet</Text>
          <Text style={styles.credit} onPress={() => void Linking.openURL('https://studio.arc.io/')}>
            Built with Arc Studio · Ported to Expo
          </Text>
        </FadeIn>
      </ScrollView>
    </Backdrop>
  )
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16, paddingVertical: 40 },
  column: { width: '100%', maxWidth: 384 },
  hero: { alignItems: 'center', marginBottom: 40 },
  markShadow: { borderRadius: 22, overflow: 'hidden', boxShadow: '0 12px 40px rgba(18,45,69,0.18), 0 0 0 2px rgba(175,143,244,0.22)' },
  tagline: { marginTop: 6, fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  segment: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 24, backgroundColor: 'rgba(18,45,69,0.06)' },
  segmentBtn: { flex: 1, alignItems: 'center', borderRadius: 12, paddingVertical: 10 },
  segmentActive: { backgroundColor: colors.white, boxShadow: '0 1px 4px rgba(18,45,69,0.10)' },
  segmentText: { fontFamily: fonts.semibold, fontSize: 14 },
  input: {
    ...glass.inner,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.ink,
    outlineStyle: 'none',
  } as object,
  inputFocus: { borderColor: colors.focus, boxShadow: '0 0 0 3px rgba(133,177,237,0.18)' },
  toggleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  box: {
    marginTop: 2,
    width: 16,
    height: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.46)',
    borderWidth: 1,
    borderColor: 'rgba(18,45,69,0.18)',
  },
  toggleText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.muted },
  hint: { textAlign: 'center', fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  config: { marginBottom: 16, fontFamily: fonts.medium, fontSize: 12, color: colors.warn },
  error: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 8,
    borderRadius: 16,
    padding: 12,
    backgroundColor: 'rgba(186,43,76,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(186,43,76,0.16)',
  },
  errorText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.danger },
  footer: { marginTop: 24, textAlign: 'center', fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  credit: { marginTop: 6, textAlign: 'center', fontFamily: fonts.medium, fontSize: 11, color: colors.subtle, textDecorationLine: 'underline' },
})
