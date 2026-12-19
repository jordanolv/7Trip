import { parseInvitationCode } from '@7trip/shared';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect } from 'react';

import { ErrorState, isWaitingForNetwork, LoadingState, OfflineState } from '@/components/query-states';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api';
import { usePollLink } from '@/polls/polls-api';

/**
 * Opened from a shared poll link (…/s/<pollId>, with ?j=<code> when the sharer could invite).
 * Members go straight to the poll; others join the trip through the invitation first.
 */
export default function PollLinkScreen() {
  const { pollId, j } = useLocalSearchParams<{ pollId: string; j?: string }>();
  const poll = usePollLink(pollId ?? '');
  const code = parseInvitationCode(j ?? '');
  const found = poll.data;

  useEffect(() => {
    if (found) router.replace(`/voyage/${found.tripId}/sondage/${found.id}` as Href);
    else if (found === null && code) router.replace(`/j/${code}?sondage=${pollId}` as Href);
  }, [found, code, pollId]);

  if (poll.isError) {
    return (
      <Sheet title="Sondage">
        <ErrorState title="Impossible d’ouvrir le sondage" message={errorMessage(poll.error)} onRetry={() => void poll.refetch()} retrying={poll.isFetching} />
      </Sheet>
    );
  }
  if (found === null && !code) {
    return (
      <Sheet title="Sondage réservé au voyage">
        <AppText tone="secondary">Seuls les membres du voyage peuvent voir ce sondage. Demande le lien d’invitation à l’organisateur.</AppText>
        <Button title="Fermer" variant="soft" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </Sheet>
    );
  }
  return (
    <Sheet title="Sondage">{isWaitingForNetwork(poll) ? <OfflineState /> : <LoadingState label="Ouverture du sondage…" />}</Sheet>
  );
}
