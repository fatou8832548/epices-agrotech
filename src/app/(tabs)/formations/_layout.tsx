import { Stack } from 'expo-router';

/** Garde la page d'accueil de l'onglet sous un écran ouvert directement : le retour y mène toujours. */
export const unstable_settings = { initialRouteName: 'index' };

export default function FormationsStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[slug]" />
      <Stack.Screen name="document-viewer" />
    </Stack>
  );
}
