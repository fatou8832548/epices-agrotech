import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { TextField } from '@/components/ui/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { changePassword } from '@/lib/api/profile';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

export default function SecuriteScreen() {
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères.');
    if (password !== confirm) return setError('Les mots de passe ne correspondent pas.');
    setError('');
    setSaving(true);
    try {
      await changePassword(password);
      setPassword('');
      setConfirm('');
      Alert.alert('Mot de passe modifié', 'Ton mot de passe a été mis à jour.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Sécurité" subtitle="Changer le mot de passe" />
      {!session ? (
        <SignInPrompt text="Connecte-toi pour modifier ton mot de passe." />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <TextField label="Nouveau mot de passe (8 caractères min.)" password value={password} onChangeText={setPassword} />
            <TextField label="Confirmer le mot de passe" password value={confirm} onChangeText={setConfirm} onSubmitEditing={save} />
            {error ? <ThemedText style={{ marginTop: Spacing.three, color: Brand.danger, fontSize: 13 }}>{error}</ThemedText> : null}
            <PrimaryButton title="Modifier le mot de passe" onPress={save} loading={saving} style={{ marginTop: Spacing.four }} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}
