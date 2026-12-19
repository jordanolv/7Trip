import { colors, fontFamily } from '@7trip/ui-tokens';
import { StyleSheet, Text, type TextProps } from 'react-native';

type Variant = 'logo' | 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';
type Tone = 'default' | 'secondary' | 'accent' | 'danger' | 'inverse';

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
}

/**
 * How far each variant follows the system text size (Dynamic Type, Android font scale). Reading
 * text goes up to twice its size (WCAG 1.4.4); big titles stop earlier, past which they would
 * push the screen's content away without being any easier to read (docs/decisions.md).
 */
const MAX_FONT_SCALE: Record<Variant, number> = {
  logo: 1.3,
  display: 1.5,
  title: 1.6,
  heading: 2,
  body: 2,
  bodyStrong: 2,
  caption: 2,
  label: 2,
};

export function AppText({ variant = 'body', tone = 'default', style, ...props }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE[variant]}
      // Screen titles are headings: VoiceOver / TalkBack users jump from one to the next.
      accessibilityRole={variant === 'display' || variant === 'title' ? 'header' : undefined}
      {...props}
      style={[styles[variant], toneStyles[tone], style]}
    />
  );
}

const styles = StyleSheet.create({
  logo: { fontFamily: fontFamily.logo, fontSize: 30, letterSpacing: -0.9 },
  display: { fontFamily: fontFamily.extrabold, fontSize: 30, letterSpacing: -0.6 },
  title: { fontFamily: fontFamily.extrabold, fontSize: 24, letterSpacing: -0.5 },
  heading: { fontFamily: fontFamily.extrabold, fontSize: 18 },
  body: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fontFamily.bold, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: fontFamily.bold, fontSize: 13 },
});

const toneStyles = StyleSheet.create({
  default: { color: colors.ink },
  secondary: { color: colors.inkSecondary },
  accent: { color: colors.accent },
  danger: { color: colors.danger },
  inverse: { color: colors.surface },
});
