import { SymbolView } from 'expo-symbols';
import { Ref, useState } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, TextInputProps, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ICON } from '@/constants/icons';
import { Spacing, TouchTarget } from '@/constants/theme';

type Props = TextInputProps & { label: string; password?: boolean; ref?: Ref<TextInputInstance> };

/** Champ de formulaire avec libellé ; `password` ajoute le bouton afficher/masquer. */
export function TextField({ label, password, style, editable = true, ref, ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <View style={[styles.row, !editable && styles.rowDisabled]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          style={[styles.input, !editable && { color: '#666' }, style]}
          placeholderTextColor="#707070"
          secureTextEntry={password && !visible}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          autoCorrect={password ? false : rest.autoCorrect}
          editable={editable}
          {...rest}
        />
        {password ? (
          <TouchableOpacity
            onPress={() => setVisible((v) => !v)}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
            <SymbolView tintColor="#666" name={visible ? ICON.eyeOff : ICON.eye} size={20} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: Spacing.three },
  label: { fontSize: 13, lineHeight: 18, color: '#666', marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#8a8a8a',
    borderRadius: 10,
    overflow: 'hidden',
  },
  rowDisabled: { backgroundColor: '#f5f6f8', borderColor: '#d0d3d6' },
  input: { flex: 1, minHeight: TouchTarget - 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, fontSize: 16, color: '#111' },
  eye: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center' },
});
