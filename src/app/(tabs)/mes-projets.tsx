import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { CreditChip } from '@/components/credit-chip';
import { ThemedText } from '@/components/themed-text';
import { GhostButton } from '@/components/ui/ghost-button';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Brand, Spacing } from '@/constants/theme';
import { CHANNEL_ICONS, ICON } from '@/constants/icons';
import { useFormation, useFormations, useProject, useProjectAccess, useRefreshAfterCredits } from '@/hooks/queries';
import { unlockFormation } from '@/lib/api/formations';
import { newInput, saveProject } from '@/lib/api/projects';
import type { ProjectInput } from '@/lib/api/types';
import { errorMessage } from '@/lib/errors';
import { keys } from '@/lib/query-client';
import { useAuth } from '@/providers/auth-provider';
import { computeProjectTotals, formatAmount, toNumber } from '@/utils/project-math';

const TABS = ['Coûts', 'Commercialisation'] as const;

export default function MesProjetsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { session, profile } = useAuth();
  const refreshCredits = useRefreshAfterCredits();
  const formations = useFormations();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('Coûts');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [inputs, setInputs] = useState<ProjectInput[]>([newInput()]);
  const [quantityObtained, setQuantityObtained] = useState('');
  const [margin, setMargin] = useState('1.5');
  const [quantitySold, setQuantitySold] = useState('');
  const [showSold, setShowSold] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const slug = selectedSlug ?? formations.data?.[0]?.slug ?? null;
  const formationItem = formations.data?.find((f) => f.slug === slug);
  const formation = useFormation(slug ?? undefined);
  const access = useProjectAccess(formationItem?.id);
  const project = useProject(slug ?? undefined);
  const price = formationItem?.price_credits ?? 0;
  const locked = price > 0 && access.data === false;

  // Charge le projet enregistré (ou un formulaire vide) quand la formation ou les données changent.
  useEffect(() => {
    setShowSold(false);
    const saved = project.data;
    if (saved) {
      setInputs(saved.inputs);
      setQuantityObtained(saved.quantityObtained);
      setMargin(saved.margin);
      setQuantitySold(saved.quantitySold);
    } else if (!project.isLoading) {
      setInputs([newInput()]);
      setQuantityObtained('');
      setMargin('1.5');
      setQuantitySold('');
    }
  }, [project.data, project.isLoading, slug]);

  const updateInput = (id: string, patch: Partial<ProjectInput>) => setInputs((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const removeInput = (id: string) => setInputs((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));

  const totals = useMemo(() => computeProjectTotals({ inputs, quantityObtained, margin }), [inputs, quantityObtained, margin]);

  const persist = async (withSold: boolean) => {
    if (!slug) return;
    setSaving(true);
    try {
      await saveProject(slug, { inputs, quantityObtained, margin, quantitySold: withSold ? quantitySold : '' });
      await Promise.all([qc.invalidateQueries({ queryKey: keys.projects }), qc.invalidateQueries({ queryKey: keys.project(slug) })]);
      if (withSold) {
        setShowSold(false);
        Alert.alert('Enregistré', 'La quantité vendue a été sauvegardée.');
      } else {
        setShowSold(true);
        Alert.alert('Enregistré', 'Les coûts de ce produit ont été sauvegardés. Retrouve-les dans ton Profil.');
      }
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const promptUnlock = () => {
    if (!formationItem || !profile) return;
    if (profile.credit_balance < price) {
      Alert.alert('Crédits insuffisants', `Ce projet coûte ${price} crédits, ton solde est de ${profile.credit_balance}.`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Acheter des crédits', onPress: () => router.push('/credits') },
      ]);
      return;
    }
    Alert.alert('Débloquer ce projet ?', `« ${formationItem.subtitle} » coûte ${price} crédits.\nSolde après achat : ${profile.credit_balance - price}.`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: `Débloquer (${price})`,
        onPress: async () => {
          setUnlocking(true);
          try {
            await unlockFormation(formationItem.id);
            await refreshCredits();
          } catch (e) {
            Alert.alert('Déblocage impossible', errorMessage(e));
          } finally {
            setUnlocking(false);
          }
        },
      },
    ]);
  };

  return (
    <Screen tabs>
      <ScreenHeader title="Mes projets" subtitle="Coût de production et prix de vente recommandé" hideBack right={<CreditChip />} />

      {!session ? (
        <View style={{ marginTop: Spacing.three }}>
          <SignInPrompt text="Connecte-toi pour calculer et enregistrer tes coûts de production, et les retrouver sur tous tes appareils." />
        </View>
      ) : formations.isLoading ? (
        <ListSkeleton rows={3} />
      ) : formations.error ? (
        <ErrorState error={formations.error} onRetry={formations.refetch} />
      ) : !formations.data?.length ? (
        <EmptyState title="Aucune formation" text="Les projets sont liés aux formations, qui arrivent bientôt." />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.picker} contentContainerStyle={{ gap: Spacing.two, paddingRight: Spacing.three }}>
            {formations.data.map((f) => (
              <TouchableOpacity key={f.slug} onPress={() => setSelectedSlug(f.slug)} style={[styles.chip, slug === f.slug && styles.chipActive]}>
                <ThemedText style={[styles.chipLabel, slug === f.slug && styles.chipLabelActive]}>{f.subtitle}</ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.tabsRow}>
            {TABS.map((tab) => (
              <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={styles.tabItem}>
                <ThemedText style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>{tab}</ThemedText>
                {activeTab === tab ? <View style={styles.tabIndicator} /> : null}
              </TouchableOpacity>
            ))}
          </View>

          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {activeTab === 'Coûts' ? (
                access.isLoading || project.isLoading ? (
                  <ListSkeleton rows={3} height={120} />
                ) : project.error || access.error ? (
                  <ErrorState error={project.error ?? access.error} onRetry={() => { void project.refetch(); void access.refetch(); }} />
                ) : locked ? (
                  <View style={styles.lockCard}>
                    <SymbolView tintColor="#9a6700" name={ICON.lock} size={28} />
                    <ThemedText style={styles.lockTitle}>Inclus dans la formation</ThemedText>
                    <ThemedText style={styles.lockText}>
                      Le calcul des coûts est inclus dans la formation « {formationItem?.subtitle} » ({price} crédits, achat unique). Débloque la formation pour y accéder.
                    </ThemedText>
                    <PrimaryButton title={`Débloquer la formation (${price} crédits)`} onPress={promptUnlock} loading={unlocking} />
                  </View>
                ) : (
                  <>
                    <ThemedText style={styles.sectionTitle}>Intrants</ThemedText>
                    {inputs.map((intrant) => {
                      const total = toNumber(intrant.quantity) * toNumber(intrant.unitPrice);
                      return (
                        <View key={intrant.id} style={styles.intrantCard}>
                          <View style={styles.intrantHeaderRow}>
                            <TextInput style={styles.nameInput} placeholder="Nom de l'intrant" placeholderTextColor="#999" value={intrant.name} onChangeText={(v) => updateInput(intrant.id, { name: v })} />
                            <TouchableOpacity onPress={() => removeInput(intrant.id)} accessibilityLabel="Supprimer l'intrant">
                              <SymbolView tintColor={Brand.danger} name={ICON.trash} size={18} />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.intrantFieldsRow}>
                            <View style={styles.fieldColumn}>
                              <ThemedText style={styles.fieldLabel}>Quantité</ThemedText>
                              <TextInput style={styles.input} placeholder="0" placeholderTextColor="#999" keyboardType="decimal-pad" value={intrant.quantity} onChangeText={(v) => updateInput(intrant.id, { quantity: v })} />
                            </View>
                            <View style={styles.fieldColumn}>
                              <ThemedText style={styles.fieldLabel}>Prix unitaire</ThemedText>
                              <TextInput style={styles.input} placeholder="0" placeholderTextColor="#999" keyboardType="decimal-pad" value={intrant.unitPrice} onChangeText={(v) => updateInput(intrant.id, { unitPrice: v })} />
                            </View>
                          </View>
                          <View style={styles.intrantTotalRow}>
                            <ThemedText style={styles.intrantTotalLabel}>Total</ThemedText>
                            <ThemedText style={styles.intrantTotalValue}>{formatAmount(total)}</ThemedText>
                          </View>
                        </View>
                      );
                    })}
                    <GhostButton title="Ajouter un intrant" onPress={() => setInputs((p) => [...p, newInput()])} icon={ICON.plus} />

                    <View style={styles.resultCard}>
                      <ThemedText style={styles.resultLabel}>Coût de production total</ThemedText>
                      <ThemedText style={styles.resultValue}>{formatAmount(totals.productionCost)}</ThemedText>
                    </View>

                    <ThemedText style={styles.sectionTitle}>Production obtenue</ThemedText>
                    <View style={styles.fieldColumn}>
                      <ThemedText style={styles.fieldLabel}>Quantité obtenue</ThemedText>
                      <TextInput style={styles.input} placeholder="0" placeholderTextColor="#999" keyboardType="decimal-pad" value={quantityObtained} onChangeText={setQuantityObtained} />
                    </View>
                    <View style={[styles.fieldColumn, { marginTop: Spacing.three }]}>
                      <ThemedText style={styles.fieldLabel}>Marge (coefficient)</ThemedText>
                      <TextInput style={styles.input} placeholder="1.5" placeholderTextColor="#999" keyboardType="decimal-pad" value={margin} onChangeText={setMargin} />
                    </View>

                    <View style={styles.resultCard}>
                      <ThemedText style={styles.resultLabel}>Prix unitaire du produit</ThemedText>
                      <ThemedText style={styles.resultValue}>{formatAmount(totals.unitCost)}</ThemedText>
                    </View>
                    <View style={[styles.resultCard, { backgroundColor: Brand.green }]}>
                      <ThemedText style={[styles.resultLabel, { color: '#fff' }]}>Prix de vente recommandé</ThemedText>
                      <ThemedText style={[styles.resultValue, { color: '#fff' }]}>{formatAmount(totals.recommendedPrice)}</ThemedText>
                    </View>

                    <PrimaryButton title="Enregistrer" onPress={() => persist(false)} loading={saving && !showSold} style={styles.saveButton} />

                    {showSold || quantitySold ? (
                      <View style={styles.soldCard}>
                        <ThemedText style={styles.sectionTitle}>Quantité vendue</ThemedText>
                        <ThemedText style={styles.fieldLabel}>Quantité vendue</ThemedText>
                        <TextInput style={styles.input} placeholder="0" placeholderTextColor="#999" keyboardType="decimal-pad" value={quantitySold} onChangeText={setQuantitySold} />
                        <PrimaryButton title="Valider la quantité vendue" onPress={() => persist(true)} loading={saving && showSold} style={styles.saveButton} />
                      </View>
                    ) : null}
                  </>
                )
              ) : formation.isLoading ? (
                <ListSkeleton rows={3} />
              ) : formation.error ? (
                <ErrorState error={formation.error} onRetry={formation.refetch} />
              ) : (
                <>
                  <ThemedText style={styles.sectionTitle}>Emballage recommandé</ThemedText>
                  {formation.data?.packaging_title ? (
                    <View style={styles.packagingCard}>
                      <View style={styles.packagingIcon}><ThemedText style={{ fontSize: 36 }}>{formation.data.packaging_emoji ?? '📦'}</ThemedText></View>
                      <View style={{ flex: 1, justifyContent: 'center' }}>
                        <ThemedText style={styles.packagingTitle}>{formation.data.packaging_title}</ThemedText>
                        {formation.data.packaging_features.map((label) => (
                          <View key={label} style={styles.packagingRow}>
                            <SymbolView tintColor={Brand.green} name={ICON.check} size={14} />
                            <ThemedText style={styles.packagingLabel}>{label}</ThemedText>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <ThemedText style={styles.emptyText}>Aucun emballage renseigné.</ThemedText>
                  )}

                  <ThemedText style={styles.sectionTitle}>Circuits de distribution</ThemedText>
                  {formation.data?.channels.length ? (
                    <View style={{ gap: Spacing.two }}>
                      {formation.data.channels.map((c) => (
                        <View key={c.id} style={styles.distributionRow}>
                          <View style={styles.distributionIcon}><SymbolView tintColor={Brand.green} name={CHANNEL_ICONS[c.icon]} size={16} /></View>
                          <ThemedText style={styles.distributionLabel}>{c.label}</ThemedText>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <ThemedText style={styles.emptyText}>Aucun circuit renseigné.</ThemedText>
                  )}
                </>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  picker: { marginTop: Spacing.two, flexGrow: 0 },
  chip: { borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 20, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one },
  chipActive: { borderColor: Brand.green, backgroundColor: Brand.greenSoft },
  chipLabel: { fontSize: 13, color: '#666' },
  chipLabelActive: { color: Brand.green, fontWeight: '700' },
  tabsRow: { flexDirection: 'row', marginTop: Spacing.three, borderBottomWidth: 1, borderBottomColor: '#e6e6e6' },
  tabItem: { flex: 1, alignItems: 'center', paddingBottom: Spacing.two },
  tabLabel: { fontSize: 14, color: '#999' },
  tabLabelActive: { color: Brand.green, fontWeight: '700' },
  tabIndicator: { marginTop: Spacing.one, height: 2, width: '80%', backgroundColor: Brand.green, borderRadius: 1 },
  scrollContent: { paddingTop: Spacing.three, paddingBottom: 140 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111', marginBottom: Spacing.two, marginTop: Spacing.two },
  lockCard: { alignItems: 'center', gap: Spacing.three, backgroundColor: '#fff8e5', borderRadius: 16, padding: Spacing.four },
  lockTitle: { fontSize: 18, fontWeight: '700', color: '#7a5200' },
  lockText: { color: '#7a5200', textAlign: 'center', lineHeight: 20 },
  intrantCard: { backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, marginBottom: Spacing.three },
  intrantHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.two },
  nameInput: { flex: 1, fontSize: 15, fontWeight: '700', color: '#111', paddingVertical: 4 },
  intrantFieldsRow: { flexDirection: 'row', gap: Spacing.three },
  fieldColumn: { flex: 1 },
  fieldLabel: { fontSize: 13, color: '#666', marginBottom: 4 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 15, color: '#111' },
  intrantTotalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two, paddingTop: Spacing.two, borderTopWidth: 1, borderTopColor: '#e6e6e6' },
  intrantTotalLabel: { fontSize: 13, color: '#666' },
  intrantTotalValue: { fontSize: 15, fontWeight: '700', color: Brand.green },
  resultCard: { marginTop: Spacing.three, backgroundColor: Brand.greenSoft, borderRadius: 14, padding: Spacing.three, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultLabel: { fontSize: 14, color: '#333' },
  resultValue: { fontSize: 18, fontWeight: '700', color: Brand.green },
  saveButton: { marginTop: Spacing.four },
  soldCard: { marginTop: Spacing.four, backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three },
  packagingCard: { flexDirection: 'row', backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  packagingIcon: { width: 88, height: 88, borderRadius: 12, backgroundColor: '#eef1ee', alignItems: 'center', justifyContent: 'center' },
  packagingTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: Spacing.one },
  packagingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  packagingLabel: { fontSize: 13, color: '#333' },
  distributionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f6f8', borderRadius: 12, padding: Spacing.three, gap: Spacing.three },
  distributionIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  distributionLabel: { fontSize: 15, fontWeight: '600', color: '#111' },
  emptyText: { color: '#666', textAlign: 'center', marginVertical: Spacing.three },
});
