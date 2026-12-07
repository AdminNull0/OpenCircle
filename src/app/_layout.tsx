import '@/lib/polyfills'

import { useEffect } from 'react'
import { Slot } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans'
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk'
import { JetBrainsMono_400Regular, JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono'
import { ToastProvider } from '@/components/Toast'
import { NetworkProvider } from '@/context/NetworkContext'
import { wagmiConfig } from '@/lib/wagmi-config'

void SplashScreen.preventAutoHideAsync().catch(() => {})

const queryClient = new QueryClient()

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  })

  useEffect(() => {
    if (loaded || fontError) void SplashScreen.hideAsync().catch(() => {})
  }, [loaded, fontError])

  // Fonts fall back to the system stack if they fail; never block the wallet on them.
  if (!loaded && !fontError) return null

  return (
    <SafeAreaProvider>
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <NetworkProvider>
            <ToastProvider>
              <StatusBar style="dark" />
              <Slot />
            </ToastProvider>
          </NetworkProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </SafeAreaProvider>
  )
}
