import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Brand, Spacing } from '@/constants/theme';

/** Carte « Connecte-toi pour… » affichée à la place d'une fonctionnalité qui exige un compte. */
export function SignInPrompt({ text }: { text: string }) {
  const router = useRouter();
  return (
    <View style={styles.card}>
      <ThemedText style={styles.title}>Connecte-toi pour continuer</ThemedText>
      <ThemedText style={styles.text}>{text}</ThemedText>
      <PrimaryButton title="Se connecter" onPress={() => router.push('/login')} style={styles.button} />
      <GhostButton title="Créer un compte" onPress={() => router.push('/register')} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Brand.greenSoft, borderRadius: 16, padding: Spacing.four, gap: Spacing.two },
  title: { fontSize: 17, fontWeight: '700', color: Brand.green },
  text: { color: '#444', lineHeight: 20, marginBottom: Spacing.two },
  button: { marginTop: Spacing.one },
});
