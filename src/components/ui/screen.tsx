import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Brand, MaxContentWidth, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';

/** Conteneur d'écran commun : fond, zone sûre, largeur max. `tabs` ajoute la marge sous la barre d'onglets. */
export function Screen({ children, tabs = false, style }: PropsWithChildren<{ tabs?: boolean; style?: ViewStyle }>) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={[styles.safeArea, tabs && { paddingBottom: BottomTabInset }, style]}>{children}</SafeAreaView>
    </ThemedView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  onBack,
  hideBack,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
  hideBack?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={styles.headerRow}>
      {hideBack ? null : (
        <TouchableOpacity
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={styles.backButton}>
          <SymbolView tintColor={Brand.green} name={ICON.back} size={20} />
        </TouchableOpacity>
      )}
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.headerTitle} numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText style={styles.headerSubtitle} numberOfLines={1}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.two, marginBottom: Spacing.two, gap: Spacing.two },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Brand.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: Brand.green, fontSize: 20, fontWeight: '700' },
  headerSubtitle: { color: '#666', fontSize: 13, marginTop: 1 },
});
