import { useRef, useState } from 'react';
import { Alert, type TextInputInstance } from 'react-native';

import { FormError } from '@/components/ui/form-error';
import { PrimaryButton } from '@/components/ui/primary-button';
import { FormScrollView, Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { changePassword } from '@/lib/api/profile';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

export default function SecuriteScreen() {
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const confirmRef = useRef<TextInputInstance>(null);

  const save = async () => {
    if (saving) return;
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
        <FormScrollView>
          <TextField
            label="Nouveau mot de passe (8 caractères min.)"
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
            value={confirm}
            onChangeText={setConfirm}
            onSubmitEditing={save}
          />
          <FormError message={error} />
          <PrimaryButton title="Modifier le mot de passe" onPress={save} loading={saving} style={{ marginTop: Spacing.four }} />
        </FormScrollView>
      )}
    </Screen>
  );
}
