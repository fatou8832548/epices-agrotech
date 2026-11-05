import type { ProjectInput, SavedProject } from '@/lib/api/types';

export function toNumber(value: string): number {
  const n = parseFloat(value.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function formatAmount(value: number): string {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}

/** Mêmes formules que la vue SQL `project_summaries`. */
export function computeProjectTotals(project: Pick<SavedProject, 'inputs' | 'quantityObtained' | 'margin'>) {
  const productionCost = project.inputs.reduce((sum: number, i: ProjectInput) => sum + toNumber(i.quantity) * toNumber(i.unitPrice), 0);
  const quantity = toNumber(project.quantityObtained);
  const unitCost = quantity > 0 ? productionCost / quantity : 0;
  return { productionCost, unitCost, recommendedPrice: toNumber(project.margin) * unitCost };
}
