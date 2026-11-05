import { SymbolView } from 'expo-symbols';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useCreditHistory } from '@/hooks/queries';
import type { HistoryItem } from '@/lib/api/types';
import { useAuth } from '@/providers/auth-provider';

const KIND_LABEL: Record<HistoryItem['kind'], string> = {
  purchase: 'Achat de crédits',
  formation_unlock: 'Formation débloquée',
  module_unlock: 'Module débloqué',
  project_unlock: 'Projet débloqué',
};

function Row({ item }: { item: HistoryItem }) {
  const positive = item.credits > 0;
  const pending = item.status === 'pending';
  const label = item.kind === 'purchase' ? item.label : item.label;
  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: positive ? Brand.greenTint : '#fff4d6' }]}>
        <SymbolView tintColor={positive ? Brand.green : '#9a6700'} name={positive ? ICON.plus : ICON.unlock} size={16} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.title}>{KIND_LABEL[item.kind]}</ThemedText>
        <ThemedText style={styles.meta} numberOfLines={1}>{label}</ThemedText>
        <ThemedText style={styles.meta}>
          {new Date(item.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
          {pending ? ' · en attente de confirmation' : ''}
        </ThemedText>
      </View>
      <ThemedText style={[styles.amount, { color: pending ? '#9a6700' : positive ? Brand.green : '#111' }]}>
        {positive ? '+' : ''}{item.credits}
      </ThemedText>
    </View>
  );
}

export default function HistoriqueScreen() {
  const { session } = useAuth();
  const { data, isLoading, error, refetch, isRefetching } = useCreditHistory();

  return (
    <Screen>
      <ScreenHeader title="Historique" subtitle="Achats et déblocages" />
      {!session ? (
        <SignInPrompt text="Connecte-toi pour consulter tes transactions." />
      ) : isLoading ? (
        <ListSkeleton rows={6} height={64} />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => <Row item={item} />}
          contentContainerStyle={{ paddingVertical: Spacing.three, gap: Spacing.two, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={Brand.green} />}
          ListEmptyComponent={<EmptyState title="Aucune transaction" text="Tes achats de crédits et déblocages apparaîtront ici." icon={ICON.history} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '700', color: '#111' },
  meta: { fontSize: 12, color: '#666', marginTop: 1 },
  amount: { fontSize: 18, fontWeight: '800' },
});
