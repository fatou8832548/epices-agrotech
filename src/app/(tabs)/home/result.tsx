import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Brand, Spacing } from '@/constants/theme';
import { Image as ExpoImage } from 'expo-image';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { GhostButton } from '@/components/ui/ghost-button';
import { useFruit, usePreparation } from '@/hooks/queries';
import { keys } from '@/lib/query-client';

export default function ResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    image?: string;
    scanId?: string;
    name?: string;
    scientificName?: string;
    keyInfo?: string;
    fruitSlug?: string;
  }>();

  const queryClient = useQueryClient();
  const preparation = usePreparation(params.scanId);
  const status = preparation.data?.status;
  const imagesPending = preparation.data?.images_pending ?? 0;
  const slug = preparation.data?.slug || params.fruitSlug || undefined;
  const { data: fruit, isFetching: fruitFetching, isError: fruitFailed, refetch: refetchFruit } = useFruit(slug);

  // Fiche prête, ou nouvelle photo : on relit la matière et ses produits, que la version en cache ne contient pas encore.
  useEffect(() => {
    if (status === 'ready' && slug) void queryClient.invalidateQueries({ queryKey: keys.fruit(slug) });
  }, [status, slug, imagesPending, queryClient]);

  const preparing = preparation.isLoading || status === 'running';
  const hasProducts = !!fruit?.products.length;
  // Fiche prête côté serveur mais lecture ratée ou liste vide : sans message, le bouton resterait grisé sans explication.
  const failed = !preparing && !fruitFetching && !hasProducts;
  const retry = () => {
    if (status !== 'ready') void preparation.refetch();
    if (slug) void refetchFruit();
  };

  const name = fruit?.name || params.name || 'Matière inconnue';
  const scientificName = fruit?.scientific_name || params.scientificName || '';
  let keyInfo: string[] = [];
  try {
    keyInfo = params.keyInfo ? JSON.parse(params.keyInfo) : [];
  } catch {
    keyInfo = [];
  }
  if (fruit?.key_info.length) keyInfo = fruit.key_info;

  return (
    <Screen tabs>
      <ScreenHeader title="Résultat de l'identification" />

      <ScrollView style={{ width: '100%' }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.imageWrapper}>
            {params.image ? (
              <ExpoImage source={params.image} style={styles.image} contentFit="cover" />
            ) : (
              <View style={[styles.image, styles.imagePlaceholder]}>
                <SymbolView tintColor="#999" name={{ ios: 'photo', android: 'image', web: 'image' }} size={36} />
              </View>
            )}
            <View style={styles.badge}>
              <SymbolView tintColor="#fff" name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} />
            </View>
          </View>

          <ThemedText style={styles.cardLabel}>Matière première identifiée</ThemedText>
          <ThemedText style={styles.cardName}>{name}</ThemedText>
          {scientificName ? <ThemedText style={styles.cardScientific}>({scientificName})</ThemedText> : null}
        </View>

        {fruit?.description ? (
          <>
            <ThemedText style={styles.sectionTitle}>Description</ThemedText>
            <ThemedText style={styles.description}>{fruit.description}</ThemedText>
          </>
        ) : null}

        {fruit?.nutrition.length ? (
          <>
            <ThemedText style={styles.sectionTitle}>Valeurs nutritionnelles (pour 100 g)</ThemedText>
            <View style={styles.infoList}>
              {fruit.nutrition.map((row, index) => (
                <View key={index} style={styles.nutritionRow}>
                  <ThemedText style={styles.nutritionLabel}>{row.label}</ThemedText>
                  <ThemedText style={styles.nutritionValue}>{row.value}</ThemedText>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <ThemedText style={styles.sectionTitle}>Informations clés</ThemedText>

        <View style={styles.infoList}>
          {keyInfo.length ? (
            keyInfo.map((info, index) => (
              <View key={index} style={styles.infoRow}>
                <SymbolView tintColor={Brand.green} name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} />
                <ThemedText style={styles.infoText}>{info}</ThemedText>
              </View>
            ))
          ) : (
            <ThemedText style={styles.infoText}>Aucune information disponible.</ThemedText>
          )}
        </View>

        <PrimaryButton
          title="Voir les produits possibles"
          disabled={!hasProducts}
          onPress={() => router.push({ pathname: '/home/products', params: { slug } })}
          style={styles.primaryButton}
        />
        {preparing ? (
          <View style={styles.preparing}>
            <ActivityIndicator color={Brand.green} />
            <ThemedText style={styles.notInCatalog}>
              {hasProducts ? 'Recherche d’autres produits…' : 'Préparation des produits et des procédés, une à deux minutes…'}
            </ThemedText>
          </View>
        ) : failed ? (
          <View style={styles.preparing}>
            <ThemedText style={styles.notInCatalog}>
              {status === 'hidden'
                ? "Cette matière n'est pas disponible."
                : status === 'ready' && !fruitFailed
                  ? "Aucun produit n'est encore publié pour cette matière."
                  : "Les produits n'ont pas pu être chargés. Vérifie ta connexion et réessaie."}
            </ThemedText>
            {status !== 'hidden' && (params.scanId || slug) ? (
              <GhostButton title="Réessayer" onPress={retry} style={{ width: 180 }} />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: Spacing.four, alignItems: 'center' },
  card: {
    marginTop: Spacing.three,
    width: '100%',
    backgroundColor: '#f1f7ef',
    borderRadius: 16,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  imageWrapper: {
    width: 140,
    height: 140,
    borderRadius: 16,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  imagePlaceholder: {
    backgroundColor: '#e6e6e6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Brand.green,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  cardLabel: {
    marginTop: Spacing.three,
    color: '#666',
    fontSize: 13,
  },
  cardName: {
    marginTop: Spacing.one,
    color: Brand.green,
    fontSize: 26,
    lineHeight: 33,
    textAlign: 'center',
    fontWeight: '700',
  },
  cardScientific: {
    marginTop: 2,
    color: '#666',
    fontStyle: 'italic',
    fontSize: 13,
  },
  sectionTitle: {
    marginTop: Spacing.four,
    width: '100%',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: '#111',
  },
  infoList: {
    marginTop: Spacing.two,
    width: '100%',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  infoText: {
    flex: 1,
    color: '#333',
    lineHeight: 20,
  },
  description: { marginTop: Spacing.two, width: '100%', color: '#333', lineHeight: 22 },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d9e5d6',
  },
  nutritionLabel: { color: '#666' },
  nutritionValue: { flex: 1, color: '#111', fontWeight: '600', textAlign: 'right' },
  preparing: { alignItems: 'center', gap: Spacing.two, marginTop: Spacing.two },
  notInCatalog: { marginTop: Spacing.two, color: '#666', textAlign: 'center' },
  primaryButton: {
    marginTop: Spacing.four,
    width: '100%',
  },
});
