import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, TouchTarget } from '@/constants/theme';

type Props = {
  title: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  icon?: SymbolViewProps['name'];
  disabled?: boolean;
};

export function GhostButton({ title, onPress, style, icon, disabled }: Props) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled, style]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}>
      {icon ? <SymbolView tintColor={Brand.green} name={icon} size={18} style={styles.icon} /> : null}
      <ThemedText type="smallBold" style={styles.text}>
        {title}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    borderColor: Brand.green,
    borderWidth: 1.5,
    minHeight: TouchTarget,
    paddingVertical: 8,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  disabled: { opacity: 0.5 },
  icon: { marginRight: 8 },
  text: { color: Brand.green, fontSize: 16, lineHeight: 22, flexShrink: 1, textAlign: 'center' },
});
