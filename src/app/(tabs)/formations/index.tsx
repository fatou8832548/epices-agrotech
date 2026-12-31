import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CreditChip } from '@/components/credit-chip';
import { ThemedText } from '@/components/themed-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useFormations } from '@/hooks/queries';

export default function FormationsScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useFormations();

  return (
    <Screen tabs>
      <ScreenHeader title="Formations" subtitle="Apprends à transformer tes fruits" hideBack right={<CreditChip />} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={Brand.green} />}>
        {isLoading ? (
          <ListSkeleton rows={4} height={96} />
        ) : error && !data ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data?.length ? (
          <EmptyState title="Aucune formation pour l'instant" text="De nouvelles formations arrivent bientôt." icon={ICON.book} />
        ) : (
          data.map((f, i) => (
            <Animated.View key={f.id} entering={FadeInDown.delay(Math.min(i, 8) * 60)}>
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/formations/[slug]', params: { slug: f.slug } })}>
                <View style={styles.icon}>
                  <SymbolView tintColor={Brand.green} name={ICON.book} size={22} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText style={styles.title}>{f.subtitle}</ThemedText>
                  <ThemedText style={styles.meta}>
                    {[f.fruit_name, `${f.module_count} module${f.module_count > 1 ? 's' : ''}`, f.total_minutes ? `${f.total_minutes} min` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </ThemedText>
                  <View style={styles.tags}>
                    {f.price_credits > 0 ? (
                      <>
                        <View style={[styles.tag, styles.tagPaid]}>
                          <ThemedText style={[styles.tagText, { color: '#8a5c00' }]}>{f.price_credits} crédits</ThemedText>
                        </View>
                        {f.free_modules > 0 ? (
                          <View style={styles.tag}>
                            <ThemedText style={[styles.tagText, { color: Brand.green }]}>
                              {f.free_modules > 1 ? `${f.free_modules} modules gratuits` : '1 module gratuit'}
                            </ThemedText>
                          </View>
                        ) : null}
                      </>
                    ) : (
                      <View style={styles.tag}>
                        <ThemedText style={[styles.tagText, { color: Brand.green }]}>Gratuit</ThemedText>
                      </View>
                    )}
                  </View>
                </View>
                <SymbolView tintColor="#999" name={ICON.chevronRight} size={16} />
              </TouchableOpacity>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: Spacing.two, paddingBottom: Spacing.four, gap: Spacing.two },
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#f5f6f8', borderRadius: 16, padding: Spacing.three },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#111' },
  meta: { fontSize: 13, color: '#666', marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.one + 2 },
  tag: { backgroundColor: Brand.greenTint, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  tagPaid: { backgroundColor: '#fff4d6' },
  tagText: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
});
