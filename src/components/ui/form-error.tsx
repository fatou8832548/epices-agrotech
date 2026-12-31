import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Spacing } from '@/constants/theme';

/** Message d'erreur de formulaire, annoncé par le lecteur d'écran. */
export function FormError({ message }: { message: string }) {
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  if (!message) return null;
  return (
    <ThemedText style={styles.text} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  text: { marginTop: Spacing.three, color: Brand.danger, fontSize: 14, lineHeight: 20 },
});
