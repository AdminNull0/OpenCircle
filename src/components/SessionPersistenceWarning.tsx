/**
 * SessionPersistenceWarning — shown when a returning visitor has not installed
 * the app and is close to Safari ITP's 7-day storage cap.
 */
import type { StyleProp, ViewStyle } from 'react-native'
import { PersistenceBanner } from '@/components/InstallBanner'
import { useSessionPersistence } from '@/hooks/useSessionPersistence'

export function SessionPersistenceWarning({ style }: { style?: StyleProp<ViewStyle> }) {
  const { shouldWarn, installed, daysSinceLastVisit } = useSessionPersistence()
  if (!shouldWarn || installed) return null
  return <PersistenceBanner days={daysSinceLastVisit} style={style} />
}
