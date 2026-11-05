import { ActivityIndicator, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

type Props = {
  title: string;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
  disabled?: boolean;
  loading?: boolean;
  /** Couleur de fond alternative (ex. bleu Wave). */
  color?: string;
};

export function PrimaryButton({ title, onPress, style, disabled, loading, color }: Props) {
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      style={[styles.button, color ? { backgroundColor: color } : null, inactive && styles.buttonDisabled, style]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}>
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <ThemedText type="smallBold" style={styles.text}>
          {title}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: Brand.green,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  text: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
