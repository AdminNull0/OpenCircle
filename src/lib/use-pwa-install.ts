/**
 * usePwaInstall — install affordance for the Home Screen app.
 *
 * Chromium fires `beforeinstallprompt`, which is stashed and replayed behind a
 * button. iOS Safari fires nothing, so it gets manual Share → Add to Home Screen
 * instructions. Installing is what exempts the stored wallet from Safari's
 * 7-day eviction cap.
 */
import { useCallback, useEffect, useState } from 'react'
import { Platform } from 'react-native'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone
  return window.matchMedia?.('(display-mode: standalone)').matches || iosStandalone === true
}

export function isIosSafari(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes('Macintosh') && typeof document !== 'undefined' && 'ontouchend' in document)
  const isOtherEngine = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return isIos && !isOtherEngine
}

export function usePwaInstall(): { canPrompt: boolean; installed: boolean; install: () => Promise<void> } {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!deferred) return
    try {
      await deferred.prompt()
      await deferred.userChoice
    } catch {
      // dismissed, or the prompt was already consumed
    }
    setDeferred(null)
  }, [deferred])

  return { canPrompt: deferred !== null, installed, install }
}
