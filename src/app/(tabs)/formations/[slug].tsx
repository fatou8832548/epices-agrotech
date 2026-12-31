import { useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Platform, RefreshControl, ScrollView, type ScrollViewInstance, StyleSheet, TouchableOpacity, View } from 'react-native';

import { CreditChip } from '@/components/credit-chip';
import { ThemedText } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui/primary-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { TabRow } from '@/components/ui/tab-row';
import { Brand, Spacing, TouchTarget } from '@/constants/theme';
import { ICON } from '@/constants/icons';
import { useFormation, useRefreshAfterCredits } from '@/hooks/queries';
import { submitQuizAttempt, unlockFormation } from '@/lib/api/formations';
import type { DocumentRow, ModuleItem, QuizRow } from '@/lib/api/types';
import { errorMessage } from '@/lib/errors';
import { mediaUrl } from '@/lib/storage';
import { useAuth } from '@/providers/auth-provider';

const TABS = ['Modules', 'Vidéo', 'Documents', 'Quiz'] as const;

async function openDocument(doc: DocumentRow, router: ReturnType<typeof useRouter>) {
  try {
    const url = mediaUrl(doc.file_path);
    if (!url) throw new Error('Fichier introuvable.');
    // La WebView Android n'affiche pas les PDF (page blanche) : le navigateur intégré s'en charge.
    if (Platform.OS === 'web' || (Platform.OS === 'android' && doc.type === 'pdf')) {
      await WebBrowser.openBrowserAsync(url);
      return;
    }
    const dest = new File(Paths.cache, doc.file_path.split('/').pop() ?? `${doc.id}`);
    const file = await File.downloadFileAsync(url, dest, { idempotent: true });
    if (doc.type === 'pdf') {
      router.push({ pathname: '/formations/document-viewer', params: { uri: file.uri, title: doc.title } });
      return;
    }
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
    else Alert.alert('Ouverture indisponible', "Aucune application n'est disponible pour ouvrir ce document sur cet appareil.");
  } catch (e) {
    Alert.alert("Impossible d'ouvrir le document", errorMessage(e, 'Vérifie ta connexion et réessaie.'));
  }
}

function VideoTab({ path }: { path: string | null }) {
  const url = mediaUrl(path);
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
  });
  if (!url) return <ThemedText style={styles.emptyText}>Aucune vidéo pour l'instant.</ThemedText>;
  return <VideoView style={styles.video} player={player} fullscreenOptions={{ enable: true }} allowsPictureInPicture nativeControls />;
}

function QuizView({
  quiz,
  moduleId,
  signedIn,
  onProgress,
}: {
  quiz: QuizRow;
  moduleId: string;
  signedIn: boolean;
  /** Vrai dès qu'une réponse serait perdue en quittant le quiz. */
  onProgress: (started: boolean) => void;
}) {
  const questions = quiz.questions;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState<'idle' | 'ok' | 'failed'>('idle');
  const score = answers.filter((a, i) => a === questions[i].correct_index).length;

  const reset = () => {
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setSaved('idle');
    onProgress(false);
  };

  if (finished) {
    return (
      <View style={styles.quizResultCard}>
        <ThemedText style={styles.quizResultScore}>{score} / {questions.length}</ThemedText>
        <ThemedText style={styles.quizResultLabel}>Bonnes réponses</ThemedText>
        <ThemedText style={styles.quizSaveNote}>
          {!signedIn ? 'Connecte-toi pour enregistrer tes scores.' : saved === 'ok' ? 'Score enregistré.' : saved === 'failed' ? "Score non enregistré (réseau)." : ''}
        </ThemedText>
        <PrimaryButton title="Recommencer le quiz" onPress={reset} style={{ marginTop: Spacing.four }} />
      </View>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;

  const handleSelect = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    onProgress(true);
  };

  const handleNext = async () => {
    const next = [...answers, selected!];
    setAnswers(next);
    if (!isLast) {
      setIndex(index + 1);
      setSelected(null);
      return;
    }
    setFinished(true);
    onProgress(false);
    if (signedIn) {
      try {
        await submitQuizAttempt(quiz.id, next, moduleId);
        setSaved('ok');
      } catch {
        setSaved('failed'); // échec silencieux : le score local reste affiché
      }
    }
  };

  return (
    <View>
      <ThemedText style={styles.quizProgress}>Question {index + 1} / {questions.length}</ThemedText>
      <ThemedText style={styles.quizQuestion}>{question.question}</ThemedText>
      {question.options.map((option, i) => {
        const isCorrect = i === question.correct_index;
        const showState = selected !== null;
        const verdict = showState && isCorrect ? 'Bonne réponse' : showState && selected === i ? 'Mauvaise réponse' : null;
        return (
          <TouchableOpacity
            key={i}
            style={[styles.quizOption, showState && isCorrect && styles.quizOptionCorrect, showState && selected === i && !isCorrect && styles.quizOptionWrong]}
            onPress={() => handleSelect(i)}
            disabled={selected !== null}
            accessibilityRole="button"
            accessibilityLabel={verdict ? `${option}. ${verdict}` : option}
            accessibilityState={{ selected: selected === i, disabled: showState }}>
            <ThemedText style={styles.quizOptionText}>{option}</ThemedText>
            {verdict ? (
              <ThemedText style={[styles.quizVerdict, { color: isCorrect ? Brand.green : Brand.danger }]}>
                {isCorrect ? '✓' : '✗'} {verdict}
              </ThemedText>
            ) : null}
          </TouchableOpacity>
        );
      })}
      {selected !== null ? (
        <PrimaryButton title={isLast ? 'Voir le score' : 'Question suivante'} onPress={handleNext} style={{ marginTop: Spacing.three }} />
      ) : null}
    </View>
  );
}

/** Le routeur réutilise cet écran d'une formation à l'autre : la clé repart d'un état neuf (onglet, quiz, module ouvert). */
export default function FormationDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <FormationDetail key={slug} slug={slug} />;
}

function FormationDetail({ slug }: { slug: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { session, profile, refreshProfile } = useAuth();
  const refreshCredits = useRefreshAfterCredits();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('Modules');
  const [activeQuizModule, setActiveQuizModule] = useState<ModuleItem | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [openingDoc, setOpeningDoc] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const modulesY = useRef(0);
  const quizStarted = useRef(false);

  const { data: formation, isLoading, error, refetch, isRefetching } = useFormation(slug);

  const onQuizProgress = (started: boolean) => {
    quizStarted.current = started;
  };

  const inQuiz = activeTab === 'Quiz' && !!activeQuizModule;
  const leaveQuiz = useCallback(() => {
    const leave = () => {
      quizStarted.current = false;
      setActiveQuizModule(null);
    };
    if (!quizStarted.current) return leave();
    Alert.alert('Quitter le quiz ?', 'Tes réponses ne seront pas gardées.', [
      { text: 'Continuer le quiz', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: leave },
    ]);
  }, []);

  // Retour Android pendant un quiz : revient à la liste des quiz au lieu de quitter la formation.
  useFocusEffect(
    useCallback(() => {
      if (!inQuiz) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        leaveQuiz();
        return true;
      });
      return () => sub.remove();
    }, [inQuiz, leaveQuiz]),
  );

  const openDoc = async (doc: DocumentRow) => {
    if (openingDoc) return;
    setOpeningDoc(doc.id);
    await openDocument(doc, router);
    setOpeningDoc(null);
  };

  const promptUnlock = () => {
    if (!formation || unlocking) return;
    const price = formation.price_credits;
    if (!session) {
      Alert.alert('Connexion requise', `Connecte-toi pour débloquer cette formation (${price} crédits).`, [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Se connecter', onPress: () => router.push('/login') },
      ]);
      return;
    }
    if (!profile) {
      Alert.alert('Profil non chargé', 'Ton solde de crédits n\'a pas pu être lu. Vérifie ta connexion, puis réessaie.', [
        { text: 'Fermer', style: 'cancel' },
        { text: 'Recharger', onPress: () => void refreshProfile() },
      ]);
      return;
    }
    if (profile.credit_balance < price) {
      Alert.alert('Crédits insuffisants', `Cette formation coûte ${price} crédits, ton solde est de ${profile.credit_balance}.`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Acheter des crédits', onPress: () => router.push('/credits') },
      ]);
      return;
    }
    Alert.alert(
      'Débloquer la formation ?',
      `Tous les modules, documents, quiz et le calcul de coûts de « ${formation.subtitle} » pour ${price} crédits.\nSolde après achat : ${profile.credit_balance - price}.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: `Débloquer (${price})`,
          onPress: async () => {
            setUnlocking(true);
            try {
              await unlockFormation(formation.id); // idempotent côté serveur : jamais débité deux fois
              await refreshCredits();
              await qc.invalidateQueries({ queryKey: ['formation', slug] });
            } catch (e) {
              Alert.alert('Déblocage impossible', errorMessage(e));
            } finally {
              setUnlocking(false);
            }
          },
        },
      ],
    );
  };

  const modules = formation?.modules ?? [];
  const documents = new Map<string, DocumentRow>();
  for (const m of modules) if (m.unlocked && m.document) documents.set(m.document.id, m.document);
  const lockedDocs = modules.filter((m) => !m.unlocked).length;

  return (
    <Screen tabs>
      <ScreenHeader title={formation?.title ?? 'Formation'} subtitle={formation?.subtitle} right={<CreditChip />} onBack={inQuiz ? leaveQuiz : undefined} />

      {isLoading ? (
        <ListSkeleton rows={5} />
      ) : error && !formation ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !formation ? (
        <EmptyState title="Formation introuvable" text="Cette formation n'est plus disponible." />
      ) : (
        <>
          <TabRow tabs={TABS} active={activeTab} onChange={setActiveTab} />

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={Brand.green} />}>
            {activeTab === 'Modules' ? (
              <View>
                {!formation.unlocked ? (
                  <View style={styles.unlockCard}>
                    <SymbolView tintColor="#8a5c00" name={ICON.lock} size={22} />
                    <ThemedText style={styles.unlockTitle}>Formation à {formation.price_credits} crédits</ThemedText>
                    <ThemedText style={styles.unlockText}>
                      Un seul achat débloque tous les modules, leurs documents et quiz, ainsi que le calcul de coûts « Mes projets ».
                      {formation.free_modules > 0
                        ? formation.free_modules > 1
                          ? ` Les ${formation.free_modules} premiers modules sont gratuits.`
                          : ' Le premier module est gratuit.'
                        : ''}
                    </ThemedText>
                    <PrimaryButton title={`Débloquer la formation (${formation.price_credits} crédits)`} onPress={promptUnlock} loading={unlocking} />
                  </View>
                ) : null}
                <View onLayout={(e) => { modulesY.current = e.nativeEvent.layout.y; }}>
                  {formation.modules.map((m, index) => {
                    const open = expanded === m.id && m.unlocked;
                    return (
                      <View key={m.id} style={styles.moduleCard}>
                        <View style={styles.moduleLine}>
                          <TouchableOpacity
                            style={[styles.moduleRow, { flex: 1 }]}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityState={m.unlocked ? { expanded: open } : undefined}
                            onPress={() => (m.unlocked ? setExpanded(open ? null : m.id) : promptUnlock())}>
                            <View style={[styles.moduleNumber, !m.unlocked && { backgroundColor: '#6b7078' }]}>
                              <ThemedText style={styles.moduleNumberText}>{index + 1}</ThemedText>
                            </View>
                            <View style={{ flex: 1 }}>
                              <ThemedText style={styles.moduleTitle}>{m.title}</ThemedText>
                              {m.duration_minutes ? <ThemedText style={styles.moduleDuration}>{m.duration_minutes} min</ThemedText> : null}
                            </View>
                            {m.unlocked ? (
                              <>
                                {formation.price_credits > 0 && formation.unlocked && index >= formation.free_modules ? (
                                  <View style={styles.ownedTag}><ThemedText style={styles.ownedTagText}>Débloqué</ThemedText></View>
                                ) : null}
                                <SymbolView tintColor="#999" name={open ? ICON.chevronUp : ICON.chevronDown} size={16} />
                              </>
                            ) : (
                              <View style={styles.priceTag}>
                                <SymbolView tintColor="#8a5c00" name={ICON.lock} size={12} />
                                <ThemedText style={styles.priceTagText}>Payant</ThemedText>
                              </View>
                            )}
                          </TouchableOpacity>
                          {m.unlocked && m.document ? (
                            <TouchableOpacity
                              style={styles.moduleDoc}
                              onPress={() => openDoc(m.document!)}
                              disabled={!!openingDoc}
                              accessibilityRole="button"
                              accessibilityLabel={`Ouvrir le document ${m.document.title}`}>
                              {openingDoc === m.document.id ? (
                                <ActivityIndicator color={Brand.green} />
                              ) : (
                                <SymbolView tintColor={Brand.green} name={ICON.doc} size={20} />
                              )}
                            </TouchableOpacity>
                          ) : null}
                        </View>
                        {open ? (
                          <View style={styles.moduleContent}>
                            {m.content.length ? (
                              m.content.map((p, i) => <ThemedText key={i} style={styles.moduleContentParagraph}>{p}</ThemedText>)
                            ) : (
                              <ThemedText style={styles.moduleContentParagraph}>Contenu à venir.</ThemedText>
                            )}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
                {modules.length ? (
                  <PrimaryButton
                    title="Commencer le module 1"
                    onPress={() => {
                      const first = modules[0];
                      if (!first.unlocked) return promptUnlock();
                      setExpanded(first.id);
                      scrollRef.current?.scrollTo({ y: modulesY.current, animated: true });
                    }}
                    style={styles.startButton}
                  />
                ) : (
                  <EmptyState title="Aucun module" text="Les modules de cette formation arrivent bientôt." />
                )}
              </View>
            ) : activeTab === 'Documents' ? (
              <View>
                {documents.size ? (
                  [...documents.values()].map((doc) => (
                    <TouchableOpacity key={doc.id} style={styles.documentRow} onPress={() => openDoc(doc)} disabled={!!openingDoc} accessibilityRole="button">
                      <View style={styles.documentIcon}><SymbolView tintColor={Brand.green} name={ICON.doc} size={20} /></View>
                      <View style={{ flex: 1 }}>
                        <ThemedText style={styles.moduleTitle}>{doc.title}</ThemedText>
                        <ThemedText style={styles.moduleDuration}>{doc.type.toUpperCase()}</ThemedText>
                      </View>
                      {openingDoc === doc.id ? <ActivityIndicator color={Brand.green} /> : <SymbolView tintColor="#666" name={ICON.download} size={20} />}
                    </TouchableOpacity>
                  ))
                ) : (
                  <ThemedText style={styles.emptyText}>Aucun document pour l'instant.</ThemedText>
                )}
                {lockedDocs ? (
                  <ThemedText style={styles.lockedNote}>Les documents des modules payants se débloquent avec la formation.</ThemedText>
                ) : null}
              </View>
            ) : activeTab === 'Quiz' ? (
              activeQuizModule?.quiz ? null : (
                <View>
                  {formation.modules.map((m, index) => {
                    const count = m.quiz?.questions.length ?? 0;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[styles.moduleRow, styles.moduleCard]}
                        disabled={m.unlocked && !count}
                        accessibilityRole="button"
                        onPress={() => (m.unlocked ? setActiveQuizModule(m) : promptUnlock())}>
                        <View style={styles.moduleNumber}><ThemedText style={styles.moduleNumberText}>{index + 1}</ThemedText></View>
                        <ThemedText style={styles.moduleTitle}>{m.title}</ThemedText>
                        <ThemedText style={styles.moduleDuration}>
                          {!m.unlocked ? '🔒 Payant' : count ? `${count} question${count > 1 ? 's' : ''}` : 'Aucun quiz'}
                        </ThemedText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )
            ) : (
              <VideoTab path={formation.video_path} />
            )}
            {activeQuizModule?.quiz ? (
              // Masqué et non démonté : changer d'onglet pendant un quiz ne fait pas perdre les réponses.
              <View style={activeTab === 'Quiz' ? undefined : { display: 'none' }}>
                <TouchableOpacity style={styles.quizBackRow} onPress={leaveQuiz} accessibilityRole="button" accessibilityLabel="Retour à la liste des quiz">
                  <SymbolView tintColor={Brand.green} name={ICON.back} size={16} />
                  <ThemedText style={styles.quizBackLabel}>{activeQuizModule.title}</ThemedText>
                </TouchableOpacity>
                <QuizView key={activeQuizModule.id} quiz={activeQuizModule.quiz} moduleId={activeQuizModule.id} signedIn={!!session} onProgress={onQuizProgress} />
              </View>
            ) : null}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: Spacing.three, paddingBottom: Spacing.four },
  unlockCard: { alignItems: 'center', gap: Spacing.two, backgroundColor: '#fff8e5', borderRadius: 16, padding: Spacing.four, marginBottom: Spacing.three },
  unlockTitle: { fontSize: 17, fontWeight: '800', color: '#7a5200' },
  unlockText: { color: '#7a5200', textAlign: 'center', lineHeight: 19, fontSize: 13, marginBottom: Spacing.one },
  moduleCard: { marginBottom: Spacing.two },
  moduleLine: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.one },
  moduleDoc: { width: TouchTarget, borderRadius: 14, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  moduleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  moduleContent: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e6e6',
    borderRadius: 14,
    padding: Spacing.three,
    marginTop: Spacing.one,
    gap: Spacing.two,
  },
  moduleContentParagraph: { fontSize: 14, color: '#333', lineHeight: 20 },
  moduleNumber: { width: 28, height: 28, borderRadius: 14, backgroundColor: Brand.green, alignItems: 'center', justifyContent: 'center' },
  moduleNumberText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  moduleTitle: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111' },
  moduleDuration: { fontSize: 12, color: '#666', marginTop: 1 },
  priceTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff4d6', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  priceTagText: { color: '#8a5c00', fontSize: 12, fontWeight: '700' },
  ownedTag: { backgroundColor: Brand.greenTint, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  ownedTagText: { color: Brand.green, fontSize: 11, fontWeight: '700' },
  documentRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f6f8', borderRadius: 14, padding: Spacing.three, marginBottom: Spacing.two, gap: Spacing.three },
  documentIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Brand.greenTint, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#666', textAlign: 'center', marginTop: Spacing.four },
  lockedNote: { color: '#666', fontSize: 12, textAlign: 'center', marginTop: Spacing.three },
  startButton: { marginTop: Spacing.four },
  video: { width: '100%', height: 220, borderRadius: 14, backgroundColor: '#000' },
  quizBackRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: TouchTarget, marginBottom: Spacing.two },
  quizBackLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: Brand.green },
  quizProgress: { fontSize: 13, color: '#666', marginBottom: Spacing.one },
  quizQuestion: { fontSize: 17, fontWeight: '700', color: '#111', marginBottom: Spacing.three },
  quizOption: { backgroundColor: '#f5f6f8', borderRadius: 12, padding: Spacing.three, marginBottom: Spacing.two, borderWidth: 1.5, borderColor: 'transparent' },
  quizOptionCorrect: { borderColor: Brand.green, backgroundColor: Brand.greenSoft },
  quizOptionWrong: { borderColor: Brand.danger, backgroundColor: '#fbeceb' },
  quizVerdict: { fontSize: 13, lineHeight: 18, fontWeight: '700', marginTop: 2 },
  quizOptionText: { fontSize: 15, color: '#111' },
  quizResultCard: { alignItems: 'center', backgroundColor: Brand.greenSoft, borderRadius: 16, padding: Spacing.four },
  quizResultScore: { fontSize: 32, lineHeight: 40, fontWeight: '800', color: Brand.green },
  quizResultLabel: { fontSize: 14, color: '#333', marginTop: Spacing.one },
  quizSaveNote: { fontSize: 12, color: '#666', marginTop: Spacing.two },
});
