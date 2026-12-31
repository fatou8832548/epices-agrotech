import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { PropsWithChildren, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, ScrollViewProps, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { ICON } from '@/constants/icons';

const ALL_EDGES: Edge[] = ['top', 'left', 'right', 'bottom'];
const TAB_EDGES: Edge[] = Platform.OS === 'ios' ? ALL_EDGES : ['top', 'left', 'right'];

/**
 * Conteneur d'écran commun : fond, zones sûres, largeur max.
 *
 * `tabs` : à préciser pour tout écran affiché avec la barre d'onglets, qui change la gestion du bas :
 * - Android : NativeTabs réserve déjà la barre d'onglets et la navigation système. SafeAreaView, qui mesure depuis
 *   la racine de l'app, compterait la navigation système une deuxième fois ;
 * - iOS : chaque onglet a son SafeAreaProvider, la marge basse mesurée inclut donc la barre d'onglets ;
 * - web : la barre est dans le flux, sous le contenu.
 * Ne pas ajouter de marge basse fixe dans les écrans : elle s'additionnerait à celle-ci.
 */
export function Screen({ children, tabs = false, style }: PropsWithChildren<{ tabs?: boolean; style?: ViewStyle }>) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={tabs ? TAB_EDGES : ALL_EDGES} style={styles.safeArea}>
        <View style={[styles.content, style]}>{children}</View>
      </SafeAreaView>
    </ThemedView>
  );
}

/**
 * Zone défilante pour les écrans avec saisie : le champ actif reste au-dessus du clavier.
 * « padding » sur les deux plateformes : en bord à bord, Android ne redimensionne plus la fenêtre.
 */
export function FormScrollView({ children, contentContainerStyle, ref, ...rest }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  // KeyboardAvoidingView ignore la marge du haut appliquée par Screen : sans ce décalage, le bas resterait sous le clavier.
  const { top } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'} keyboardVerticalOffset={top}>
      <ScrollView
        ref={ref}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[{ paddingBottom: Spacing.five }, contentContainerStyle]}
        {...rest}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  left,
  right,
  onBack,
  hideBack,
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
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
      {left}
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.headerTitle} numberOfLines={2} accessibilityRole="header">
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText style={styles.headerSubtitle} numberOfLines={2}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  safeArea: { flex: 1, width: '100%', alignItems: 'center' },
  content: { flex: 1, width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', minHeight: TouchTarget, marginVertical: Spacing.two, gap: Spacing.two },
  backButton: {
    width: TouchTarget,
    height: TouchTarget,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Brand.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.one,
  },
  headerTitle: { color: Brand.green, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  headerSubtitle: { color: '#666', fontSize: 13, lineHeight: 18, marginTop: 1 },
});
