/**
 * Shared UI primitives built on React Native, rendered on the web by
 * react-native-web. They replace the Tailwind + framer-motion pieces of the
 * original Vite app.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { AlertCircle, CheckCircle2 } from 'lucide-react-native'
import { bgGradient, colors, fonts, glass, spectral } from '@/lib/theme'

/** Fade + small slide on mount. `key` changes re-trigger it. */
export function FadeIn({
  children,
  style,
  offset = 8,
  duration = 200,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  offset?: number
  duration?: number
}) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start()
  }, [v, duration])
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  )
}

/** Full-screen warm gradient with the three soft colour blobs. */
export function Backdrop({ children }: { children: ReactNode }) {
  return (
    <View style={styles.backdrop}>
      <LinearGradient colors={bgGradient} locations={[0, 0.52, 1]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.blob, { top: '4%', left: '-6%', width: 380, height: 380, backgroundColor: 'rgba(133,177,237,0.22)' }]} />
        <View style={[styles.blob, { bottom: '8%', right: '-4%', width: 340, height: 340, backgroundColor: 'rgba(255,205,131,0.20)' }]} />
        <View style={[styles.blob, { top: '45%', left: '55%', width: 220, height: 220, backgroundColor: 'rgba(175,143,244,0.14)' }]} />
      </View>
      {children}
    </View>
  )
}

export function SpectralStrip({ height = 4 }: { height?: number }) {
  return <LinearGradient colors={spectral} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height }} />
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[glass.card, style]}>{children}</View>
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({
  label,
  onPress,
  disabled,
  loading,
  icon,
  variant = 'primary',
  style,
  textStyle,
  accessibilityLabel,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  variant?: ButtonVariant
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  accessibilityLabel?: string
}) {
  const v = VARIANTS[variant]
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        v.container,
        hovered && !inactive && { transform: [{ scale: 1.01 }] },
        pressed && !inactive && { transform: [{ scale: 0.98 }] },
        disabled && !loading && { opacity: 0.4 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.text.color as string} /> : icon}
      <Text style={[styles.buttonText, v.text, textStyle]}>{label}</Text>
    </Pressable>
  )
}

const VARIANTS: Record<ButtonVariant, { container: ViewStyle; text: TextStyle }> = {
  primary: { container: { backgroundColor: colors.ink }, text: { color: colors.white } },
  secondary: {
    container: { backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: 'rgba(138,132,156,0.18)' },
    text: { color: colors.body },
  },
  danger: { container: { backgroundColor: colors.dangerStrong }, text: { color: colors.white } },
  ghost: { container: { backgroundColor: 'transparent', paddingVertical: 8 }, text: { color: colors.subtle, fontFamily: fonts.medium, fontSize: 12 } },
}

/** Status banner used for success and error results under each panel. */
export function StatusBanner({
  kind,
  title,
  children,
}: {
  kind: 'success' | 'error'
  title: string
  children?: ReactNode
}) {
  const ok = kind === 'success'
  const tint = ok ? colors.success : colors.danger
  const Icon = ok ? CheckCircle2 : AlertCircle
  return (
    <FadeIn
      style={[
        styles.banner,
        { backgroundColor: ok ? 'rgba(26,128,71,0.07)' : 'rgba(186,43,76,0.07)', borderColor: ok ? 'rgba(26,128,71,0.18)' : 'rgba(186,43,76,0.18)' },
      ]}
    >
      <Icon size={18} color={tint} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole={ok ? undefined : 'alert'} style={[styles.bannerTitle, { color: tint, fontFamily: ok ? fonts.semibold : fonts.regular }]}>
          {title}
        </Text>
        {children}
      </View>
    </FadeIn>
  )
}

/** Segmented choice row; replaces the native <select> of the web version. */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  invalid,
}: {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (v: T) => void
  invalid?: boolean
}) {
  return (
    <View style={[styles.chips, glass.inner, invalid && { borderColor: colors.danger }]} accessibilityRole="radiogroup">
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, { color: active ? colors.ink : colors.muted }]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Keep only a decimal with ≤12 integer and ≤6 fraction digits (USDC precision). */
export function sanitizeAmount(input: string): string | null {
  const v = input.replace(/[^0-9.]/g, '')
  return v === '' || /^\d{0,12}(\.\d{0,6})?$/.test(v) ? v : null
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, minHeight: '100%', overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 9999, filter: 'blur(70px)' } as ViewStyle,
  label: {
    marginBottom: 6,
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.subtle,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 14 },
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 16, padding: 16, borderWidth: 1 },
  bannerTitle: { fontSize: 14 },
  chips: { flexDirection: 'row', padding: 4, gap: 4 },
  chip: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 6 },
  chipActive: { backgroundColor: colors.white, boxShadow: '0 1px 4px rgba(18,45,69,0.10)' },
  chipText: { fontFamily: fonts.semibold, fontSize: 13 },
})
