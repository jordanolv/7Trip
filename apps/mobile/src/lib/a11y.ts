import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Reads a message aloud with VoiceOver / TalkBack when it appears or changes. A live region only
 * exists on Android, and an `alert` role is never read by itself on iOS: an error that shows up
 * (form, loading) would otherwise go unnoticed by someone who cannot see it.
 */
export function useAnnounce(message: string | null | undefined | false) {
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}

/**
 * Extra touch area around a control drawn smaller than the 44 pt minimum (chips, round icons), so
 * its target reaches it without changing the mockup's look.
 */
export function hitSlopFor(size: number, min = 44) {
  const extra = Math.max(0, Math.ceil((min - size) / 2));
  return extra ? { top: extra, bottom: extra, left: extra, right: extra } : undefined;
}
