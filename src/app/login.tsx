import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, type TextInputInstance, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FormError } from '@/components/ui/form-error';
import { PrimaryButton } from '@/components/ui/primary-button';
import { FormScrollView, Screen, ScreenHeader } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { Brand, Spacing, TouchTarget } from '@/constants/theme';
import { errorMessage } from '@/lib/errors';
import { normalizePhone } from '@/lib/phone';
import { useAuth } from '@/providers/auth-provider';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  // Le pavé numérique n'a pas de « @ » : les comptes par email ont leur propre mode de saisie.
  const [withEmail, setWithEmail] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef<TextInputInstance>(null);

  const switchMode = () => {
    setWithEmail((v) => !v);
    setIdentifier('');
    setError('');
  };

  const handleLogin = async () => {
    if (loading) return;
    if (withEmail ? !identifier.includes('@') : !normalizePhone(identifier)) {
      return setError(withEmail ? 'Saisis un email valide.' : 'Saisis un numéro de téléphone valide.');
    }
    if (!password) return setError('Saisis ton mot de passe.');
    setError('');
    setLoading(true);
    try {
      await signIn(identifier, password);
      // Retour à l'écran d'où vient la demande de connexion (formation, produit, crédits…).
      if (router.canGoBack()) router.back();
      else router.replace('/home');
    } catch (e) {
      setError(errorMessage(e, 'Connexion impossible. Réessaie.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Se connecter" />
      <FormScrollView>
        <ThemedText style={styles.subtitle}>Connecte-toi pour accéder à tes formations et à tes projets.</ThemedText>

        <TextField
          key={withEmail ? 'email' : 'phone'}
          label={withEmail ? 'Email' : 'Numéro de téléphone'}
          placeholder={withEmail ? 'nom@exemple.com' : '77 123 45 67'}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={withEmail ? 'email' : 'tel'}
          keyboardType={withEmail ? 'email-address' : 'phone-pad'}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          value={identifier}
          onChangeText={setIdentifier}
        />
        <TextField
          ref={passwordRef}
          label="Mot de passe"
          password
          autoComplete="current-password"
          returnKeyType="go"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={handleLogin}
        />

        <TouchableOpacity style={styles.forgotLink} onPress={() => router.push('/forgot-password')} accessibilityRole="link">
          <ThemedText style={styles.forgotText}>Mot de passe oublié ?</ThemedText>
        </TouchableOpacity>

        <FormError message={error} />

        <PrimaryButton title="Se connecter" onPress={handleLogin} loading={loading} style={styles.loginButton} />

        <TouchableOpacity style={styles.link} onPress={() => router.replace('/register')} accessibilityRole="link">
          <ThemedText style={styles.linkText}>
            Pas de compte ? <ThemedText style={styles.linkStrong}>Créer un compte</ThemedText>
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.link} onPress={switchMode} accessibilityRole="button">
          <ThemedText style={styles.linkText}>{withEmail ? 'Utiliser mon numéro de téléphone' : 'Utiliser un email'}</ThemedText>
        </TouchableOpacity>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { marginTop: Spacing.two, color: '#666' },
  forgotLink: { minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-end' },
  forgotText: { fontSize: 14, lineHeight: 20, color: Brand.green },
  loginButton: { marginTop: Spacing.three },
  link: { minHeight: TouchTarget, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.one },
  linkText: { fontSize: 14, lineHeight: 20, color: '#666', textAlign: 'center' },
  linkStrong: { fontSize: 14, lineHeight: 20, color: Brand.green, fontWeight: '700' },
});
