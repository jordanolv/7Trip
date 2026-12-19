import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS, formatDayMonth, localIsoDate, weekday, type DocumentCategory, type TripDocument } from '@7trip/shared';
import { colors, fontFamily, radii, spacing } from '@7trip/ui-tokens';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { EmptyState, ErrorState, isWaitingForNetwork, LoadingState, OfflineState } from '@/components/query-states';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { DocumentTile, VisibilityLabel, documentMeta } from '@/documents/document-visuals';
import { useDocuments, useToggleOffline } from '@/documents/documents-api';
import { useOfflineDocuments } from '@/documents/offline-documents';
import { hitSlopFor } from '@/lib/a11y';
import { errorMessage } from '@/lib/api';
import { haptics } from '@/lib/haptics';
import { useIsOnline } from '@/lib/online';
import { usePullRefresh } from '@/lib/use-pull-refresh';
import { useTripId } from '@/trips/use-trip-id';

type Filter = 'all' | DocumentCategory;

const today = () => localIsoDate();
/** The local day `days` from today. */
const inDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localIsoDate(date);
};

/** By date, a section per day; "Sans date" at the end (CDC §9). The API sends them in that order. */
function groups(docs: TripDocument[]): { label: string; docs: TripDocument[] }[] {
  const result: { label: string; docs: TripDocument[] }[] = [];
  for (const doc of docs) {
    const label = doc.date ? `${weekday(doc.date)} ${formatDayMonth(doc.date)}` : 'Sans date';
    const last = result.at(-1);
    if (last?.label === label) last.docs.push(doc);
    else result.push({ label, docs: [doc] });
  }
  return result;
}

export default function DocumentsScreen() {
  const tripId = useTripId();
  const documents = useDocuments(tripId);
  const [filter, setFilter] = useState<Filter>('all');
  const { refetch } = documents;
  const pull = usePullRefresh(refetch);
  // Others add documents meanwhile: fetched again on each visit.
  useFocusEffect(
    useCallback(() => {
      void refetch({ cancelRefetch: false });
    }, [refetch]),
  );
  const add = () => router.push(`/voyage/${tripId}/document/nouveau` as Href);
  const all = documents.data ?? [];
  const shown = all.filter((doc) => filter === 'all' || doc.category === filter);
  const saved = useOfflineDocuments(tripId).data ?? [];
  const toggleOffline = useToggleOffline(tripId);
  const online = useIsOnline();
  // docs/decisions.md: the tickets of the next 48 h are offered for offline use.
  const soon = all.filter((doc) => doc.kind === 'FILE' && doc.event && doc.date && doc.date >= today() && doc.date <= inDays(2) && !saved.includes(doc.id));
  const keepSoon = async () => {
    try {
      for (const doc of soon) await toggleOffline.mutateAsync({ doc, keep: true });
      haptics.success();
    } catch (error) {
      Alert.alert('Impossible d’enregistrer sur l’appareil', errorMessage(error));
    }
  };

  return (
    <>
      <ScreenHeader title="Documents" />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={colors.accent} />}
      >
        {isWaitingForNetwork(documents) ? (
          <OfflineState />
        ) : documents.isPending ? (
          <LoadingState label="Chargement des documents…" />
        ) : documents.isError && !documents.data ? (
          <ErrorState title="Impossible de charger les documents" message={errorMessage(documents.error)} onRetry={() => void refetch()} retrying={documents.isFetching} />
        ) : all.length === 0 ? (
          <EmptyState icon="folder" title="Aucun document pour l’instant" text="Billets, réservations, assurance… Garde-les ici, pour toi seul ou pour tout le groupe.">
            <Button title="Ajouter un document" onPress={add} icon={<Icon name="plus" color={colors.surface} size={20} />} />
          </EmptyState>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {(['all', ...DOCUMENT_CATEGORIES] as const).map((value) => {
                const active = filter === value;
                return (
                  <Pressable
                    hitSlop={hitSlopFor(36)}
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setFilter(value)}
                    style={[styles.filter, active && styles.filterActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>{value === 'all' ? 'Tous' : DOCUMENT_CATEGORY_LABELS[value]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {soon.length && online ? (
              <View style={styles.suggestion}>
                <Icon name="download" color={colors.accentInk} size={20} />
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">
                    {soon.length === 1 ? '1 billet pour les prochaines 48 h' : `${soon.length} billets pour les prochaines 48 h`}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    Garde-les sur l’appareil pour les ouvrir sans réseau.
                  </AppText>
                </View>
                <Pressable accessibilityRole="button" disabled={toggleOffline.isPending} onPress={() => void keepSoon()} hitSlop={hitSlopFor(40)} style={styles.keep}>
                  {toggleOffline.isPending ? <ActivityIndicator color={colors.accentInk} /> : <Text style={styles.keepText}>Garder</Text>}
                </Pressable>
              </View>
            ) : null}

            {shown.length === 0 ? <AppText tone="secondary">Aucun document dans cette catégorie.</AppText> : null}
            {groups(shown).map((group) => (
              <View key={group.label} style={styles.group}>
                <AppText variant="label" tone="secondary">
                  {group.label}
                </AppText>
                <View style={styles.card}>
                  {group.docs.map((doc, index) => (
                    <Pressable
                      key={doc.id}
                      accessibilityRole="button"
                      onPress={() => router.push(`/voyage/${tripId}/document/${doc.id}` as Href)}
                      style={({ pressed }) => [styles.row, index > 0 && styles.rowBorder, pressed && styles.pressed]}
                    >
                      <DocumentTile doc={doc} />
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" numberOfLines={2}>
                          {doc.title}
                        </AppText>
                        <View style={styles.meta}>
                          <VisibilityLabel visibility={doc.visibility} />
                          <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.flex}>
                            · {documentMeta(doc)}
                          </AppText>
                        </View>
                      </View>
                      {saved.includes(doc.id) ? (
                        <View accessibilityLabel="Disponible hors ligne" style={styles.saved}>
                          <Icon name="download" color={colors.accentInk} size={14} />
                        </View>
                      ) : null}
                      <Icon name="chevronRight" color={colors.inkSecondary} size={16} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      {all.length ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Ajouter un document" onPress={add} style={styles.fab}>
          <Icon name="plus" color={colors.surface} size={26} />
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
    gap: spacing.lg,
  },
  flex: { flex: 1, minWidth: 0 },
  filters: { gap: spacing.sm },
  filter: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radii.chip,
    backgroundColor: colors.chip,
    justifyContent: 'center',
  },
  filterActive: { backgroundColor: colors.ink },
  filterText: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.inkTertiary,
  },
  filterTextActive: { color: colors.surface },
  group: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 68,
    paddingVertical: 10,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.separator },
  pressed: { opacity: 0.6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  saved: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: colors.accentTint },
  keep: { minHeight: 40, paddingHorizontal: 14, borderRadius: radii.chip, backgroundColor: colors.surface, justifyContent: 'center' },
  keepText: { fontFamily: fontFamily.bold, fontSize: 13, color: colors.accentInk },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xxl,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
