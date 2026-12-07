/**
 * OpenCircle logo: an open-C arc (the "open" in OpenCircle, and the Arc chain)
 * around a central USDC coin dot. Same geometry as the original SVG.
 */
import { Text, View } from 'react-native'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { colors, fonts } from '@/lib/theme'

export function LogoMark({ size = 40, variant = 'dark' }: { size?: number; variant?: 'dark' | 'light' }) {
  const gradId = `oc-grad-${size}-${variant}`
  const cx = 50, cy = 50, r = 28
  const sx = cx + r * Math.cos(-Math.PI / 4)
  const sy = cy + r * Math.sin(-Math.PI / 4)
  const ex = cx + r * Math.cos(Math.PI / 4)
  const ey = cy + r * Math.sin(Math.PI / 4)
  const tick = variant === 'dark' ? 'rgba(255,255,255,0.25)' : 'rgba(18,45,69,0.20)'

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none" accessibilityLabel="OpenCircle">
      <Defs>
        <LinearGradient id={gradId} x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#85B1ED" />
          <Stop offset="50%" stopColor="#AF8FF4" />
          <Stop offset="100%" stopColor="#FFCD83" />
        </LinearGradient>
      </Defs>
      {variant === 'dark' && <Rect x="0" y="0" width="100" height="100" rx="22" fill={colors.ink} />}
      <Path
        d={`M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 1 0 ${ex.toFixed(2)} ${ey.toFixed(2)}`}
        stroke={`url(#${gradId})`}
        strokeWidth={9}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={cx} cy={cy} r={6.5} fill={`url(#${gradId})`} />
      {size >= 24 && (
        <>
          <Line x1={sx} y1={sy} x2={sx - 5} y2={sy + 2} stroke={tick} strokeWidth={2} strokeLinecap="round" />
          <Line x1={ex} y1={ey} x2={ex - 5} y2={ey - 2} stroke={tick} strokeWidth={2} strokeLinecap="round" />
        </>
      )}
    </Svg>
  )
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <Text style={{ fontFamily: fonts.display, fontSize: size, color: colors.ink, letterSpacing: -size * 0.035 }}>
      Open<Text style={{ fontFamily: fonts.displayMedium }}>Circle</Text>
    </Text>
  )
}

export function LogoFull({ height = 40 }: { height?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: height * 0.3 }}>
      <LogoMark size={height} />
      <View>
        <Text style={{ fontFamily: fonts.display, fontSize: height * 0.52, color: colors.ink, letterSpacing: -0.5, lineHeight: height * 0.6 }}>
          Open<Text style={{ fontFamily: fonts.displayMedium }}>Circle</Text>
        </Text>
        {height >= 32 && (
          <Text style={{ fontFamily: fonts.regular, fontSize: height * 0.24, color: colors.subtle, letterSpacing: 1.2, textTransform: 'uppercase' }}>
            USDC Wallet
          </Text>
        )}
      </View>
    </View>
  )
}
