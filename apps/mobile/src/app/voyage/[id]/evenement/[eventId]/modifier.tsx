import { ApiErrorCode, EVENT_CONFLICT_GROUPS, chooseVersion, mergeEdits, scheduleError, updateEventRequestSchema, type MergeResult, type TripEvent } from '@7trip/shared';
import { colors, spacing } from '@7trip/ui-tokens';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { QueryState } from '@/components/query-states';
import { FormScreen } from '@/components/form-screen';
import { ScreenHeader } from '@/components/screen-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/auth/auth-context';
import { EventConflict, type ConflictGroup, type EventFields } from '@/events/event-conflict';
import { EventForm, eventDraft, eventFormValues, eventRequest, type EventFormValues } from '@/events/event-form';
import { useDeleteEvent, useEvent, useUpdateEvent } from '@/events/events-api';
import { tripPeople } from '@/events/trip-people';
import { useOverlapWarning } from '@/events/use-overlap-warning';
import { ApiError, errorMessage } from '@/lib/api';
import { haptics } from '@/lib/haptics';
import { useAction } from '@/lib/use-action';
import { useTrip } from '@/trips/trips-api';
import { useTripId } from '@/trips/use-trip-id';

/** The merge with the versions chosen so far. */
function resolved(conflict: Conflict): EventFields {
  let merged = conflict.merged;
  for (const group of conflict.conflicts) if (conflict.choices[group] === 'mine') merged = chooseVersion(merged, conflict.mine, EVENT_CONFLICT_GROUPS[group]);
  return merged;
}

interface Conflict extends Omit<MergeResult<EventFields>, 'conflicts' | 'keptMine'> {
  latest: TripEvent;
  theirs: EventFields;
  mine: EventFields;
  conflicts: ConflictGroup[];
  keptMine: ConflictGroup[];
  choices: Partial<Record<ConflictGroup, 'mine' | 'theirs'>>;
}

export default function ModifierEvenementScreen() {
  const tripId = useTripId();
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const event = useEvent(tripId, eventId);

  if (!event.data) {
    return (
      <>
        <ScreenHeader mode="close" title="Modifier l’événement" />
        <QueryState
          query={event}
          texts={{
            loading: 'Chargement de l’événement…',
            error: 'Impossible de charger l’événement',
            notFound: { title: 'Événement introuvable', message: 'Il a peut-être été retiré du planning.' },
          }}
        >
          {() => null}
        </QueryState>
      </>
    );
  }
  return <ModifierEvenement tripId={tripId} event={event.data} />;
}

function ModifierEvenement({ tripId, event }: { tripId: string; event: TripEvent }) {
  const trip = useTrip(tripId);
  const update = useUpdateEvent(tripId, event.id);
  const remove = useDeleteEvent(tripId, event.id);
  // The form keeps what was loaded when it opened: that is the version the changes are made on.
  const [values, setValues] = useState<EventFormValues>(() => eventFormValues(event));
  // The version the changes are made on; after a conflict edited by hand, the other person's.
  const [base, setBase] = useState(() => ({ fields: eventRequest(eventFormValues(event)), version: event.version }));
  const { tripRequest } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const warning = useOverlapWarning(tripId, eventDraft(values), event.id);

  // Someone saved meanwhile: the merge to confirm, against their version (mockup G-Conflit).
  const [conflict, setConflict] = useState<Conflict | null>(null);

  /** Saves on `base` (the version it was made on). A newer one: merged, or the choices to make. */
  const submit = async (fields: EventFields, base: { fields: EventFields; version: number }) => {
    const parsed = updateEventRequestSchema.safeParse({ ...fields, version: base.version });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      // On the conflict screen too: "Modifier le résultat à la main" fixes it.
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      await update.mutateAsync(parsed.data);
    } catch (error) {
      if (!(error instanceof ApiError && error.code === ApiErrorCode.EditConflict)) throw error;
      const latest = await tripRequest<TripEvent>(tripId, `/trips/${tripId}/events/${event.id}`);
      const theirs = eventRequest(eventFormValues(latest));
      const result = mergeEdits(base.fields, fields, theirs, EVENT_CONFLICT_GROUPS);
      const next = { latest, theirs, mine: fields, ...result, conflicts: result.conflicts as ConflictGroup[], keptMine: result.keptMine as ConflictGroup[], choices: {} };
      // Nothing collides: both sets of changes go together, without asking, if their mix holds.
      // The schedule rules too: the request schema leaves them to the server, for partial updates.
      const valid = updateEventRequestSchema.safeParse({ ...result.merged, version: latest.version }).success && !scheduleError(result.merged);
      if (!next.conflicts.length && valid) {
        try {
          return await submit(result.merged, { fields: theirs, version: latest.version });
        } catch (retryError) {
          // Refused anyway: the merge stays on screen, to be fixed by hand.
          setConflict(next);
          throw retryError;
        }
      }
      setConflict(next);
      if (!valid) {
        const schedule = scheduleError(result.merged);
        if (schedule) setErrors({ [schedule.field]: schedule.message });
        else await submit(result.merged, { fields: theirs, version: latest.version });
      }
      return;
    }
    haptics.success();
    router.back();
  };

  const save = useAction(async () => {
    if (!conflict) return submit(eventRequest(values), base);
    return submit(resolved(conflict), { fields: conflict.theirs, version: conflict.latest.version });
  });

  /**
   * Both versions may be valid and their mix not (a single day with an overnight time): the merge
   * opens in the form, on the other person's version, to be fixed by hand.
   */
  const editMerged = (current: Conflict) => {
    const merged = { ...current.latest, ...resolved(current) } as TripEvent;
    // The address shown is the other person's: not for a place kept from this side.
    setValues(eventFormValues(merged.placeId === current.latest.placeId ? merged : { ...merged, placeLocation: null }));
    setBase({ fields: current.theirs, version: current.latest.version });
    setConflict(null);
  };
  const unresolved = conflict ? conflict.conflicts.some((group) => !conflict.choices[group]) : false;

  const confirmDelete = () => {
    haptics.warning();
    Alert.alert(
      event.idea ? 'Retirer du planning ?' : `Supprimer « ${event.title} » ?`,
      event.idea ? 'L’idée reste dans la boîte à idées, avec sa fiche.' : 'L’événement disparaîtra du planning pour tout le groupe.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: event.idea ? 'Retirer' : 'Supprimer',
          style: 'destructive',
          onPress: () =>
            remove.mutate(undefined, {
              // Back past the event itself, to the planning.
              onSuccess: () => router.dismiss(2),
              onError: (error) => Alert.alert('Suppression impossible', errorMessage(error)),
            }),
        },
      ],
    );
  };

  if (!event.canEdit) {
    return (
      <>
        <ScreenHeader mode="close" title="Modifier l’événement" />
        <FormScreen>
          <AppText tone="secondary">Seuls son auteur, les personnes qui y vont et les organisateurs peuvent modifier cet événement.</AppText>
        </FormScreen>
      </>
    );
  }

  if (conflict) {
    return (
      <>
        <ScreenHeader mode="close" title={event.title} />
        <FormScreen
          footer={<Button title={unresolved ? 'Choisis une version' : 'Enregistrer'} disabled={unresolved} loading={save.loading} onPress={() => void save.run()} />}
        >
          <EventConflict
            conflicts={conflict.conflicts}
            keptMine={conflict.keptMine}
            mine={conflict.mine}
            theirs={conflict.theirs}
            choices={conflict.choices}
            onChoose={(group, side) => setConflict({ ...conflict, choices: { ...conflict.choices, [group]: side } })}
            people={tripPeople(trip.data, conflict.latest)}
          />
          {save.error || Object.keys({ ...save.fieldErrors, ...errors }).length ? (
            <AppText variant="caption" tone="danger">
              {save.error ?? Object.values({ ...save.fieldErrors, ...errors })[0]}
            </AppText>
          ) : null}
          <Button title="Modifier le résultat à la main" variant="soft" disabled={unresolved} onPress={() => editMerged(conflict)} />
        </FormScreen>
      </>
    );
  }

  return (
    <>
      <ScreenHeader mode="close" title="Modifier l’événement" />
      <FormScreen footer={<Button title="Enregistrer" loading={save.loading} onPress={() => void save.run()} />}>
        <EventForm
          values={values}
          onChange={setValues}
          errors={{ ...save.fieldErrors, ...errors }}
          people={tripPeople(trip.data, event)}
          warning={warning}
          tripDates={{ startDate: trip.data?.startDate ?? null, endDate: trip.data?.endDate ?? null }}
        />

        <Pressable accessibilityRole="button" onPress={confirmDelete} disabled={remove.isPending} style={styles.delete}>
          <Icon name={event.idea ? 'undo' : 'trash'} color={colors.danger} size={20} />
          <AppText variant="bodyStrong" style={{ color: colors.danger }}>
            {event.idea ? 'Retirer du planning' : 'Supprimer l’événement'}
          </AppText>
        </Pressable>

        {save.error ? (
          <AppText variant="caption" tone="danger">
            {save.error}
          </AppText>
        ) : null}
      </FormScreen>
    </>
  );
}

const styles = StyleSheet.create({
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.dangerTint,
  },
});
