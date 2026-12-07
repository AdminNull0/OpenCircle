/**
 * Design tokens — the "Arc Light" palette from the original Vite app,
 * expressed as React Native styles so they render through react-native-web.
 */
import { Platform, type ViewStyle } from 'react-native'

export const colors = {
  ink: '#122d45',
  inkHover: '#1a3d5e',
  muted: '#6b6580',
  subtle: '#8a849c',
  body: '#4a5168',
  accent: '#1061a6',
  focus: '#85b1ed',
  success: '#1a8047',
  danger: '#ba2b4c',
  dangerStrong: '#c8331a',
  warn: '#a06400',
  white: '#ffffff',
  placeholder: '#a9b4c4',
} as const

export const bgGradient = ['#f9f9fc', '#fffcf7', '#fbf7f2'] as const
export const spectral = ['#5fbeff', '#af8ff4', '#f05c6b', '#ffcd83', '#7ef1b3'] as const

/** Font families loaded in `app/_layout.tsx`. One family per weight, as RN requires. */
export const fonts = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
} as const

/** CSS-only effects. react-native-web forwards these; native ignores them. */
function webStyle(style: Record<string, string>): ViewStyle {
  return (Platform.OS === 'web' ? style : {}) as ViewStyle
}

export const blur = (px: number) =>
  webStyle({ backdropFilter: `blur(${px}px) saturate(180%)`, WebkitBackdropFilter: `blur(${px}px) saturate(180%)` })

export const glass = {
  card: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    borderRadius: 24,
    overflow: 'hidden',
    boxShadow: '0 8px 40px rgba(18,45,69,0.10)',
    ...blur(28),
  } as ViewStyle,
  inner: {
    backgroundColor: 'rgba(255,255,255,0.46)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.56)',
    borderRadius: 16,
  } as ViewStyle,
}

export const MAX_WIDTH = 448
