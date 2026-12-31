import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { Brand, Spacing, TouchTarget } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useProjectSummaries } from '@/hooks/queries';
import { deleteMyAccount } from '@/lib/api/profile';
import { errorMessage } from '@/lib/errors';
import { formatPhone } from '@/lib/phone';
import { useAuth } from '@/providers/auth-provider';
import { formatAmount } from '@/utils/project-math';

type MenuItem = { label: string; icon: (typeof ICON)[keyof typeof ICON]; onPress: () => void; auth?: boolean };

export default function ProfilScreen() {
  const router = useRouter();
  const { session, profile, signOut, refreshProfile } = useAuth();
  const projects = useProjectSummaries();
  const [busy, setBusy] = useState(false);

  const confirmSignOut = () =>
    Alert.alert('Se déconnecter ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', onPress: () => signOut() },
    ]);

  const confirmDelete = () =>
    Alert.alert(
      'Supprimer mon compte ?',
      'Ton compte, tes projets, favoris et crédits restants seront définitivement supprimés. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Continuer',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Dernière confirmation', 'Supprimer définitivement mon compte ?', [
              { text: 'Non', style: 'cancel' },
              {
                text: 'Oui, supprimer',
                style: 'destructive',
                onPress: async () => {
                  setBusy(true);
                  try {
                    await deleteMyAccount();
                    await signOut();
                  } catch (e) {
                    Alert.alert('Suppression impossible', errorMessage(e));
                  } finally {
                    setBusy(false);
                  }
                },
              },
            ]),
        },
      ],
    );

  const items: MenuItem[] = [
    { label: 'Mes crédits', icon: ICON.coin, onPress: () => router.push('/credits') },
    { label: 'Historique des transactions', icon: ICON.history, onPress: () => router.push('/historique'), auth: true },
    { label: 'Mes favoris', icon: ICON.heart, onPress: () => router.push('/favoris'), auth: true },
    { label: 'Mes informations', icon: ICON.person, onPress: () => router.push('/mes-informations'), auth: true },
    { label: 'Sécurité', icon: ICON.shield, onPress: () => router.push('/securite'), auth: true },
    {
      label: 'Aide et support',
      icon: ICON.help,
      onPress: () => Alert.alert('Aide et support', 'Une question sur ton compte, un paiement ou un module ? Contacte l\'équipe Épices Agrotech en indiquant le numéro de téléphone de ton compte.'),
    },
    {
      label: 'À propos',
      icon: ICON.info,
      onPress: () => Alert.alert('À propos', `Épices Agrotech\nVersion ${Constants.expoConfig?.version ?? '1.0.0'}\nApprendre · Produire · Innover`),
    },
  ].filter((i) => !i.auth || session);

  return (
    <Screen tabs>
      <ScreenHeader title="Profil" hideBack />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={projects.isRefetching} onRefresh={() => { void projects.refetch(); void refreshProfile(); }} tintColor={Brand.green} />}>
        <View style={styles.headerCard}>
          <View style={styles.avatar}><SymbolView tintColor={Brand.green} name={ICON.person} size={36} /></View>
          <ThemedText style={styles.name}>{profile?.full_name || (session ? 'Utilisateur' : 'Visiteur')}</ThemedText>
          <ThemedText style={styles.email}>{profile?.phone ? formatPhone(profile.phone) : (profile?.contact_email ?? profile?.email ?? (session ? '' : 'Non connecté'))}</ThemedText>
          {session ? (
            <TouchableOpacity accessibilityRole="button" style={styles.balancePill} onPress={() => router.push('/credits')}>
              <SymbolView tintColor={Brand.green} name={ICON.coin} size={16} />
              <ThemedText style={styles.balanceText}>{profile?.credit_balance ?? '—'} crédits · Acheter</ThemedText>
            </TouchableOpacity>
          ) : (
            <View style={{ width: '100%', gap: Spacing.two }}>
              <PrimaryButton title="Se connecter" onPress={() => router.push('/login')} />
              <GhostButton title="Créer un compte" onPress={() => router.push('/register')} />
            </View>
          )}
        </View>

        {session ? (
          <>
            <ThemedText style={styles.sectionTitle}>Mes projets enregistrés</ThemedText>
            {projects.isLoading ? (
              <Skeleton style={{ height: 72 }} />
            ) : projects.error && !projects.data ? (
              <ErrorState error={projects.error} onRetry={projects.refetch} />
            ) : projects.data?.length ? (
              <View style={{ gap: Spacing.two }}>
                {projects.data.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.projectRow}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    onPress={() => router.navigate({ pathname: '/mes-projets', params: { slug: p.formation_slug } })}>
                    <View style={styles.projectIcon}><SymbolView tintColor={Brand.green} name={ICON.chart} size={18} /></View>
                    <View style={{ flex: 1 }}>
                      <ThemedText style={styles.projectName}>{p.formation_subtitle}</ThemedText>
                      <ThemedText style={styles.projectMeta}>
                        Coût : {formatAmount(p.production_cost)} · Prix de vente : {formatAmount(p.recommended_price)}
                      </ThemedText>
                      {p.quantity_sold !== null ? <ThemedText style={styles.projectMeta}>Quantité vendue : {formatAmount(p.quantity_sold)}</ThemedText> : null}
                    </View>
                    <SymbolView tintColor="#999" name={ICON.chevronRight} size={16} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <EmptyState title="Aucun projet enregistré" text="Va dans Mes projets pour calculer et sauvegarder tes coûts." icon={ICON.chart} />
            )}
          </>
        ) : null}

        <View style={styles.menuList}>
          {items.map((item) => (
            <TouchableOpacity accessibilityRole="button" key={item.label} style={styles.menuRow} activeOpacity={0.7} onPress={item.onPress}>
              <View style={styles.menuIcon}><SymbolView tintColor={Brand.green} name={item.icon} size={18} /></View>
              <ThemedText style={styles.menuLabel}>{item.label}</ThemedText>
              <SymbolView tintColor="#999" name={ICON.chevronRight} size={16} />
            </TouchableOpacity>
          ))}
        </View>

        {session ? (
          <>
            <TouchableOpacity accessibilityRole="button" style={styles.logoutRow} activeOpacity={0.7} onPress={confirmSignOut}>
              <SymbolView tintColor={Brand.danger} name={ICON.logout} size={18} />
              <ThemedText style={styles.logoutLabel}>Se déconnecter</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.logoutRow} activeOpacity={0.7} onPress={confirmDelete} disabled={busy}>
              <SymbolView tintColor={Brand.danger} name={ICON.trash} size={18} />
              <ThemedText style={styles.logoutLabel}>Supprimer mon compte</ThemedText>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: Spacing.two, paddingBottom: Spacing.four, gap: Spacing.two },
  headerCard: { backgroundColor: Brand.greenSoft, borderRadius: 18, padding: Spacing.four, alignItems: 'center', gap: Spacing.one },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
  name: { fontSize: 20, lineHeight: 26, textAlign: 'center', fontWeight: '700', color: '#111' },
  email: { color: '#666', marginBottom: Spacing.two },
  balancePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 24, minHeight: TouchTarget, paddingHorizontal: Spacing.three },
  balanceText: { color: Brand.green, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111', marginTop: Spacing.three },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three },
  projectIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  projectName: { fontWeight: '700', color: '#111' },
  projectMeta: { fontSize: 12, color: '#666', marginTop: 2 },
  menuList: { marginTop: Spacing.three, gap: Spacing.two },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three },
  menuIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111' },
  logoutRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, justifyContent: 'center', padding: Spacing.three },
  logoutLabel: { color: Brand.danger, fontWeight: '700' },
});
