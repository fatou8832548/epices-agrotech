import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { ICON, PRODUCT_ICONS } from '@/constants/icons';
import { useFruit } from '@/hooks/queries';
import { mediaUrl } from '@/lib/storage';

export default function ProductsScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  const { data: fruit, isLoading, error, refetch, isRefetching } = useFruit(slug);

  return (
    <Screen tabs>
      <ScreenHeader title={fruit ? `Produits · ${fruit.name}` : 'Produits recommandés'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={Brand.green} />}>
        {isLoading ? (
          <ListSkeleton rows={4} height={120} />
        ) : error && !fruit ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !fruit || !fruit.products.length ? (
          <EmptyState title="Aucun produit pour l'instant" text={`Aucun produit publié pour « ${fruit?.name ?? 'cette matière'} ».`} />
        ) : (
          <View style={styles.grid}>
            {fruit.products.map((product, i) => {
              const photo = mediaUrl(product.photo_path);
              return (
                <Animated.View key={product.id} entering={FadeInDown.delay(Math.min(i, 8) * 50)} style={styles.card}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={product.name}
                    onPress={() => router.push({ pathname: '/home/product-detail', params: { slug: product.slug } })}>
                    <View style={styles.cardImage}>
                      {photo ? (
                        <ExpoImage source={photo} style={styles.cardPhoto} contentFit="cover" transition={150} />
                      ) : (
                        <SymbolView tintColor={Brand.green} name={PRODUCT_ICONS[product.icon] ?? ICON.bag} size={40} />
                      )}
                    </View>
                    <View style={styles.cardFooter}>
                      <ThemedText style={styles.cardName}>{product.name}</ThemedText>
                      <SymbolView tintColor="#999" name={ICON.chevronRight} size={16} />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: Spacing.two, paddingBottom: Spacing.four },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { width: '47%', backgroundColor: '#f5f6f8', borderRadius: 16, overflow: 'hidden' },
  cardImage: { width: '100%', aspectRatio: 1.2, backgroundColor: Brand.greenSoft, alignItems: 'center', justifyContent: 'center' },
  cardPhoto: { width: '100%', height: '100%' },
  cardName: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#111' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.two },
});
