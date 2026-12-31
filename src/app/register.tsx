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

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const handleRegister = async () => {
    if (loading) return;
    if (fullName.trim().length < 2) return setError('Saisis ton nom complet.');
    if (!normalizePhone(phone)) return setError('Saisis un numéro de téléphone valide.');
    if (email.trim() && !isValidEmail(email)) return setError('Cet email semble invalide (tu peux aussi laisser le champ vide).');
    if (password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères.');
    if (password !== confirmPassword) return setError('Les mots de passe ne correspondent pas.');
    setError('');
    setLoading(true);
    try {
      await signUp(fullName, phone, password, email.trim() || undefined);
      if (router.canGoBack()) router.back();
      else router.replace('/home');
    } catch (e) {
      setError(errorMessage(e, 'Inscription impossible. Réessaie.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Créer un compte" />
      <FormScrollView>
        <ThemedText style={styles.subtitle}>Rejoins Épices Agrotech pour suivre tes formations et tes projets.</ThemedText>

        <TextField
          label="Nom complet"
          placeholder="Prénom Nom"
          autoComplete="name"
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
          value={fullName}
          onChangeText={setFullName}
        />
        <TextField
          ref={phoneRef}
          label="Numéro de téléphone"
          placeholder="77 123 45 67"
          autoComplete="tel"
          keyboardType="phone-pad"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          value={phone}
          onChangeText={setPhone}
        />
        <TextField
          ref={emailRef}
          label="Email (facultatif)"
          placeholder="nom@exemple.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          value={email}
          onChangeText={setEmail}
        />
        <TextField
          ref={passwordRef}
          label="Mot de passe (8 caractères min.)"
          password
          autoComplete="new-password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirmRef.current?.focus()}
          value={password}
          onChangeText={setPassword}
        />
        <TextField
          ref={confirmRef}
          label="Confirmer le mot de passe"
          password
          autoComplete="new-password"
          returnKeyType="done"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          onSubmitEditing={handleRegister}
        />

        <FormError message={error} />

        <PrimaryButton title="Créer mon compte" onPress={handleRegister} loading={loading} style={styles.button} />

        <TouchableOpacity style={styles.link} onPress={() => router.replace('/login')} accessibilityRole="link">
          <ThemedText style={styles.linkText}>
            Déjà un compte ? <ThemedText style={styles.linkStrong}>Se connecter</ThemedText>
          </ThemedText>
        </TouchableOpacity>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { marginTop: Spacing.two, color: '#666' },
  button: { marginTop: Spacing.four },
  link: { minHeight: TouchTarget, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.one },
  linkText: { fontSize: 14, lineHeight: 20, color: '#666', textAlign: 'center' },
  linkStrong: { fontSize: 14, lineHeight: 20, color: Brand.green, fontWeight: '700' },
});
