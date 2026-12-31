import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Brand, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { ScanError, scanImage, type ScanResult } from '@/lib/api/scan';
import { errorMessage } from '@/lib/errors';

const TIPS = [
  'Photographie la matière en pleine lumière, sans flash.',
  'Cadre une seule matière, bien visible et nette.',
  'Évite les arrière-plans encombrés.',
  'Rapproche-toi : la matière doit remplir la moitié de la photo.',
];

export default function StartScreen() {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  // Seule la dernière analyse compte : une réponse tardive ne doit pas s'afficher sous une autre photo.
  const lastRun = useRef(0);

  const runDetect = async (uri: string) => {
    const run = ++lastRun.current;
    setResult(null);
    setFailure(null);
    setLoading(true);
    try {
      const found = await scanImage(uri);
      if (run === lastRun.current) setResult(found);
    } catch (e) {
      if (run === lastRun.current) setFailure(e instanceof ScanError ? e.message : errorMessage(e, "L'analyse a échoué, réessaie."));
    } finally {
      if (run === lastRun.current) setLoading(false);
    }
  };

  const handlePicked = (res: ImagePicker.ImagePickerResult) => {
    if (!res.canceled && res.assets?.length) {
      const uri = res.assets[0].uri;
      setImage(uri);
      void runDetect(uri);
    }
  };

  const pickGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', "L'accès à la galerie est nécessaire pour choisir une photo.");
        return;
      }
      handlePicked(await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false }));
    } catch {
      Alert.alert('Erreur', "Impossible d'ouvrir la galerie.");
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', "L'accès à la caméra est nécessaire pour prendre une photo.");
        return;
      }
      handlePicked(await ImagePicker.launchCameraAsync({ quality: 0.8, base64: false }));
    } catch {
      Alert.alert('Erreur', "Impossible d'ouvrir la caméra.");
    }
  };

  const confirmResult = () => {
    if (!image || !result) return;
    router.push({
      pathname: '/home/result',
      params: {
        image,
        scanId: result.scan_id,
        name: result.name,
        scientificName: result.scientific_name ?? '',
        keyInfo: JSON.stringify(result.key_info ?? []),
        fruitSlug: result.fruit?.slug ?? '',
      },
    });
  };

  return (
    <Screen tabs>
      <ScreenHeader title="Identifier la matière" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.four }}>
        <ThemedText style={styles.subtitle}>
          Prends une photo de ta matière première pour découvrir les produits que tu peux réaliser.
        </ThemedText>

        <View style={styles.heroFrame}>
          {image ? (
            <ExpoImage source={image} style={styles.heroImage} contentFit="cover" />
          ) : (
            <SymbolView tintColor="#666" name={ICON.gallery} size={48} />
          )}
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>

        <View style={styles.cameraButtonRow}>
          <TouchableOpacity onPress={takePhoto} disabled={loading} style={[styles.cameraButton, loading && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel="Prendre une photo">
            <SymbolView tintColor="#fff" name={ICON.camera} size={32} />
          </TouchableOpacity>
        </View>

        <View style={styles.actionsRow}>
          <GhostButton title="Galerie" onPress={pickGallery} disabled={loading} style={styles.actionBtn} icon={ICON.gallery} />
          <GhostButton title="Conseils" onPress={() => Alert.alert('Conseils photo', TIPS.map((t) => `• ${t}`).join('\n'))} style={styles.actionBtn} icon={ICON.tip} />
        </View>

        <View style={styles.resultArea} accessibilityLiveRegion="polite">
          {loading ? (
            <View style={{ alignItems: 'center', gap: Spacing.two }}>
              <ActivityIndicator color={Brand.green} />
              <ThemedText style={styles.hint}>Analyse en cours…</ThemedText>
            </View>
          ) : failure ? (
            <View style={{ alignItems: 'center', gap: Spacing.two }}>
              <ThemedText style={styles.failure}>{failure}</ThemedText>
              {image ? <GhostButton title="Réessayer" onPress={() => runDetect(image)} style={{ width: 180 }} /> : null}
            </View>
          ) : result ? (
            <View style={{ alignItems: 'center' }}>
              <ThemedText type="title" style={styles.resultTitle}>{result.name}</ThemedText>
              <ThemedText style={styles.hint}>Confiance : {Math.round((result.confidence ?? 0) * 100)}%</ThemedText>
            </View>
          ) : (
            <ThemedText style={styles.hint}>Prends une photo ou choisis-en une dans ta galerie.</ThemedText>
          )}
        </View>

        {result ? <PrimaryButton title="Voir la fiche et les produits" onPress={confirmResult} style={styles.okButton} /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { marginTop: Spacing.two, color: '#333', textAlign: 'center' },
  heroFrame: {
    marginTop: Spacing.four,
    height: 260,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroImage: { width: '100%', height: '100%' },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: Brand.green },
  cornerTopLeft: { top: 12, left: 12, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 },
  cornerTopRight: { top: 12, right: 12, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 },
  cornerBottomLeft: { bottom: 12, left: 12, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 },
  cornerBottomRight: { bottom: 12, right: 12, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 },
  cameraButtonRow: { alignItems: 'center', marginTop: -32 },
  cameraButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Brand.green,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    borderWidth: 4,
    borderColor: '#fff',
  },
  actionsRow: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three },
  actionBtn: { flex: 1, width: undefined },
  okButton: { marginTop: Spacing.three },
  resultArea: { marginTop: Spacing.four, alignItems: 'center' },
  resultTitle: { fontSize: 22, lineHeight: 28, color: Brand.green, textAlign: 'center' },
  hint: { color: '#666', textAlign: 'center' },
  failure: { color: Brand.danger, textAlign: 'center' },
});
