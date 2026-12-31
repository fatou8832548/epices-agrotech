import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import logo from '../../assets/images/logo.png';

/** Écran d'ouverture : prolonge l'écran de lancement natif puis ouvre l'accueil. */
export default function Splash() {
  const router = useRouter();
  useEffect(() => {
    const timer = setTimeout(() => router.replace('/home'), 800);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <ExpoImage source={logo} style={styles.logo} contentFit="contain" accessibilityLabel="Épices Agrotech" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 130, height: 130 },
});
