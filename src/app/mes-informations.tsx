import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { TextField } from '@/components/ui/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { updateProfile } from '@/lib/api/profile';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { useAuth } from '@/providers/auth-provider';

export default function MesInformationsScreen() {
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [email, setEmail] = useState(profile?.contact_email ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!profile) return;
    if (name.trim().length < 2) return setError('Veuillez saisir votre nom complet.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Email invalide (ou laissez le champ vide).');
    setError('');
    setSaving(true);
    try {
      await updateProfile(profile.id, { full_name: name, contact_email: email });
      await refreshProfile();
      Alert.alert('Enregistré', 'Tes informations ont été mises à jour.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Mes informations" />
      {!profile ? (
        <SignInPrompt text="Connecte-toi pour modifier tes informations." />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <TextField label="Nom complet" value={name} onChangeText={setName} autoComplete="name" />
            {profile.phone ? (
              <TextField label="Téléphone (identifiant, non modifiable)" value={formatPhone(profile.phone)} editable={false} style={{ color: '#888' }} />
            ) : null}
            <TextField
              label="Email (facultatif)"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="vous@exemple.com"
            />
            {error ? <ThemedText style={{ marginTop: Spacing.three, color: Brand.danger, fontSize: 13 }}>{error}</ThemedText> : null}
            <PrimaryButton title="Enregistrer" onPress={save} loading={saving} style={{ marginTop: Spacing.four }} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}
