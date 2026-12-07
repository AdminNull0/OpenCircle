/**
 * Minimal toast system (replaces `sonner`, which is DOM-only).
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { FadeIn } from '@/components/ui'
import { blur, colors, fonts } from '@/lib/theme'

type ToastKind = 'success' | 'error' | 'info'
interface ToastItem { id: number; kind: ToastKind; text: string }
interface ToastApi { success: (t: string) => void; error: (t: string) => void; info: (t: string) => void }

const Ctx = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const push = useCallback((kind: ToastKind, text: string) => {
    const id = ++seq.current
    setItems((prev) => [...prev.slice(-2), { id, kind, text }])
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3500)
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (t) => push('success', t),
      error: (t) => push('error', t),
      info: (t) => push('info', t),
    }),
    [push],
  )

  return (
    <Ctx.Provider value={api}>
      {children}
      <View pointerEvents="none" style={styles.host} accessibilityLiveRegion="polite">
        {items.map((t) => (
          <FadeIn key={t.id} offset={-8} style={styles.toast}>
            <View style={[styles.dot, { backgroundColor: t.kind === 'error' ? colors.danger : t.kind === 'success' ? colors.success : colors.accent }]} />
            <Text style={styles.text}>{t.text}</Text>
          </FadeIn>
        ))}
      </View>
    </Ctx.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 16, left: 0, right: 0, alignItems: 'center', gap: 8, zIndex: 100 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 360,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(18,45,69,0.08)',
    boxShadow: '0 8px 28px rgba(18,45,69,0.14)',
    ...blur(16),
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink, flexShrink: 1 },
})
