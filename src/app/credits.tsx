import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useCreditSettings, usePendingPurchases, useRefreshAfterCredits } from '@/hooks/queries';
import { cancelPurchase, getWaveLink, setPurchaseReference, startWavePurchase } from '@/lib/api/credits';
import type { CreditPurchase } from '@/lib/api/types';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/providers/auth-provider';

const PACKS = [5, 10, 25, 50, 100];
const fcfa = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`;

async function openWave(url: string) {
  if (Platform.OS === 'web') {
    window.open(url, '_blank');
    return;
  }
  // Lien universel Wave : ouvre l'app Wave si installée, sinon la page de paiement Wave.
  await Linking.openURL(url);
}

export default function CreditsScreen() {
  const router = useRouter();
  const { session, profile } = useAuth();
  const refreshCredits = useRefreshAfterCredits();
  const settings = useCreditSettings();
  const [focused, setFocused] = useState(true);
  // Interroge le serveur tant qu'un paiement attend sa confirmation (webhook ou validation admin).
  const pending = usePendingPurchases(focused ? 6000 : false);
  const [selected, setSelected] = useState<number | null>(10);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmedBanner, setConfirmedBanner] = useState<string | null>(null);
  const previousIds = useRef<string[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      void pending.refetch();
      void refreshCredits();
      return () => setFocused(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  // Une demande qui quitte la liste « en attente » = paiement confirmé côté serveur.
  const pendingList = pending.data;
  useEffect(() => {
    if (!pendingList) return;
    const ids = pendingList.map((p) => p.id);
    const prev = previousIds.current;
    previousIds.current = ids;
    if (prev && prev.some((id) => !ids.includes(id))) {
      void refreshCredits();
      setConfirmedBanner('Paiement confirmé : tes crédits ont été ajoutés.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingList]);

  const rate = settings.data?.credit_value_fcfa;
  const customValue = parseInt(custom, 10);
  const credits = custom.trim() ? (Number.isFinite(customValue) ? customValue : 0) : selected ?? 0;
  const validCredits = credits >= 1 && credits <= 100000;

  const pay = () => {
    if (!rate || !validCredits) return;
    Alert.alert(
      'Récapitulatif',
      `${credits} crédits\nMontant à payer : ${fcfa(credits * rate)}\nPaiement par Wave.\n\nLes crédits sont ajoutés dès que Wave confirme le paiement.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Payer avec Wave',
          onPress: async () => {
            setBusy(true);
            try {
              const { url } = await startWavePurchase(credits);
              await pending.refetch();
              await openWave(url);
            } catch (e) {
              Alert.alert('Paiement impossible', errorMessage(e));
              void pending.refetch();
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const resume = async (p: CreditPurchase) => {
    try {
      await openWave((await getWaveLink(p.id)).url);
    } catch (e) {
      Alert.alert('Paiement impossible', errorMessage(e));
    }
  };

  const cancel = (p: CreditPurchase) =>
    Alert.alert('Annuler cette demande ?', `${p.credits} crédits · ${fcfa(p.amount_fcfa)}\nSi tu as déjà payé, n'annule pas : contacte le support.`, [
      { text: 'Garder', style: 'cancel' },
      {
        text: 'Annuler la demande',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelPurchase(p.id);
            previousIds.current = (previousIds.current ?? []).filter((id) => id !== p.id);
            await pending.refetch();
          } catch (e) {
            Alert.alert('Erreur', errorMessage(e));
          }
        },
      },
    ]);

  const sendReference = (p: CreditPurchase) => {
    if (Platform.OS === 'ios') {
      Alert.prompt('Référence Wave', 'Saisis la référence de la transaction (reçue par SMS / dans Wave).', async (text) => {
        try {
          await setPurchaseReference(p.id, text ?? '');
          await pending.refetch();
        } catch (e) {
          Alert.alert('Erreur', errorMessage(e));
        }
      });
    } else {
      setRefFor(p.id);
    }
  };
  const [refFor, setRefFor] = useState<string | null>(null);
  const [refText, setRefText] = useState('');
  const saveReference = async () => {
    if (!refFor) return;
    try {
      await setPurchaseReference(refFor, refText);
      setRefFor(null);
      setRefText('');
      await pending.refetch();
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    }
  };

  if (!session) {
    return (
      <Screen>
        <ScreenHeader title="Mes crédits" />
        <View style={{ marginTop: Spacing.four }}>
          <SignInPrompt text="Crée un compte ou connecte-toi pour acheter des crédits et débloquer les modules payants." />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Mes crédits" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={pending.isRefetching} onRefresh={() => { void pending.refetch(); void refreshCredits(); }} tintColor={Brand.green} />}>
        <View style={styles.balanceCard}>
          <ThemedText style={styles.balanceLabel}>Solde actuel</ThemedText>
          <ThemedText style={styles.balanceValue}>{profile?.credit_balance ?? '—'}</ThemedText>
          <ThemedText style={styles.balanceUnit}>crédits</ThemedText>
          {rate ? <ThemedText style={styles.rate}>1 crédit = {fcfa(rate)}</ThemedText> : null}
        </View>

        {confirmedBanner ? (
          <Animated.View entering={FadeInDown} style={styles.successBanner}>
            <SymbolView tintColor={Brand.green} name={ICON.check} size={18} />
            <ThemedText style={styles.successText}>{confirmedBanner}</ThemedText>
          </Animated.View>
        ) : null}

        {pendingList?.length ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText style={styles.sectionTitle}>Paiements en attente</ThemedText>
            {pendingList.map((p) => (
              <View key={p.id} style={styles.pendingCard}>
                <ThemedText style={styles.pendingTitle}>{p.credits} crédits · {fcfa(p.amount_fcfa)}</ThemedText>
                <ThemedText style={styles.pendingText}>
                  En attente de confirmation par Wave. Tes crédits seront ajoutés automatiquement une fois le paiement vérifié par le serveur
                  (revenir dans l'app ne suffit pas).
                </ThemedText>
                {p.payment_reference ? <ThemedText style={styles.pendingText}>Référence : {p.payment_reference}</ThemedText> : null}
                {refFor === p.id ? (
                  <View style={{ gap: Spacing.two }}>
                    <TextInput style={styles.input} placeholder="Référence de transaction Wave" placeholderTextColor="#999" value={refText} onChangeText={setRefText} autoCapitalize="characters" />
                    <PrimaryButton title="Envoyer la référence" onPress={saveReference} />
                  </View>
                ) : (
                  <View style={styles.pendingActions}>
                    <TouchableOpacity onPress={() => resume(p)}><ThemedText style={styles.action}>Payer</ThemedText></TouchableOpacity>
                    <TouchableOpacity onPress={() => sendReference(p)}><ThemedText style={styles.action}>J'ai payé</ThemedText></TouchableOpacity>
                    <TouchableOpacity onPress={() => cancel(p)}><ThemedText style={[styles.action, { color: Brand.danger }]}>Annuler</ThemedText></TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : null}

        <ThemedText style={styles.sectionTitle}>Acheter des crédits</ThemedText>
        {settings.isLoading ? (
          <Skeleton style={{ height: 160 }} />
        ) : settings.error ? (
          <ErrorState error={settings.error} onRetry={settings.refetch} />
        ) : rate ? (
          <>
            <View style={styles.packs}>
              {PACKS.map((n, i) => {
                const active = !custom.trim() && selected === n;
                return (
                  <Animated.View key={n} entering={FadeInDown.delay(i * 40)} style={styles.packWrap}>
                    <TouchableOpacity
                      style={[styles.pack, active && styles.packActive]}
                      onPress={() => { setSelected(n); setCustom(''); }}
                      accessibilityState={{ selected: active }}>
                      <ThemedText style={[styles.packCredits, active && { color: Brand.green }]}>{n}</ThemedText>
                      <ThemedText style={styles.packUnit}>crédits</ThemedText>
                      <ThemedText style={styles.packPrice}>{fcfa(n * rate)}</ThemedText>
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
            <ThemedText style={styles.fieldLabel}>Ou un autre montant (en crédits)</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="Ex. 15"
              placeholderTextColor="#999"
              keyboardType="number-pad"
              value={custom}
              onChangeText={(t) => setCustom(t.replace(/[^0-9]/g, ''))}
            />

            <View style={styles.recap}>
              <View style={styles.recapRow}>
                <ThemedText style={styles.recapLabel}>Crédits</ThemedText>
                <ThemedText style={styles.recapValue}>{validCredits ? credits : '—'}</ThemedText>
              </View>
              <View style={styles.recapRow}>
                <ThemedText style={styles.recapLabel}>Montant à payer</ThemedText>
                <ThemedText style={styles.recapValue}>{validCredits ? fcfa(credits * rate) : '—'}</ThemedText>
              </View>
            </View>

            <PrimaryButton title="Payer avec Wave" color={Brand.wave} onPress={pay} disabled={!validCredits} loading={busy} />
            <ThemedText style={styles.help}>
              Tu es redirigé vers Wave pour payer. Le solde est mis à jour automatiquement après confirmation du paiement.
            </ThemedText>
          </>
        ) : null}

        <GhostButton title="Historique des transactions" icon={ICON.history} onPress={() => router.push('/historique')} style={{ marginTop: Spacing.three }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: Spacing.two, paddingBottom: Spacing.six, gap: Spacing.three },
  balanceCard: { backgroundColor: Brand.green, borderRadius: 20, padding: Spacing.four, alignItems: 'center' },
  balanceLabel: { color: '#d7efda', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 52, fontWeight: '800', lineHeight: 60 },
  balanceUnit: { color: '#d7efda', fontSize: 14 },
  rate: { color: '#fff', fontSize: 12, marginTop: Spacing.two, opacity: 0.9 },
  successBanner: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center', backgroundColor: Brand.greenSoft, borderRadius: 12, padding: Spacing.three },
  successText: { flex: 1, color: Brand.green, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111', marginTop: Spacing.two },
  pendingCard: { backgroundColor: '#fff8e5', borderRadius: 14, padding: Spacing.three, gap: Spacing.one + 2 },
  pendingTitle: { fontWeight: '700', color: '#7a5200' },
  pendingText: { fontSize: 12, color: '#7a5200', lineHeight: 17 },
  pendingActions: { flexDirection: 'row', gap: Spacing.four, marginTop: Spacing.one },
  action: { color: Brand.green, fontWeight: '700' },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  packWrap: { width: '31%', flexGrow: 1 },
  pack: { backgroundColor: '#f5f6f8', borderRadius: 14, paddingVertical: Spacing.three, alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
  packActive: { borderColor: Brand.green, backgroundColor: Brand.greenSoft },
  packCredits: { fontSize: 24, fontWeight: '800', color: '#111' },
  packUnit: { fontSize: 11, color: '#666' },
  packPrice: { fontSize: 12, fontWeight: '700', color: '#333', marginTop: 4 },
  fieldLabel: { fontSize: 13, color: '#666', marginBottom: -Spacing.one },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, fontSize: 15, color: '#111' },
  recap: { backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between' },
  recapLabel: { color: '#666' },
  recapValue: { fontWeight: '800', color: '#111' },
  help: { color: '#666', fontSize: 12, textAlign: 'center', lineHeight: 17 },
});
