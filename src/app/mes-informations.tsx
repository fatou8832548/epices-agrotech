import { useState } from 'react';
import { Alert } from 'react-native';

import { FormError } from '@/components/ui/form-error';
import { PrimaryButton } from '@/components/ui/primary-button';
import { FormScrollView, Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { ProfileUnavailable } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { updateProfile } from '@/lib/api/profile';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { type Profile, useAuth } from '@/providers/auth-provider';

function ProfileForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth();
  const [name, setName] = useState(profile.full_name ?? '');
  const [email, setEmail] = useState(profile.contact_email ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (name.trim().length < 2) return setError('Saisis ton nom complet.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Email invalide (tu peux aussi laisser le champ vide).');
    }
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
    <FormScrollView>
      <TextField label="Nom complet" value={name} onChangeText={setName} autoComplete="name" autoCapitalize="words" />
      {profile.phone ? (
        <TextField label="Téléphone (identifiant, non modifiable)" value={formatPhone(profile.phone)} editable={false} />
      ) : null}
      <TextField
        label="Email (facultatif)"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        placeholder="nom@exemple.com"
      />
      <FormError message={error} />
      <PrimaryButton title="Enregistrer" onPress={save} loading={saving} style={{ marginTop: Spacing.four }} />
    </FormScrollView>
  );
}

export default function MesInformationsScreen() {
  const { session, profile } = useAuth();
  return (
    <Screen>
      <ScreenHeader title="Mes informations" />
      {profile ? (
        <ProfileForm key={profile.id} profile={profile} />
      ) : session ? (
        <ProfileUnavailable />
      ) : (
        <SignInPrompt text="Connecte-toi pour modifier tes informations." />
      )}
    </Screen>
  );
}
