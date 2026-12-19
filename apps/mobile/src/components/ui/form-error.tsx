import type { ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { useAnnounce } from '@/lib/a11y';

import { AppText } from './app-text';

/**
 * An error under a field or a form, in red. Read aloud by VoiceOver / TalkBack as soon as it
 * appears or changes: the colour alone tells nothing to someone who cannot see it.
 */
export function FormError({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  useAnnounce(typeof children === 'string' ? children : null);
  return (
    <AppText variant="caption" tone="danger" accessibilityRole="alert" style={style}>
      {children}
    </AppText>
  );
}
