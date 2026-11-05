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

  const handleRegister = async () => {
    if (fullName.trim().length < 2) return setError('Veuillez saisir votre nom complet.');
    if (!normalizePhone(phone)) return setError('Veuillez saisir un numéro de téléphone valide.');
    if (email.trim() && !isValidEmail(email)) return setError('Cet email semble invalide (ou laissez le champ vide).');
    if (password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères.');
    if (password !== confirmPassword) return setError('Les mots de passe ne correspondent pas.');
    setError('');
    setLoading(true);
    try {
      await signUp(fullName, phone, password, email.trim() || undefined);
      router.replace('/home');
    } catch (e) {
      setError(errorMessage(e, 'Inscription impossible. Réessaie.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Créer un compte" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <ThemedText style={styles.subtitle}>Rejoignez Épices Agrotech pour suivre vos formations et vos projets</ThemedText>

          <TextField label="Nom complet" placeholder="Prénom Nom" autoComplete="name" value={fullName} onChangeText={setFullName} />
          <TextField
            label="Numéro de téléphone"
            placeholder="77 123 45 67"
            autoComplete="tel"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <TextField
            label="Email (facultatif)"
            placeholder="vous@exemple.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextField label="Mot de passe (8 caractères min.)" placeholder="••••••••" password value={password} onChangeText={setPassword} />
          <TextField
            label="Confirmer le mot de passe"
            placeholder="••••••••"
            password
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            onSubmitEditing={handleRegister}
          />

          {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}

          <PrimaryButton title="Créer mon compte" onPress={handleRegister} loading={loading} style={styles.button} />

          <TouchableOpacity style={styles.link} onPress={() => router.replace('/login')}>
            <ThemedText style={styles.linkText}>Déjà un compte ? Se connecter</ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { marginTop: Spacing.three, color: '#666' },
  errorText: { marginTop: Spacing.three, color: Brand.danger, fontSize: 13 },
  button: { marginTop: Spacing.four },
  link: { marginTop: Spacing.three, alignItems: 'center', paddingBottom: Spacing.four },
  linkText: { fontSize: 14, color: '#666' },
});
