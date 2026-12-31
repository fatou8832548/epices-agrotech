import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen } from '@/components/ui/screen';
import { Brand, Spacing } from '@/constants/theme';
import { useAuth } from '@/providers/auth-provider';
import iconImg from '../../../../assets/images/logo.png';
import heroImg from '../../../../assets/images/hero_fruits.png';

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  return (
    <Screen tabs>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ExpoImage source={iconImg} style={styles.logo} contentFit="contain" accessibilityLabel="Épices Agrotech" />

        <View style={styles.titleBlock}>
          <ThemedText type="title" style={styles.titleLine}>
            Apprenez.
          </ThemedText>
          <ThemedText type="title" style={styles.titleLine}>
            Transformez.
          </ThemedText>
          <ThemedText type="title" style={styles.titleLine}>
            Entreprenez.
          </ThemedText>
          <View style={styles.titleUnderline} />
        </View>

        <ThemedText type="default" style={styles.description}>
          La plateforme intelligente de formation et d'accompagnement en transformation agroalimentaire pour
          les femmes et les jeunes
        </ThemedText>

        <View style={styles.heroWrapper}>
          <ExpoImage source={heroImg} style={styles.heroImage} contentFit="cover" accessible={false} />
        </View>

        <PrimaryButton
          title="Commencer"
          onPress={() => router.push('/home/start')}
          style={styles.primaryButton}
        />

        {session ? (
          <GhostButton title="Mes crédits" style={styles.secondaryButton} onPress={() => router.push('/credits')} />
        ) : (
          <GhostButton title="Se connecter" style={styles.secondaryButton} onPress={() => router.push('/login')} />
        )}

        <View style={styles.footerCard}>
          <View style={styles.footerIcon}>
            <ThemedText type="default" style={{ color: Brand.green, fontSize: 22, lineHeight: 28 }}>🎓</ThemedText>
          </View>
          <View style={styles.footerContent}>
            <ThemedText type="default" style={styles.footerTitle}>
              Apprendre · Produire · Innover
            </ThemedText>
            <ThemedText type="default" style={styles.footerText}>
              Construisons ensemble une agriculture durable et rentable.
            </ThemedText>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  scrollContent: {
    width: '100%',
    alignItems: 'flex-start',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  titleBlock: {
    marginTop: Spacing.three,
    alignItems: 'flex-start',
    width: '100%',
  },
  titleUnderline: {
    marginTop: Spacing.two,
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Brand.green,
  },
  titleLine: {
    color: Brand.green,
    lineHeight: 40,
    fontSize: 34,
    fontWeight: '800',
  },
  description: {
    marginTop: Spacing.three,
    width: '100%',
    textAlign: 'left',
    color: '#4a4a4a',
    fontSize: 16,
    lineHeight: 22,
  },
  heroWrapper: {
    marginTop: Spacing.three,
    width: '100%',
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroImage: {
    borderRadius: 16,
    width: '100%',
    height: '100%',
  },
  footerCard: {
    marginTop: Spacing.four,
    width: '100%',
    backgroundColor: '#f1f7ef',
    borderRadius: 12,
    padding: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  footerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e6f4e9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
  footerContent: {
    flex: 1,
  },
  footerTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: Brand.green,
    marginBottom: 4,
  },
  footerText: {
    fontSize: 14,
    color: '#4a4a4a',
    lineHeight: 20,
  },
  primaryButton: {
    marginTop: Spacing.three,
  },
  secondaryButton: {
    marginTop: Spacing.two,
  },
});
