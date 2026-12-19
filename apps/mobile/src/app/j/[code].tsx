import { DISPLAY_NAME_MAX_LENGTH, localIsoDate, parseInvitationCode, type InvitationPreview } from '@7trip/shared';
import { spacing } from '@7trip/ui-tokens';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorState, isWaitingForNetwork, LoadingState, OfflineState } from '@/components/query-states';
import { useAuth } from '@/auth/auth-context';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { TextField } from '@/components/ui/text-field';
import { ApiError, errorMessage } from '@/lib/api';
import { haptics } from '@/lib/haptics';
import { setPendingInvitation } from '@/lib/invitation-link';
import { useAction } from '@/lib/use-action';
import { TripPreviewCard } from '@/trips/trip-preview-card';
import { useInvitationPreview, useJoinAsGuest, useJoinTrip } from '@/trips/trips-api';

/** Opened from an invitation link (…/j/<code>) or from "Rejoindre un voyage". A sheet sized to its content. */
export default function InvitationScreen() {
  const params = useLocalSearchParams<{ code: string; sondage?: string }>();
  const code = parseInvitationCode(params.code ?? '');
  const { status } = useAuth();
  if (!code) return <Invalid />;
  return status === 'loading' ? <Loading /> : <Preview code={code} pollId={params.sondage} />;
}

/** `pollId`: opened from a shared poll link, which is where joining leads. */
function Preview({ code, pollId }: { code: string; pollId?: string }) {
  const preview = useInvitationPreview(code);
  if (preview.data) return <Join preview={preview.data} pollId={pollId} />;
  if (isWaitingForNetwork(preview)) {
    return (
      <Sheet title="Invitation">
        <OfflineState />
      </Sheet>
    );
  }
  if (preview.isPending) return <Loading />;
  if (preview.error instanceof ApiError && preview.error.status === 404) return <Invalid />;
  return (
    <Sheet title="Invitation">
      <ErrorState title="Impossible d’ouvrir l’invitation" message={errorMessage(preview.error)} onRetry={() => void preview.refetch()} retrying={preview.isFetching} />
    </Sheet>
  );
}

function Loading() {
  return (
    <Sheet title="Invitation">
      <LoadingState label="Chargement de l’invitation…" />
    </Sheet>
  );
}

function Join({ preview, pollId }: { preview: InvitationPreview; pollId?: string }) {
  const { status, guestSessions } = useAuth();
  const signedIn = status === 'signedIn';
  const join = useJoinTrip(preview.code);
  const joinAsGuest = useJoinAsGuest(preview.code);
  const [name, setName] = useState('');
  const open = () => router.replace((pollId ? `/voyage/${preview.tripId}/sondage/${pollId}` : `/voyage/${preview.tripId}`) as Href);
  const run = useAction(async () => {
    if (signedIn) await join.mutateAsync();
    else await joinAsGuest.mutateAsync(name);
    haptics.success();
    open();
  });
  const signIn = () => {
    // Brought back here by "Mes voyages" once signed in.
    setPendingInvitation({ code: preview.code, pollId });
    router.push('/auth');
  };
  const alreadyIn = signedIn ? preview.alreadyMember : preview.tripId in guestSessions;
  const organizers = preview.organizers.join(', ');

  return (
    <Sheet title={alreadyIn ? 'Tu fais déjà partie de ce voyage' : `${organizers} t’invite à rejoindre ce voyage`}>
      <TripPreviewCard trip={preview} color={preview.color} icon={preview.icon} today={localIsoDate()} />
      {alreadyIn ? null : signedIn ? (
        <AppText tone="secondary">Tu le rejoindras comme participant : tu pourras voir le planning, proposer des idées, voter et ajouter des dépenses.</AppText>
      ) : (
        <>
          <TextField
            label="Ton prénom ou pseudo"
            value={name}
            onChangeText={setName}
            placeholder="Comment les autres te verront"
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="go"
            onSubmitEditing={() => name.trim() && void run.run()}
            maxLength={DISPLAY_NAME_MAX_LENGTH}
            error={run.fieldErrors.displayName}
          />
          <AppText variant="caption" tone="secondary">
            Pas besoin de compte pour voir le voyage et voter. Si tu en crées un plus tard, tu retrouveras tout ce que tu as fait.
          </AppText>
        </>
      )}
      {run.error ? (
        <FormError>
          {run.error}
        </FormError>
      ) : null}
      {alreadyIn ? (
        <Button title="Ouvrir le voyage" onPress={open} />
      ) : signedIn ? (
        <Button title="Rejoindre le voyage" loading={run.loading} onPress={() => void run.run()} />
      ) : (
        <View style={styles.actions}>
          <Button title="Rejoindre sans compte" loading={run.loading} disabled={!name.trim()} onPress={() => void run.run()} />
          <Button title="J’ai un compte" variant="soft" onPress={signIn} />
        </View>
      )}
    </Sheet>
  );
}

function Invalid() {
  return (
    <Sheet title="Ce lien n’est plus valable">
      <AppText tone="secondary">L’organisateur a peut-être renouvelé le lien d’invitation. Demande-lui le nouveau.</AppText>
      <Button title="Fermer" variant="soft" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
});
