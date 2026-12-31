import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useAuth } from '@/providers/auth-provider';

/** Solde de crédits (touche pour acheter). Masqué si non connecté. */
export function CreditChip() {
  const router = useRouter();
  const { profile } = useAuth();
  if (!profile) return null;
  return (
    <TouchableOpacity
      style={styles.chip}
      onPress={() => router.push('/credits')}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`Solde : ${profile.credit_balance} crédits. Acheter des crédits`}>
      <SymbolView tintColor={Brand.green} name={ICON.coin} size={16} />
      <ThemedText style={styles.text}>{profile.credit_balance}</ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Brand.greenSoft, borderRadius: 20, minHeight: 40, paddingHorizontal: 12 },
  text: { color: Brand.green, fontWeight: '800', fontSize: 14 },
});
