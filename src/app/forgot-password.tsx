import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Brand, Spacing } from '@/constants/theme';

/** Les comptes se connectent par numéro (sans email) : le mot de passe est réinitialisé par l'équipe. */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ScreenHeader title="Mot de passe oublié" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.four }}>
      <View style={styles.card}>
        <ThemedText style={styles.title}>Comment retrouver l'accès ?</ThemedText>
        {[
          "Contacte l'équipe Épices Agrotech en indiquant le numéro de téléphone de ton compte.",
          'Un administrateur te donne un nouveau mot de passe temporaire.',
          'Connecte-toi, puis change-le dans Profil → Sécurité.',
        ].map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.badge}><ThemedText style={styles.badgeText}>{i + 1}</ThemedText></View>
            <ThemedText style={styles.stepText}>{step}</ThemedText>
          </View>
        ))}
      </View>
      <PrimaryButton title="Retour à la connexion" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} style={{ marginTop: Spacing.four }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: Spacing.two, backgroundColor: Brand.greenSoft, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  title: { fontSize: 17, fontWeight: '700', color: Brand.green },
  step: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  badge: { width: 24, height: 24, borderRadius: 12, backgroundColor: Brand.green, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 12, lineHeight: 16 },
  stepText: { flex: 1, color: '#333', lineHeight: 20 },
});
