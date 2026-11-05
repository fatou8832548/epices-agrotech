import { supabase } from '@/lib/supabase';
import type { ProjectInput, ProjectSummary, SavedProject } from './types';

export async function getProjectSummaries(): Promise<ProjectSummary[]> {
  const { data, error } = await supabase
    .from('project_summaries')
    .select('id, formation_slug, formation_subtitle, production_cost, recommended_price, quantity_sold, updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ProjectSummary[];
}

let seq = 1;
export const newInput = (): ProjectInput => ({ id: `n${seq++}`, name: '', quantity: '', unitPrice: '' });

const str = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));

export async function getProject(formationSlug: string): Promise<SavedProject | null> {
  const { data, error } = await supabase
    .from('projects')
    .select('quantity_obtained, margin, quantity_sold, formations!inner(slug), project_inputs(id, position, name, quantity, unit_price)')
    .eq('formations.slug', formationSlug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const inputs = ((data.project_inputs ?? []) as { id: string; position: number; name: string; quantity: number; unit_price: number }[])
    .sort((a, b) => a.position - b.position)
    .map((i) => ({ id: i.id, name: i.name, quantity: str(i.quantity), unitPrice: str(i.unit_price) }));
  return {
    inputs: inputs.length ? inputs : [newInput()],
    quantityObtained: str(data.quantity_obtained),
    margin: str(data.margin) || '1.5',
    quantitySold: str(data.quantity_sold),
  };
}

const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export async function saveProject(formationSlug: string, p: SavedProject) {
  const { error } = await supabase.rpc('save_project', {
    p_formation_slug: formationSlug,
    p_inputs: p.inputs
      .filter((i) => i.name.trim() || num(i.quantity) || num(i.unitPrice))
      .map((i) => ({ name: i.name.trim(), quantity: num(i.quantity), unit_price: num(i.unitPrice) })),
    p_quantity_obtained: num(p.quantityObtained),
    p_margin: num(p.margin) || 1.5,
    p_quantity_sold: p.quantitySold.trim() === '' ? null : num(p.quantitySold),
  });
  if (error) throw error;
}
