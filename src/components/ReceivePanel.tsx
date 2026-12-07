/**
 * ReceivePanel — address + scannable QR code.
 */
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import QRCode from 'react-native-qrcode-svg'
import { Check, Copy } from 'lucide-react-native'
import type { Hex } from 'viem'
import { Button, Card, Label } from '@/components/ui'
import { colors, fonts, glass } from '@/lib/theme'

export function ReceivePanel({ address }: { address: Hex }) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    void Clipboard.setStringAsync(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <Card>
      <View style={{ padding: 20, paddingBottom: 24 }}>
        <Label style={{ marginBottom: 16 }}>Your USDC address</Label>

        <View style={styles.qrWell}>
          <View style={styles.qrCard} accessibilityLabel="QR code of your USDC deposit address">
            <QRCode value={address} size={176} color={colors.ink} backgroundColor="#ffffff" ecl="M" quietZone={8} />
          </View>
        </View>

        <View style={[glass.inner, { padding: 16, marginBottom: 16 }]}>
          <Text selectable style={styles.address}>{address}</Text>
        </View>

        <Button
          label={copied ? 'Copied to clipboard' : 'Copy address'}
          icon={copied ? <Check size={16} color={colors.success} /> : <Copy size={16} color={colors.white} />}
          onPress={copy}
          style={copied ? { backgroundColor: 'rgba(26,128,71,0.12)' } : undefined}
          textStyle={copied ? { color: colors.success } : undefined}
        />

        <Text style={styles.note}>Send only USDC on Arc Mainnet to this address</Text>
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  qrWell: {
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    padding: 16,
    backgroundColor: 'rgba(18,45,69,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(18,45,69,0.08)',
  },
  qrCard: { borderRadius: 12, backgroundColor: '#fff', padding: 8, boxShadow: '0 2px 12px rgba(18,45,69,0.08)' },
  address: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 22, color: colors.ink },
  note: { marginTop: 12, textAlign: 'center', fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
})
