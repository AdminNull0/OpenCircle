/**
 * SplashScreen — held while the stored credential is read, so a returning user
 * never sees the sign-in card flash before the dashboard.
 */
import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Backdrop } from '@/components/ui'
import { LogoMark, Wordmark } from '@/components/Logo'
import { colors, fonts, spectral } from '@/lib/theme'

export function SplashScreen({ label = 'Restoring your wallet' }: { label?: string }) {
  const halo = useRef(new Animated.Value(0)).current
  const sweep = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, { toValue: 1, duration: 1050, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(halo, { toValue: 0, duration: 1050, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ]),
    )
    const b = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
    )
    a.start()
    b.start()
    return () => { a.stop(); b.stop() }
  }, [halo, sweep])

  return (
    <Backdrop>
      <View style={styles.center}>
        <View>
          <Animated.View
            style={[
              styles.halo,
              {
                opacity: halo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0.1] }),
                transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }],
              },
            ]}
          />
          <View style={styles.mark}>
            <LogoMark size={80} />
          </View>
        </View>
        <View style={{ marginTop: 32 }}>
          <Wordmark />
        </View>
        <Text style={styles.label} accessibilityRole="text" accessibilityLiveRegion="polite">{label}</Text>
        <View style={styles.track}>
          <Animated.View
            style={{
              width: '33%',
              height: '100%',
              transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-70, 190] }) }],
            }}
          >
            <LinearGradient colors={spectral} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 999 }} />
          </Animated.View>
        </View>
      </View>
    </Backdrop>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  halo: { position: 'absolute', inset: 0, borderRadius: 26, borderWidth: 2, borderColor: 'rgba(175,143,244,0.40)' },
  mark: { borderRadius: 22, overflow: 'hidden', boxShadow: '0 12px 40px rgba(18,45,69,0.18)' },
  label: { marginTop: 8, fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  track: { marginTop: 28, height: 4, width: 176, overflow: 'hidden', borderRadius: 999, backgroundColor: 'rgba(18,45,69,0.08)' },
})
