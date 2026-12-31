import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { BottomTabInset, Brand, Spacing } from '@/constants/theme';
import { ICON, PRODUCT_ICONS } from '@/constants/icons';
import { useFavoriteIds, useProduct, useToggleFavorite } from '@/hooks/queries';
import { errorMessage } from '@/lib/errors';
import { mediaUrl } from '@/lib/storage';
import { useAuth } from '@/providers/auth-provider';

const TABS = ['Fabrication', 'Paramètres', 'Conservation'] as const;

export default function ProductDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  const { session } = useAuth();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('Fabrication');
  const { data: product, isLoading, error, refetch } = useProduct(slug);
  const { data: favoriteIds = [] } = useFavoriteIds();
  const toggle = useToggleFavorite();
  const favorite = !!product && favoriteIds.includes(product.id);

  const onFavorite = () => {
    if (!product) return;
    if (!session) {
      Alert.alert('Connexion requise', 'Connecte-toi pour enregistrer tes produits favoris.', [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Se connecter', onPress: () => router.push('/login') },
      ]);
      return;
    }
    toggle.mutate({ productId: product.id, on: !favorite }, { onError: (e) => Alert.alert('Erreur', errorMessage(e)) });
  };

  const photo = mediaUrl(product?.photo_path);
  const tabItems = product
    ? { Fabrication: product.fabrication_steps, Paramètres: product.parameters, Conservation: product.conservation_tips }[activeTab]
    : [];

  return (
    <Screen style={{ paddingBottom: BottomTabInset }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Retour" style={styles.backButton}>
          <SymbolView tintColor={Brand.green} name={ICON.back} size={22} />
        </TouchableOpacity>
        <View style={styles.productIcon}>
          {photo ? (
            <ExpoImage source={photo} style={styles.productPhoto} contentFit="cover" />
          ) : (
            <SymbolView tintColor={Brand.green} name={product ? PRODUCT_ICONS[product.icon] ?? ICON.bag : ICON.bag} size={18} />
          )}
        </View>
        <ThemedText style={styles.headerTitle} numberOfLines={1}>{product?.name ?? 'Produit'}</ThemedText>
        {product ? (
          <TouchableOpacity onPress={onFavorite} accessibilityLabel={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} hitSlop={10}>
            <SymbolView tintColor={favorite ? Brand.danger : '#999'} name={favorite ? ICON.heartFill : ICON.heart} size={22} />
          </TouchableOpacity>
        ) : null}
      </View>

      {isLoading ? (
        <View style={{ marginTop: Spacing.four }}><ListSkeleton rows={4} /></View>
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !product ? (
        <EmptyState title="Produit introuvable" text="Ce produit n'est plus disponible." />
      ) : (
        <>
          <View style={styles.tabsRow}>
            {TABS.map((tab) => (
              <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={styles.tabItem}>
                <ThemedText style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>{tab}</ThemedText>
                {activeTab === tab ? <View style={styles.tabIndicator} /> : null}
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {!tabItems.length ? (
              <ThemedText style={styles.emptyText}>Bientôt disponible pour ce produit.</ThemedText>
            ) : activeTab === 'Fabrication' ? (
              <>
                <ThemedText style={styles.sectionTitle}>Diagramme de fabrication</ThemedText>
                {product.fabrication_steps.map((step, index) => (
                  <View key={index} style={{ alignItems: 'center', width: '100%' }}>
                    <View style={styles.diagramBox}>
                      <ThemedText style={styles.diagramBoxText}>{step}</ThemedText>
                    </View>
                    {index < product.fabrication_steps.length - 1 ? (
                      <SymbolView tintColor={Brand.green} name={{ ios: 'arrow.down', android: 'arrow_downward', web: 'arrow_downward' } as never} size={16} />
                    ) : null}
                  </View>
                ))}
              </>
            ) : activeTab === 'Paramètres' ? (
              <View style={{ gap: Spacing.two }}>
                {product.parameters.map((param, index) => (
                  <View key={index} style={styles.paramRow}>
                    <ThemedText style={styles.paramLabel}>{param.label}</ThemedText>
                    <ThemedText style={styles.paramValue}>{param.value}</ThemedText>
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ gap: Spacing.two }}>
                {product.conservation_tips.map((tip, index) => (
                  <View key={index} style={styles.infoRow}>
                    <SymbolView tintColor={Brand.green} name={ICON.check} size={16} />
                    <ThemedText style={styles.infoText}>{tip}</ThemedText>
                  </View>
                ))}
              </View>
            )}

            {product.formation ? (
              <GhostButton
                title="Voir la formation"
                icon={ICON.book}
                style={{ marginTop: Spacing.four }}
                onPress={() => router.push({ pathname: '/formations/[slug]', params: { slug: product.formation!.slug } })}
              />
            ) : null}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.two, gap: Spacing.two },
  backButton: { padding: Spacing.one },
  productIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Brand.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productPhoto: { width: '100%', height: '100%' },
  headerTitle: { flex: 1, color: Brand.green, fontSize: 18, fontWeight: '700' },
  tabsRow: { flexDirection: 'row', marginTop: Spacing.four, borderBottomWidth: 1, borderBottomColor: '#e6e6e6' },
  tabItem: { flex: 1, alignItems: 'center', paddingBottom: Spacing.two },
  tabLabel: { fontSize: 13, color: '#999' },
  tabLabelActive: { color: Brand.green, fontWeight: '700' },
  tabIndicator: { marginTop: Spacing.one, height: 2, width: '80%', backgroundColor: Brand.green, borderRadius: 1 },
  scrollContent: { paddingTop: Spacing.four, paddingBottom: 120 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: Spacing.three },
  diagramBox: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: Brand.green,
    backgroundColor: Brand.greenSoft,
    borderRadius: 10,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.one,
  },
  diagramBoxText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#111' },
  paramRow: { backgroundColor: '#f5f6f8', borderRadius: 12, padding: Spacing.three },
  paramLabel: { fontSize: 13, color: '#666', marginBottom: 2 },
  paramValue: { fontSize: 15, fontWeight: '700', color: '#111' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  infoText: { flex: 1, fontSize: 14, color: '#333' },
  emptyText: { color: '#666', textAlign: 'center', marginTop: Spacing.four },
});
