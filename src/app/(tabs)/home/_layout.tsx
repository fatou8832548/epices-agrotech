import { Stack } from 'expo-router';

/** Garde la page d'accueil de l'onglet sous un écran ouvert directement : le retour y mène toujours. */
export const unstable_settings = { initialRouteName: 'index' };

export default function HomeStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="start" />
      <Stack.Screen name="result" />
      <Stack.Screen name="products" />
      <Stack.Screen name="product-detail" />
    </Stack>
  );
}
