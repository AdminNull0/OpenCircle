/**
 * InstallBanner — offers the Home Screen install, or iOS Share-sheet steps.
 * `tone="warn"` is the SessionPersistenceWarning variant.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { AlertTriangle, Download, PlusSquare, X } from 'lucide-react-native'
import { isIosSafari, usePwaInstall } from '@/lib/use-pwa-install'
import { blur, colors, fonts } from '@/lib/theme'

interface BaseProps {
  title: string
  body: string
  tone?: 'neutral' | 'warn'
  style?: StyleProp<ViewStyle>
}

function Banner({ title, body, tone = 'neutral', style }: BaseProps) {
  const { canPrompt, installed, install } = usePwaInstall()
  const [showIOSHelp, setShowIOSHelp] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  if (installed || dismissed) return null
  const ios = isIosSafari()
  if (!canPrompt && !ios) return null

  const warn = tone === 'warn'
  const fg = warn ? '#7a4a00' : colors.ink
  const sub = warn ? '#8a5a14' : colors.muted
  const Icon = warn ? AlertTriangle : PlusSquare

  return (
    <View
      accessibilityRole={warn ? 'alert' : undefined}
      style={[styles.wrap, warn ? styles.warn : styles.neutral, style]}
    >
      <Icon size={16} color={warn ? colors.warn : colors.ink} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.title, { color: fg }]}>{title}</Text>
        <Text style={[styles.body, { color: sub }]}>{body}</Text>
        {showIOSHelp && (
          <View style={{ marginTop: 8, gap: 4 }}>
            <Step color={sub}>1. Tap the Share button in Safari.</Step>
            <Step color={sub}>2. Scroll and tap <Text style={{ fontFamily: fonts.bold }}>Add to Home Screen</Text>.</Step>
            <Step color={sub}>3. Open OpenCircle from your Home Screen.</Step>
          </View>
        )}
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => (ios ? setShowIOSHelp((v) => !v) : void install())}
          style={[styles.cta, { backgroundColor: warn ? '#7a4a00' : colors.ink }]}
        >
          {!ios && <Download size={12} color={colors.white} />}
          <Text style={styles.ctaText}>{ios ? (showIOSHelp ? 'Got it' : 'How?') : 'Install'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => setDismissed(true)} style={{ padding: 4 }}>
          <X size={13} color={warn ? '#8a5a14' : colors.subtle} />
        </Pressable>
      </View>
    </View>
  )
}

function Step({ children, color }: { children: ReactNode; color: string }) {
  return <Text style={[styles.body, { color, marginTop: 0 }]}>{children}</Text>
}

export function InstallBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const ios = isIosSafari()
  return (
    <Banner
      style={style}
      title="Install OpenCircle"
      body={ios ? 'Add it to your Home Screen so Safari stops clearing your wallet.' : 'Install it so your remembered wallet survives browser cleanups.'}
    />
  )
}

export function PersistenceBanner({ days, style }: { days: number | null; style?: StyleProp<ViewStyle> }) {
  const lead = days !== null ? `It's been ${days} day${days === 1 ? '' : 's'}.` : "It's been a while."
  return (
    <Banner
      tone="warn"
      style={style}
      title="Your wallet could be cleared"
      body={`${lead} If you don't install, Safari may erase your remembered wallet.`}
    />
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 16, padding: 14, borderWidth: 1, ...blur(28) },
  neutral: { backgroundColor: 'rgba(255,255,255,0.72)', borderColor: 'rgba(255,255,255,0.72)', boxShadow: '0 8px 32px rgba(18,45,69,0.10)' },
  warn: { backgroundColor: 'rgba(255,243,224,0.78)', borderColor: 'rgba(255,205,131,0.42)', boxShadow: '0 8px 32px rgba(143,86,18,0.10)' },
  title: { fontFamily: fonts.bold, fontSize: 12 },
  body: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  ctaText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
})
