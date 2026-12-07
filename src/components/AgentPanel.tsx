/**
 * AgentPanel — chat surface: suggestions, tool-trace badges, collapsible
 * reasoning, and the write-proposal cards (gate 1: intent).
 */
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Bot,
  Brain,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react-native'
import type { AgentMessage, PendingProposal } from '@/hooks/useAgent'
import { Button, FadeIn } from '@/components/ui'
import { blur, colors, fonts } from '@/lib/theme'

interface Props {
  messages: AgentMessage[]
  busy: boolean
  error: string | null
  pendingProposals: PendingProposal[]
  onSend: (text: string) => void
  onStop: () => void
  onReset: () => void
  onConfirmProposal: (id: string) => unknown
  onCancelProposal: (id: string) => void
}

const QUICK_PROMPTS = [
  { label: 'Check USDC balance', prompt: 'How much USDC do I have?' },
  { label: 'Wallet address', prompt: 'What is my wallet address and explorer link?' },
  { label: 'Send 5 USDC', prompt: 'I want to send 5 USDC to 0x' },
  { label: 'Swap USDT to USDC', prompt: 'I want to swap 10 USDT to USDC' },
  { label: 'Bridge USDC to Base', prompt: 'I want to bridge 10 USDC from Arc to Base' },
]

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const prettyChain = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '—')

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvKey}>{k}</Text>
      <Text selectable style={[styles.kvVal, mono && { fontFamily: fonts.mono, fontSize: 11 }]}>{v}</Text>
    </View>
  )
}

function ProposalCard({ proposal, onConfirm, onCancel }: { proposal: PendingProposal; onConfirm: () => unknown; onCancel: () => void }) {
  const [submitting, setSubmitting] = useState(false)
  const a = (proposal.args ?? {}) as Record<string, unknown>

  const confirm = () => {
    if (submitting) return
    setSubmitting(true)
    void Promise.resolve(onConfirm()).finally(() => setSubmitting(false))
  }

  return (
    <FadeIn style={styles.proposal}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={styles.shield}><ShieldCheck size={16} color="#965a08" /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.gate}>Gate 1 · Intent Authorization</Text>
          <Text style={styles.summary} accessibilityRole="header">{proposal.summary}</Text>

          <View style={styles.details}>
            {proposal.tool === 'send_usdc' && (
              <>
                <Row k="Recipient" v={str(a.to) || '—'} mono />
                <Row k="Amount" v={`${str(a.amount) || '0'} USDC`} />
                <Row k="Network" v="Arc Mainnet" />
              </>
            )}
            {proposal.tool === 'swap_tokens' && (
              <>
                <Row k="Paying" v={`${str(a.amountIn)} ${str(a.tokenIn)}`} />
                <Row k="Receiving" v="USDC" />
              </>
            )}
            {proposal.tool === 'bridge_usdc' && (
              <>
                <Row k="Route" v={`${prettyChain(str(a.fromChain))} → ${prettyChain(str(a.toChain))}`} />
                <Row k="Amount" v={`${str(a.amount)} USDC`} />
              </>
            )}
          </View>
          <Text style={styles.review}>Review carefully. Approving will trigger your passkey for a cryptographic signature.</Text>
        </View>
      </View>
      <View style={{ marginTop: 14, flexDirection: 'row', gap: 8 }}>
        <Button
          variant="secondary"
          label="Cancel"
          disabled={submitting}
          onPress={onCancel}
          style={{ flex: 1, paddingVertical: 9, borderColor: 'rgba(190,120,30,0.22)' }}
          textStyle={{ color: '#7a4805', fontSize: 12 }}
        />
        <Button
          label={submitting ? 'Signing…' : 'Confirm & Sign'}
          loading={submitting}
          onPress={confirm}
          style={{ flex: 1, paddingVertical: 9, backgroundColor: '#8c4e03' }}
          textStyle={{ fontSize: 12 }}
        />
      </View>
    </FadeIn>
  )
}

function Thinking({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <View style={{ marginTop: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.thinkBtn}>
        <Brain size={12} color="#9333ea" />
        <Text style={styles.thinkLabel}>{open ? 'Hide reasoning' : 'View reasoning'}</Text>
        <Text style={styles.thinkCount}>({text.length} chars)</Text>
      </Pressable>
      {open && (
        <FadeIn style={styles.thinkBody}>
          <Text selectable style={styles.thinkText}>{text}</Text>
        </FadeIn>
      )}
    </View>
  )
}

export function AgentPanel({ messages, busy, error, pendingProposals, onSend, onStop, onReset, onConfirmProposal, onCancelProposal }: Props) {
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50)
    return () => clearTimeout(t)
  }, [messages.length, busy, pendingProposals.length])

  const submit = (override?: string) => {
    const text = (override ?? draft).trim()
    if (!text || busy) return
    setDraft('')
    onSend(text)
  }

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.botBadge}><Bot size={12} color={colors.white} /></View>
          <Text style={styles.title}>Arc Assistant</Text>
          <Text style={styles.model}>Null AI Gateway</Text>
        </View>
        {messages.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Reset conversation" onPress={onReset} style={styles.reset}>
            <RotateCcw size={11} color="#64748b" />
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        )}
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
        {messages.length === 0 && (
          <FadeIn style={styles.welcome}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.sparkle}><Sparkles size={15} color={colors.accent} /></View>
              <Text style={styles.welcomeTitle}>Welcome to OpenCircle AI</Text>
            </View>
            <Text style={styles.welcomeBody}>
              Ask about your balance, inspect on-chain details, or draft transfers, swaps, and cross-chain bridges. Every transaction needs your explicit approval and your passkey.
            </Text>
            <View style={styles.divider} />
            <Text style={styles.suggested}>Suggested actions</Text>
            <View style={{ marginTop: 8, gap: 6 }}>
              {QUICK_PROMPTS.map(({ label, prompt }) => (
                <Pressable key={label} accessibilityRole="button" onPress={() => submit(prompt)} style={styles.quick}>
                  <Text style={styles.quickText}>{label}</Text>
                  <ArrowRight size={12} color="#94a3b8" />
                </Pressable>
              ))}
            </View>
          </FadeIn>
        )}

        {messages.map((m) => {
          const user = m.role === 'user'
          return (
            <FadeIn key={m.id} offset={6} duration={180} style={{ alignItems: user ? 'flex-end' : 'flex-start' }}>
              <View style={[styles.bubble, user ? styles.userBubble : m.failed ? styles.failedBubble : styles.botBubble]}>
                {!user && !m.failed && (
                  <View style={styles.agentTag}>
                    <View style={styles.agentDot}><Bot size={10} color={colors.ink} /></View>
                    <Text style={styles.agentLabel}>Agent</Text>
                  </View>
                )}
                <Text selectable style={[styles.msgText, { color: user ? colors.white : m.failed ? '#991b1b' : colors.ink }, user && { fontFamily: fonts.medium }]}>
                  {m.text}
                </Text>
                {m.tools && m.tools.length > 0 && (
                  <View style={{ marginTop: 10, gap: 4 }}>
                    {m.tools.map((t, i) => (
                      <View key={`${m.id}-t${i}`} style={styles.trace}>
                        <View style={[styles.traceDot, { backgroundColor: t.ok ? '#10b981' : '#f43f5e' }]} />
                        <Text style={styles.traceName}>{t.name}</Text>
                        <Text style={{ color: '#cbd5e1' }}>·</Text>
                        <Text style={styles.traceSummary} numberOfLines={1}>{t.summary}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {m.thinking ? <Thinking text={m.thinking} /> : null}
              </View>
            </FadeIn>
          )
        })}

        {pendingProposals.map((p) => (
          <ProposalCard key={p.id} proposal={p} onConfirm={() => onConfirmProposal(p.id)} onCancel={() => onCancelProposal(p.id)} />
        ))}

        {busy && (
          <View style={styles.busy}>
            <ActivityIndicator size={13} color={colors.ink} />
            <Text style={styles.busyText}>Assistant is evaluating on-chain state…</Text>
          </View>
        )}

        {error && !busy && (
          <FadeIn style={styles.error}>
            <AlertCircle size={14} color="#e11d48" style={{ marginTop: 1 }} />
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
          </FadeIn>
        )}
      </ScrollView>

      <View style={{ marginTop: 8 }}>
        {messages.length > 0 && !busy && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 8 }}>
            {QUICK_PROMPTS.slice(0, 3).map(({ label, prompt }) => (
              <Pressable key={label} accessibilityRole="button" onPress={() => submit(prompt)} style={styles.chip}>
                <Text style={styles.chipText}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholder="Ask anything or request a transaction…"
            placeholderTextColor="#94a3b8"
            accessibilityLabel="Message the assistant"
            onKeyPress={(e) => {
              const ne = e.nativeEvent as { key: string; shiftKey?: boolean }
              if (ne.key === 'Enter' && !ne.shiftKey) {
                ;(e as unknown as { preventDefault?: () => void }).preventDefault?.()
                submit()
              }
            }}
            style={styles.input}
          />
          {busy ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Stop" onPress={onStop} style={[styles.send, { backgroundColor: '#334155' }]}>
              <Square size={13} color={colors.white} fill={colors.white} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              disabled={!draft.trim()}
              onPress={() => submit()}
              style={[styles.send, !draft.trim() && { opacity: 0.3 }]}
            >
              <ArrowUp size={16} strokeWidth={2.5} color={colors.white} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 420 },
  topBar: { marginBottom: 10, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  botBadge: { width: 20, height: 20, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  model: { borderRadius: 6, backgroundColor: '#f1f5f9', paddingHorizontal: 6, paddingVertical: 2, fontFamily: fonts.medium, fontSize: 10, color: '#475569', overflow: 'hidden' },
  reset: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  resetText: { fontFamily: fonts.medium, fontSize: 11, color: '#64748b' },
  welcome: { borderRadius: 24, padding: 20, backgroundColor: 'rgba(255,255,255,0.80)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', ...blur(20) },
  sparkle: { width: 28, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eff6ff' },
  welcomeTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  welcomeBody: { marginTop: 8, fontFamily: fonts.regular, fontSize: 12, lineHeight: 19, color: colors.muted },
  divider: { marginTop: 16, height: 1, backgroundColor: '#f1f5f9' },
  suggested: { marginTop: 12, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: '#94a3b8' },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.6)',
    backgroundColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  quickText: { fontFamily: fonts.medium, fontSize: 12, color: colors.ink },
  bubble: { maxWidth: '88%', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  userBubble: { backgroundColor: colors.ink, borderBottomRightRadius: 4 },
  botBubble: { backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderTopLeftRadius: 4, ...blur(20) },
  failedBubble: { backgroundColor: 'rgba(254,242,242,0.95)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)', borderTopLeftRadius: 4 },
  agentTag: { marginBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  agentDot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' },
  agentLabel: { fontFamily: fonts.bold, fontSize: 10, color: '#94a3b8' },
  msgText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  trace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.7)',
    backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  traceDot: { width: 6, height: 6, borderRadius: 3 },
  traceName: { fontFamily: fonts.monoMedium, fontSize: 11, color: colors.ink },
  traceSummary: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 11, color: '#475569' },
  thinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  thinkLabel: { fontFamily: fonts.medium, fontSize: 11, color: '#64748b' },
  thinkCount: { fontFamily: fonts.regular, fontSize: 10, color: '#94a3b8' },
  thinkBody: { marginTop: 6, borderRadius: 12, borderWidth: 1, borderColor: '#f3e8ff', backgroundColor: 'rgba(250,245,255,0.6)', padding: 12 },
  thinkText: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 17, color: '#334155' },
  proposal: {
    marginVertical: 8,
    borderRadius: 16,
    padding: 16,
    backgroundColor: 'rgba(255,248,240,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(224,160,60,0.35)',
    boxShadow: '0 8px 28px rgba(180,100,10,0.08)',
  },
  shield: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(190,110,20,0.12)' },
  gate: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: '#965a08' },
  summary: { marginTop: 2, fontFamily: fonts.bold, fontSize: 12, lineHeight: 17, color: '#4a2e05' },
  details: { marginTop: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.7)', padding: 10, gap: 2 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 2 },
  kvKey: { fontFamily: fonts.regular, fontSize: 11, color: '#8a6a3b' },
  kvVal: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold, fontSize: 12, color: '#2d1b03' },
  review: { marginTop: 8, fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: '#8a6a3b' },
  busy: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  busyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  error: { flexDirection: 'row', gap: 8, borderRadius: 16, borderWidth: 1, borderColor: '#fecdd3', backgroundColor: 'rgba(255,241,242,0.9)', padding: 12 },
  errorText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: '#9f1239' },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: 'rgba(226,232,240,0.8)', backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontFamily: fonts.medium, fontSize: 11, color: '#334155' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderRadius: 16,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.90)',
    boxShadow: '0 4px 20px rgba(18,45,69,0.08)',
    ...blur(28),
  },
  input: {
    flex: 1,
    minHeight: 38,
    maxHeight: 96,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
    outlineStyle: 'none',
  } as object,
  send: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
})
