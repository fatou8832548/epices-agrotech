import { supabase } from '@/lib/supabase';
import type { ChannelIcon, DocumentRow, FormationDetail, FormationListItem, ModuleItem, QuizRow } from './types';

export async function getFormations(): Promise<FormationListItem[]> {
  const { data, error } = await supabase
    .from('formations')
    .select('id, slug, title, subtitle, price_credits, free_modules, fruits(name), formation_modules(duration_minutes)')
    .order('sort_order')
    .order('subtitle');
  if (error) throw error;
  return (data ?? []).map((f) => {
    const mods = (f.formation_modules ?? []) as { duration_minutes: number | null }[];
    return {
      id: f.id,
      slug: f.slug,
      title: f.title,
      subtitle: f.subtitle,
      fruit_name: (f.fruits as unknown as { name: string } | null)?.name ?? null,
      module_count: mods.length,
      total_minutes: mods.reduce((s, m) => s + (m.duration_minutes ?? 0), 0),
      price_credits: f.price_credits,
      free_modules: f.free_modules,
    };
  });
}

type ContentRow = {
  module_id: string;
  content: string[];
  documents: DocumentRow | null;
  quizzes: QuizRow | null;
};

export async function getFormation(slug: string): Promise<FormationDetail | null> {
  const { data: f, error } = await supabase
    .from('formations')
    .select(
      'id, slug, title, subtitle, video_path, packaging_title, packaging_emoji, packaging_features, price_credits, free_modules, ' +
        'formation_modules(id, position, title, duration_minutes), ' +
        'formation_channels(distribution_channels(id, label, icon))',
    )
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  if (!f) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = f as unknown as Record<string, any>;
  const modules = ((row.formation_modules ?? []) as Omit<ModuleItem, 'unlocked' | 'content' | 'document' | 'quiz'>[]).sort(
    (a, b) => a.position - b.position,
  );

  // La RLS ne renvoie le contenu que des modules gratuits ou débloqués par l'utilisateur.
  const contents = new Map<string, ContentRow>();
  if (modules.length) {
    const { data: cs, error: cErr } = await supabase
      .from('module_contents')
      .select('module_id, content, documents(id, title, type, file_path), quizzes(id, title, questions)')
      .in('module_id', modules.map((m) => m.id));
    if (cErr) throw cErr;
    for (const c of (cs ?? []) as unknown as ContentRow[]) contents.set(c.module_id, c);
  }

  // Accès à la formation entière (gratuite ou débloquée) : décidé par le serveur.
  const { data: access } = await supabase.rpc('has_formation_access', { p_formation_id: row.id });

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    video_path: row.video_path,
    packaging_title: row.packaging_title,
    packaging_emoji: row.packaging_emoji,
    packaging_features: row.packaging_features ?? [],
    price_credits: row.price_credits,
    free_modules: row.free_modules,
    unlocked: access === true,
    modules: modules.map((m) => {
      const c = contents.get(m.id);
      return {
        ...m,
        unlocked: c !== undefined, // la RLS ne renvoie le contenu que des modules accessibles
        content: c?.content ?? [],
        document: c?.documents ?? null,
        quiz: c?.quizzes ?? null,
      };
    }),
    channels: ((row.formation_channels ?? []) as { distribution_channels: { id: string; label: string; icon: ChannelIcon } | null }[])
      .map((c) => c.distribution_channels)
      .filter((c): c is NonNullable<typeof c> => c !== null),
  };
}

export async function unlockFormation(formationId: string): Promise<{ balance: number; spent: number }> {
  const { data, error } = await supabase.rpc('unlock_formation', { p_formation_id: formationId });
  if (error) throw error;
  return data as { balance: number; spent: number };
}

export async function hasProjectAccess(formationId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('has_project_access', { p_formation_id: formationId });
  if (error) throw error;
  return data === true;
}

export async function submitQuizAttempt(quizId: string, answers: number[], moduleId: string) {
  const { data, error } = await supabase.rpc('submit_quiz_attempt', {
    p_quiz_id: quizId,
    p_answers: answers,
    p_module_id: moduleId,
  });
  if (error) throw error;
  return data as { score: number; total: number };
}
