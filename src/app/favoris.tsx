import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { FlatList, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { ICON, PRODUCT_ICONS } from '@/constants/icons';
import { useFavoriteProducts } from '@/hooks/queries';
import { mediaUrl } from '@/lib/storage';
import { useAuth } from '@/providers/auth-provider';

export default function FavorisScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { data, isLoading, error, refetch, isRefetching } = useFavoriteProducts();

  return (
    <Screen>
      <ScreenHeader title="Mes favoris" />
      {!session ? (
        <SignInPrompt text="Connecte-toi pour retrouver tes produits favoris." />
      ) : isLoading ? (
        <ListSkeleton rows={4} />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(p) => p.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: Spacing.three, gap: Spacing.two, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={Brand.green} />}
          ListEmptyComponent={<EmptyState title="Aucun favori" text="Touche le cœur sur une fiche produit pour l'ajouter ici." icon={ICON.heart} />}
          renderItem={({ item }) => {
            const photo = mediaUrl(item.photo_path);
            return (
              <TouchableOpacity style={styles.row} accessibilityRole="button" accessibilityLabel={item.name} onPress={() => router.push({ pathname: '/produit', params: { slug: item.slug } })}>
                <View style={styles.thumb}>
                  {photo ? <ExpoImage source={photo} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <SymbolView tintColor={Brand.green} name={PRODUCT_ICONS[item.icon]} size={22} />}
                </View>
                <ThemedText style={styles.name}>{item.name}</ThemedText>
                <SymbolView tintColor="#999" name={ICON.chevronRight} size={16} />
              </TouchableOpacity>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.two },
  thumb: { width: 52, height: 52, borderRadius: 12, backgroundColor: Brand.greenSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { flex: 1, fontSize: 15, fontWeight: '700', color: '#111' },
});
