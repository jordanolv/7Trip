import { colors, radii, spacing } from '@7trip/ui-tokens';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAnnounce } from '@/lib/a11y';
import { ApiError, errorMessage } from '@/lib/api';

import { AppText } from './ui/app-text';
import { Button } from './ui/button';
import { Icon, type IconName } from './ui/icon';

/**
 * Loading, error, offline and empty states shared by every screen that loads data, so they look
 * and read the same everywhere (mockup G-Chargement).
 *
 * `layout`: `card` sits in a list, under the screen's title and filters; `center` fills a screen
 * or a sheet of its own.
 */
type Layout = 'card' | 'center';

/** Offline with nothing saved on the device yet: the query waits for the network, it has not failed. */
export function isWaitingForNetwork(query: Pick<UseQueryResult, 'isPending' | 'fetchStatus'>): boolean {
  return query.isPending && query.fetchStatus === 'paused';
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/**
 * Something is loading. `skeleton="cards"` draws the shape of the list to come (trip cards fading
 * out, as in the mockup); otherwise a spinner. The label is shown and read by screen readers.
 */
export function LoadingState({ label, layout = 'card', skeleton }: { label: string; layout?: Layout; skeleton?: 'cards' }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      style={layout === 'center' ? styles.center : styles.loading}
    >
      {skeleton === 'cards' ? (
        <View style={styles.skeletons}>
          {[1, 0.8, 0.6, 0.4].map((opacity) => (
            <View key={opacity} style={[styles.skeletonCard, { opacity }]}>
              <View style={styles.skeletonImage} />
              <View style={styles.skeletonBody}>
                <View style={[styles.skeletonLine, { width: '70%' }]} />
                <View style={[styles.skeletonLine, styles.skeletonSoft, { width: '50%', height: 12 }]} />
                <View style={styles.skeletonChip} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
      <AppText variant="caption" tone="secondary" style={styles.centerText}>
        {label}
      </AppText>
    </View>
  );
}

/** Loading failed: what failed, why, and a way to try again. Read aloud when it appears. */
export function ErrorState({
  title,
  message,
  onRetry,
  retrying,
  action,
  layout = 'card',
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  /** The new attempt is under way (`query.isFetching`): the button shows it is working. */
  retrying?: boolean;
  /** Replaces the retry button, when trying again cannot help (not found). */
  action?: ReactNode;
  layout?: Layout;
}) {
  useAnnounce(`${title}. ${message}`);
  return (
    <View accessibilityRole="alert" style={layout === 'center' ? styles.center : styles.card}>
      <View style={[styles.icon, styles.iconDanger]}>
        <Icon name="alert" color={colors.danger} size={24} />
      </View>
      <AppText variant="heading" style={layout === 'center' && styles.centerText}>
        {title}
      </AppText>
      <AppText tone="secondary" style={layout === 'center' && styles.centerText}>
        {message}
      </AppText>
      {action ?? (onRetry ? <Button title="Réessayer" variant="secondary" loading={retrying} onPress={onRetry} style={styles.button} /> : null)}
    </View>
  );
}

/**
 * Offline, and this was never loaded on the device: nothing to show yet. Not an error: the query
 * starts again by itself as soon as the network is back.
 */
export function OfflineState({ layout = 'card' }: { layout?: Layout }) {
  const title = 'Pas encore disponible hors ligne';
  const message = 'Ce contenu n’a pas encore été chargé sur cet appareil. Il s’affichera dès le retour du réseau.';
  useAnnounce(`${title}. ${message}`);
  return (
    <View accessible accessibilityLabel={`${title}. ${message}`} style={layout === 'center' ? styles.center : styles.card}>
      <View style={[styles.icon, styles.iconWarning]}>
        <Icon name="offline" color={colors.warningInk} size={24} />
      </View>
      <AppText variant="heading" style={layout === 'center' && styles.centerText}>
        {title}
      </AppText>
      <AppText tone="secondary" style={layout === 'center' && styles.centerText}>
        {message}
      </AppText>
    </View>
  );
}

/** Nothing here yet: what goes here, and the action that adds the first one. */
export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Icon name={icon} color={colors.accentInk} size={26} />
      </View>
      <AppText variant="heading">{title}</AppText>
      {text ? <AppText tone="secondary">{text}</AppText> : null}
      {children}
    </View>
  );
}

export interface QueryStateTexts {
  /** "Chargement de tes voyages…" */
  loading: string;
  /** "Impossible de charger le voyage" */
  error: string;
  /** Shown instead of the error on a 404, without a retry: it will not come back. */
  notFound?: { title: string; message: string; action?: ReactNode };
}

/**
 * The data of one query, or the state it is in: loading, offline without a saved copy, failed
 * (with retry) or not found. Data already shown stays shown when a refetch fails, except on a 404
 * when `texts.notFound` is given: deleted (or made private) since it was loaded, it is gone.
 * `keepData` keeps it even then (a form being filled in: saving says what happened).
 */
export function QueryState<T>({
  query,
  texts,
  layout = 'center',
  skeleton,
  keepData,
  children,
}: {
  query: UseQueryResult<T>;
  texts: QueryStateTexts;
  layout?: Layout;
  skeleton?: 'cards';
  keepData?: boolean;
  children: (data: T) => ReactNode;
}) {
  if (texts.notFound && isNotFound(query.error) && !(keepData && query.data !== undefined)) {
    return <ErrorState title={texts.notFound.title} message={texts.notFound.message} action={texts.notFound.action ?? null} layout={layout} />;
  }
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (isWaitingForNetwork(query)) return <OfflineState layout={layout} />;
  if (query.isPending) return <LoadingState label={texts.loading} layout={layout} skeleton={skeleton} />;
  return (
    <ErrorState
      title={texts.error}
      message={errorMessage(query.error)}
      onRetry={() => void query.refetch()}
      retrying={query.isFetching}
      layout={layout}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  centerText: { textAlign: 'center' },
  loading: { marginTop: spacing.xl, alignItems: 'center', gap: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: 22, padding: spacing.xl, gap: spacing.sm },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  iconDanger: { backgroundColor: colors.dangerTint },
  iconWarning: { backgroundColor: colors.warningTint },
  button: { alignSelf: 'stretch', marginTop: spacing.xs },
  skeletons: { alignSelf: 'stretch', gap: spacing.lg },
  skeletonCard: { flexDirection: 'row', height: 116, backgroundColor: colors.surface, borderRadius: radii.card, overflow: 'hidden' },
  skeletonImage: { width: 120, backgroundColor: colors.chip },
  skeletonBody: { flex: 1, paddingVertical: spacing.lg, paddingHorizontal: 14, gap: 10 },
  skeletonLine: { height: 16, borderRadius: 8, backgroundColor: colors.chip },
  skeletonSoft: { backgroundColor: colors.chipSoft },
  skeletonChip: { width: 80, height: 24, borderRadius: 12, backgroundColor: colors.chipSoft, marginTop: 'auto' },
});
