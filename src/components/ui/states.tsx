import { SymbolView } from 'expo-symbols';
import { ReactNode, useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Brand, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { errorMessage, isNetworkError } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

/** Bloc gris qui pulse : état de chargement. */
export function Skeleton({ style }: { style?: ViewStyle }) {
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.skeleton, animated, style]} />;
}

export function ListSkeleton({ rows = 4, height = 64 }: { rows?: number; height?: number }) {
  return (
    <View style={{ gap: Spacing.two }} accessible accessibilityRole="progressbar" accessibilityLabel="Chargement">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} style={{ height }} />
      ))}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const offline = isNetworkError(error);
  return (
    <Animated.View entering={FadeIn} style={styles.center}>
      <View style={[styles.badge, { backgroundColor: '#fbeceb' }]}>
        <SymbolView tintColor="#c0392b" name={offline ? ICON.wifiOff : ICON.warning} size={26} />
      </View>
      <ThemedText style={styles.title}>{offline ? 'Pas de connexion' : 'Chargement impossible'}</ThemedText>
      <ThemedText style={styles.text}>{errorMessage(error, 'Une erreur est survenue. Réessaie dans un instant.')}</ThemedText>
      {onRetry ? <PrimaryButton title="Réessayer" onPress={onRetry} style={styles.button} /> : null}
    </Animated.View>
  );
}

/** Connecté, mais le profil (nom, solde) n'a pas pu être lu : réseau faible au démarrage. */
export function ProfileUnavailable() {
  const { loading, refreshProfile } = useAuth();
  if (loading) return <ListSkeleton rows={3} />;
  return <ErrorState error="Ton profil n'a pas pu être chargé. Vérifie ta connexion Internet, puis réessaie." onRetry={() => void refreshProfile()} />;
}

export function EmptyState({
  title,
  text,
  icon = ICON.tray,
  action,
}: {
  title: string;
  text?: string;
  icon?: (typeof ICON)[keyof typeof ICON];
  action?: ReactNode;
}) {
  return (
    <Animated.View entering={FadeIn} style={styles.center}>
      <View style={styles.badge}>
        <SymbolView tintColor={Brand.green} name={icon} size={26} />
      </View>
      <ThemedText style={styles.title}>{title}</ThemedText>
      {text ? <ThemedText style={styles.text}>{text}</ThemedText> : null}
      {action}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: '#e9ece9', borderRadius: 14, width: '100%' },
  center: { alignItems: 'center', paddingVertical: Spacing.five, paddingHorizontal: Spacing.three, gap: Spacing.two },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: Brand.greenSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700', color: '#111', textAlign: 'center' },
  text: { color: '#666', textAlign: 'center', lineHeight: 20 },
  button: { marginTop: Spacing.two, maxWidth: 240 },
});
