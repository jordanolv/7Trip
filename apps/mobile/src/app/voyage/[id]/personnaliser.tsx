import { localIsoDate, type TripColorKey, type TripDetail, type TripIconKey } from '@7trip/shared';
import { colors, radii, spacing } from '@7trip/ui-tokens';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScreen } from '@/components/form-screen';
import { ScreenHeader } from '@/components/screen-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Icon } from '@/components/ui/icon';
import { useAction } from '@/lib/use-action';
import { TripQueryState } from '@/trips/trip-query-state';
import { TripPreviewCard } from '@/trips/trip-preview-card';
import { TripStylePicker } from '@/trips/trip-style-picker';
import { TripCover } from '@/trips/trip-visuals';
import { useTrip, useUpdateTrip } from '@/trips/trips-api';
import { useTripId } from '@/trips/use-trip-id';

export default function PersonnaliserScreen() {
  const query = useTrip(useTripId());
  return <TripQueryState query={query} keepData>{(trip) => <Personnaliser trip={trip} />}</TripQueryState>;
}

function Personnaliser({ trip }: { trip: TripDetail }) {
  const { nouveau } = useLocalSearchParams<{ nouveau?: string }>();
  const justCreated = nouveau === '1';
  const insets = useSafeAreaInsets();
  const update = useUpdateTrip(trip.id);
  const [color, setColor] = useState<TripColorKey>(trip.color);
  const [icon, setIcon] = useState<TripIconKey>(trip.icon);

  const done = () => (justCreated ? router.replace(`/voyage/${trip.id}` as Href) : router.back());
  const save = useAction(async () => {
    await update.mutateAsync({ color, icon });
    done();
  });

  return (
    <>
      {justCreated ? (
        <View style={[styles.createdBar, { paddingTop: insets.top + spacing.sm }]}>
          <View style={styles.createdBadge}>
            <Icon name="check" color={colors.accentInk} size={14} strokeWidth={3} />
            <AppText variant="label" style={{ color: colors.accentInk }}>
              Voyage créé
            </AppText>
          </View>
          <Pressable accessibilityRole="button" onPress={done} style={styles.later}>
            <AppText variant="bodyStrong" tone="secondary">
              Plus tard
            </AppText>
          </Pressable>
        </View>
      ) : (
        <ScreenHeader mode="close" title="Couleur et icône" />
      )}
      <FormScreen footer={<Button title="Terminer" loading={save.loading} onPress={() => void save.run()} />}>
        <AppText variant="title">Donne-lui son style</AppText>

        <TripPreviewCard trip={trip} color={color} icon={icon} today={localIsoDate()} />

        <View style={styles.group}>
          <AppText variant="bodyStrong">Couverture</AppText>
          <View style={styles.covers}>
            <View style={[styles.coverOption, styles.coverSelected]}>
              <TripCover color={color} style={StyleSheet.absoluteFill} />
              <AppText variant="label">Motif 7Trip</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => Alert.alert('Bientôt', 'L’ajout de ta propre photo arrive avec les documents.')}
              style={[styles.coverOption, styles.coverDashed]}
            >
              <AppText variant="label">Ma photo</AppText>
            </Pressable>
            <View style={[styles.coverOption, styles.coverDisabled]}>
              <AppText variant="caption" tone="secondary" style={{ textAlign: 'center', fontSize: 11 }}>
                {/* Destination photos are not wired yet (needs a photo provider). */}
                {trip.destinations.length > 0
                  ? `Photos de ${trip.destinations[0]} bientôt`
                  : 'Suggestions dès que la destination est choisie'}
              </AppText>
            </View>
          </View>
        </View>

        <TripStylePicker color={color} icon={icon} onColorChange={setColor} onIconChange={setIcon} />

        {save.error ? (
          <FormError>
            {save.error}
          </FormError>
        ) : null}
      </FormScreen>
    </>
  );
}

const styles = StyleSheet.create({
  createdBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background,
  },
  createdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentTint,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  later: { minHeight: 44, justifyContent: 'center' },
  group: { gap: spacing.sm + 2 },
  covers: { flexDirection: 'row', gap: spacing.sm + 2 },
  coverOption: {
    flex: 1,
    height: 72,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  coverSelected: { borderWidth: 2, borderColor: colors.ink, justifyContent: 'flex-end' },
  coverDashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9C2B4', backgroundColor: colors.surface },
  coverDisabled: { backgroundColor: '#EFEAE1' },
});
