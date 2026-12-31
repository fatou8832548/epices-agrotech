import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, RefreshControl, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { FormScrollView, Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { Brand, Spacing, TouchTarget } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useCreditSettings, usePendingPurchases, useRefreshAfterCredits } from '@/hooks/queries';
import { cancelPurchase, getPurchase, getWaveLink, setPurchaseReference, startWavePurchase } from '@/lib/api/credits';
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
  const [busyPurchase, setBusyPurchase] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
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

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([pending.refetch(), settings.refetch(), refreshCredits()]);
    setRefreshing(false);
  };

  // Une demande qui quitte la liste « en attente » a été confirmée ou refusée : on vérifie avant de l'annoncer.
  const pendingList = pending.data;
  useEffect(() => {
    if (!pendingList) return;
    const ids = pendingList.map((p) => p.id);
    const prev = previousIds.current;
    previousIds.current = ids;
    const gone = prev?.filter((id) => !ids.includes(id)) ?? [];
    if (!gone.length) return;
    void refreshCredits();
    Promise.all(gone.map(getPurchase))
      .then((purchases) => {
        if (purchases.some((p) => p?.validated)) setConfirmedBanner('Paiement confirmé : tes crédits ont été ajoutés.');
      })
      .catch(() => {
        /* réseau faible : le solde rafraîchi fait foi */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingList]);

  const rate = settings.data?.credit_value_fcfa;
  const customValue = parseInt(custom, 10);
  const credits = custom.trim() ? (Number.isFinite(customValue) ? customValue : 0) : selected ?? 0;
  const validCredits = credits >= 1 && credits <= 100000;

  const startPayment = async () => {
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
  };

  const pay = async () => {
    if (!rate || !validCredits || busy) return;
    let purchases = pendingList;
    if (!purchases) {
      setBusy(true);
      purchases = (await pending.refetch()).data;
      setBusy(false);
    }
    // Sans la liste des demandes en cours, impossible d'exclure un double paiement.
    if (!purchases) {
      Alert.alert('Paiement impossible', 'Tes paiements en attente n\'ont pas pu être vérifiés. Vérifie ta connexion, puis réessaie.');
      return;
    }
    const amount = credits * rate;
    const waiting = purchases.find((p) => p.credits === credits && p.amount_fcfa === amount);
    if (waiting) {
      Alert.alert(
        'Paiement déjà en attente',
        `Tu as déjà une demande pour ${credits} crédits (${fcfa(amount)}). Si tu l'as payée, attends sa confirmation : ne paie pas deux fois.`,
        [
          { text: 'Fermer', style: 'cancel' },
          { text: 'Nouvelle demande', onPress: () => void startPayment() },
          { text: 'Reprendre ce paiement', onPress: () => void resume(waiting) },
        ],
      );
      return;
    }
    Alert.alert(
      'Récapitulatif',
      `${credits} crédits\nMontant à payer : ${fcfa(amount)}\nPaiement par Wave.\n\nLes crédits sont ajoutés dès que Wave confirme le paiement.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Payer avec Wave', onPress: () => void startPayment() },
      ],
    );
  };

  const resume = async (p: CreditPurchase) => {
    if (busyPurchase) return;
    setBusyPurchase(p.id);
    try {
      await openWave((await getWaveLink(p.id)).url);
    } catch (e) {
      Alert.alert('Paiement impossible', errorMessage(e));
    } finally {
      setBusyPurchase(null);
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

  const [refFor, setRefFor] = useState<string | null>(null);
  const [refText, setRefText] = useState('');
  const saveReference = async () => {
    if (!refFor || busyPurchase) return;
    if (refText.trim().length < 4) {
      Alert.alert('Référence trop courte', 'Recopie la référence de transaction reçue par SMS ou affichée dans Wave.');
      return;
    }
    setBusyPurchase(refFor);
    try {
      await setPurchaseReference(refFor, refText);
      setRefFor(null);
      setRefText('');
      await pending.refetch();
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setBusyPurchase(null);
    }
  };

  if (!session) {
    return (
      <Screen>
        <ScreenHeader title="Mes crédits" />
        <View style={{ marginTop: Spacing.two }}>
          <SignInPrompt text="Crée un compte ou connecte-toi pour acheter des crédits et débloquer les modules payants." />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Mes crédits" />
      <FormScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Brand.green} colors={[Brand.green]} />}>
        <View style={styles.balanceCard}>
          <ThemedText style={styles.balanceLabel}>Solde actuel</ThemedText>
          <ThemedText style={styles.balanceValue}>{profile?.credit_balance ?? '—'}</ThemedText>
          <ThemedText style={styles.balanceUnit}>crédits</ThemedText>
          {rate ? <ThemedText style={styles.rate}>1 crédit = {fcfa(rate)}</ThemedText> : null}
        </View>

        {confirmedBanner ? (
          <Animated.View entering={FadeInDown} style={styles.successBanner} accessibilityLiveRegion="polite">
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
                    <TextInput autoFocus accessibilityLabel="Référence de transaction Wave" style={styles.input} placeholder="Référence reçue par SMS ou dans Wave" placeholderTextColor="#707070" value={refText} onChangeText={setRefText} autoCapitalize="characters" />
                    <PrimaryButton title="Envoyer la référence" onPress={saveReference} loading={busyPurchase === p.id} />
                    <GhostButton title="Fermer" onPress={() => { setRefFor(null); setRefText(''); }} />
                  </View>
                ) : (
                  <View style={styles.pendingActions}>
                    <TouchableOpacity style={styles.actionButton} disabled={!!busyPurchase} accessibilityRole="button" onPress={() => resume(p)}><ThemedText style={styles.action}>Payer</ThemedText></TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton} disabled={!!busyPurchase} accessibilityRole="button" onPress={() => { setRefText(p.payment_reference ?? ''); setRefFor(p.id); }}><ThemedText style={styles.action}>J'ai payé</ThemedText></TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton} disabled={!!busyPurchase} accessibilityRole="button" onPress={() => cancel(p)}><ThemedText style={[styles.action, { color: Brand.danger }]}>Annuler</ThemedText></TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : null}

        <ThemedText style={styles.sectionTitle}>Acheter des crédits</ThemedText>
        {settings.isLoading ? (
          <Skeleton style={{ height: 160 }} />
        ) : settings.error && !rate ? (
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
                      accessibilityRole="button"
                      accessibilityLabel={`${n} crédits, ${fcfa(n * rate)}`}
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
              accessibilityLabel="Autre montant en crédits"
              placeholder="Ex. 15"
              placeholderTextColor="#707070"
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

            <PrimaryButton title="Payer avec Wave" color={Brand.wave} textColor={Brand.onWave} onPress={pay} disabled={!validCredits} loading={busy} />
            <ThemedText style={styles.help}>
              Tu es redirigé vers Wave pour payer. Le solde est mis à jour automatiquement après confirmation du paiement.
            </ThemedText>
          </>
        ) : null}

        <GhostButton title="Historique des transactions" icon={ICON.history} onPress={() => router.push('/historique')} style={{ marginTop: Spacing.three }} />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: Spacing.two, paddingBottom: Spacing.five, gap: Spacing.three },
  balanceCard: { backgroundColor: Brand.green, borderRadius: 20, padding: Spacing.four, alignItems: 'center' },
  balanceLabel: { color: '#ffffff', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 52, fontWeight: '800', lineHeight: 60 },
  balanceUnit: { color: '#ffffff', fontSize: 14 },
  rate: { color: '#fff', fontSize: 12, marginTop: Spacing.two, opacity: 0.9 },
  successBanner: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center', backgroundColor: Brand.greenSoft, borderRadius: 12, padding: Spacing.three },
  successText: { flex: 1, color: Brand.green, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111', marginTop: Spacing.two },
  pendingCard: { backgroundColor: '#fff8e5', borderRadius: 14, padding: Spacing.three, gap: Spacing.one + 2 },
  pendingTitle: { fontWeight: '700', color: '#7a5200' },
  pendingText: { fontSize: 12, color: '#7a5200', lineHeight: 17 },
  pendingActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actionButton: { minHeight: TouchTarget, minWidth: TouchTarget, justifyContent: 'center', paddingRight: Spacing.two },
  action: { color: Brand.green, fontWeight: '700' },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  packWrap: { width: '31%', flexGrow: 1 },
  pack: { backgroundColor: '#f5f6f8', borderRadius: 14, paddingVertical: Spacing.three, alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
  packActive: { borderColor: Brand.green, backgroundColor: Brand.greenSoft },
  packCredits: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: '#111' },
  packUnit: { fontSize: 11, color: '#666' },
  packPrice: { fontSize: 12, fontWeight: '700', color: '#333', marginTop: 4 },
  fieldLabel: { fontSize: 13, color: '#666', marginBottom: -Spacing.one },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#8a8a8a', borderRadius: 10, minHeight: TouchTarget, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, fontSize: 16, color: '#111' },
  recap: { backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between' },
  recapLabel: { color: '#666' },
  recapValue: { fontWeight: '800', color: '#111' },
  help: { color: '#666', fontSize: 12, textAlign: 'center', lineHeight: 17 },
});
