import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

import { normalizePhone } from '@/lib/phone';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!identifier.includes('@') && !normalizePhone(identifier)) return setError('Veuillez saisir un numéro de téléphone valide.');
    if (!password) return setError('Veuillez saisir votre mot de passe.');
    setError('');
    setLoading(true);
    try {
      await signIn(identifier, password);
      router.replace('/home');
    } catch (e) {
      setError(errorMessage(e, 'Connexion impossible. Réessaie.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Se connecter" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <ThemedText style={styles.subtitle}>Connectez-vous pour accéder à vos formations et vos projets</ThemedText>

          <TextField
            label="Numéro de téléphone"
            placeholder="77 123 45 67"
            autoCapitalize="none"
            autoComplete="tel"
            keyboardType="phone-pad"
            value={identifier}
            onChangeText={setIdentifier}
          />
          <TextField
            label="Mot de passe"
            placeholder="••••••••"
            password
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleLogin}
          />

          <TouchableOpacity style={styles.forgotLink} onPress={() => router.push('/forgot-password')}>
            <ThemedText style={styles.forgotText}>Mot de passe oublié ?</ThemedText>
          </TouchableOpacity>

          {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}

          <PrimaryButton title="Se connecter" onPress={handleLogin} loading={loading} style={styles.loginButton} />

          <TouchableOpacity style={styles.registerLink} onPress={() => router.push('/register')}>
            <ThemedText style={styles.registerText}>Pas de compte ? Créer un compte</ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { marginTop: Spacing.three, color: '#666' },
  forgotLink: { marginTop: Spacing.two, alignSelf: 'flex-end' },
  forgotText: { fontSize: 13, color: Brand.green },
  errorText: { marginTop: Spacing.three, color: Brand.danger, fontSize: 13 },
  loginButton: { marginTop: Spacing.four },
  registerLink: { marginTop: Spacing.three, alignItems: 'center', paddingBottom: Spacing.four },
  registerText: { fontSize: 14, color: '#666' },
});
