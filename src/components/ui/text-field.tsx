import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ICON } from '@/constants/icons';
import { Spacing } from '@/constants/theme';

type Props = TextInputProps & { label: string; password?: boolean };

/** Champ de formulaire avec libellé ; `password` ajoute le bouton afficher/masquer. */
export function TextField({ label, password, style, ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor="#999"
          secureTextEntry={password && !visible}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          {...rest}
        />
        {password ? (
          <TouchableOpacity onPress={() => setVisible((v) => !v)} accessibilityLabel="Afficher le mot de passe">
            <SymbolView tintColor="#666" name={visible ? ICON.eyeOff : ICON.eye} size={18} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: Spacing.three },
  label: { fontSize: 13, color: '#666', marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
  },
  input: { flex: 1, paddingVertical: Spacing.two + 2, fontSize: 15, color: '#111' },
});
