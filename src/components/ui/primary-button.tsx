import { ActivityIndicator, StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, TouchTarget } from '@/constants/theme';

type Props = {
  title: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  loading?: boolean;
  /** Couleur de fond alternative (ex. bleu Wave). */
  color?: string;
  /** Couleur du texte, à préciser si le fond est clair. */
  textColor?: string;
};

export function PrimaryButton({ title, onPress, style, disabled, loading, color, textColor = '#fff' }: Props) {
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      style={[styles.button, color ? { backgroundColor: color } : null, inactive && styles.buttonDisabled, style]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText type="smallBold" style={[styles.text, { color: textColor }]}>
          {title}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: Brand.green,
    minHeight: TouchTarget,
    paddingVertical: 10,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  text: { fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'center' },
});
