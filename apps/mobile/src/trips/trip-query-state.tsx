import type { TripDetail } from '@7trip/shared';
import { colors } from '@7trip/ui-tokens';
import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { isNotFound, QueryState } from '@/components/query-states';
import { Button } from '@/components/ui/button';

/**
 * Loading, offline and error states shared by every trip screen. A 404 (trip deleted, or no longer
 * a member) replaces what was shown, except with `keepData`: a form being filled in stays, and
 * saving says what happened.
 */
export function TripQueryState({
  query,
  keepData,
  children,
}: {
  query: UseQueryResult<TripDetail>;
  keepData?: boolean;
  children: (trip: TripDetail) => ReactNode;
}) {
  if (query.data && (keepData || !isNotFound(query.error))) return <>{children(query.data)}</>;
  return (
    <View style={styles.screen}>
      <QueryState
        query={query}
        keepData={keepData}
        texts={{
          loading: 'Chargement du voyage…',
          error: 'Impossible de charger le voyage',
          notFound: {
            title: 'Voyage introuvable',
            message: 'Il a peut-être été supprimé, ou tu n’en fais plus partie.',
            action: <Button title="Retour à mes voyages" variant="secondary" onPress={() => router.dismissTo('/')} />,
          },
        }}
      >
        {children}
      </QueryState>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
