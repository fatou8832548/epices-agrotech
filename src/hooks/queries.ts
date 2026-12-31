import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getFavoriteIds, getFavoriteProducts, getFruitBySlug, getProduct, setFavorite } from '@/lib/api/catalog';
import { getCreditSettings, getHistory, getPendingPurchases } from '@/lib/api/credits';
import { getFormation, getFormations, hasProjectAccess } from '@/lib/api/formations';
import { getProject, getProjectSummaries } from '@/lib/api/projects';
import { prepareMaterial } from '@/lib/api/scan';
import { keys } from '@/lib/query-client';
import { useAuth } from '@/providers/auth-provider';

export const useFruit = (slug?: string) =>
  useQuery({ queryKey: keys.fruit(slug ?? ''), queryFn: () => getFruitBySlug(slug!), enabled: !!slug });

/** Prépare la fiche d'une matière scannée ; réinterroge le serveur tant que la génération est en cours. */
export const usePreparation = (scanId?: string) =>
  useQuery({
    queryKey: keys.preparation(scanId ?? ''),
    queryFn: () => prepareMaterial(scanId!),
    enabled: !!scanId,
    staleTime: Infinity,
    refetchInterval: (query) => (query.state.data?.status === 'running' || query.state.data?.images_pending ? 4000 : false),
  });

export const useProduct = (slug?: string) =>
  useQuery({ queryKey: keys.product(slug ?? ''), queryFn: () => getProduct(slug!), enabled: !!slug });

export const useFormations = () => useQuery({ queryKey: keys.formations, queryFn: getFormations });

export const useFormation = (slug?: string) =>
  useQuery({ queryKey: keys.formation(slug ?? ''), queryFn: () => getFormation(slug!), enabled: !!slug });

export function useFavoriteIds() {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.favoriteIds, queryFn: getFavoriteIds, enabled: !!session });
}

export function useFavoriteProducts() {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.favorites, queryFn: getFavoriteProducts, enabled: !!session });
}

export function useToggleFavorite() {
  const { session } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, on }: { productId: string; on: boolean }) => setFavorite(productId, session!.user.id, on),
    onMutate: async ({ productId, on }) => {
      await qc.cancelQueries({ queryKey: keys.favoriteIds });
      const prev = qc.getQueryData<string[]>(keys.favoriteIds) ?? [];
      qc.setQueryData(keys.favoriteIds, on ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.favoriteIds, ctx?.prev),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.favoriteIds });
      qc.invalidateQueries({ queryKey: keys.favorites });
    },
  });
}

export function useProjectSummaries() {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.projects, queryFn: getProjectSummaries, enabled: !!session });
}

export function useProject(slug?: string) {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.project(slug ?? ''), queryFn: () => getProject(slug!), enabled: !!session && !!slug });
}

export function useProjectAccess(formationId?: string) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['project-access', formationId],
    queryFn: () => hasProjectAccess(formationId!),
    enabled: !!session && !!formationId,
  });
}

export const useCreditSettings = () => useQuery({ queryKey: keys.creditSettings, queryFn: getCreditSettings, staleTime: 5 * 60_000 });

export function useCreditHistory() {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.history, queryFn: getHistory, enabled: !!session });
}

export function usePendingPurchases(refetchInterval?: number | false) {
  const { session } = useAuth();
  return useQuery({ queryKey: keys.purchases, queryFn: getPendingPurchases, enabled: !!session, refetchInterval });
}

/** Après un débit/crédit : rafraîchit solde, historique et contenu verrouillé. */
export function useRefreshAfterCredits() {
  const qc = useQueryClient();
  const { refreshProfile } = useAuth();
  return async () => {
    await refreshProfile();
    await Promise.all([
      qc.invalidateQueries({ queryKey: keys.history }),
      qc.invalidateQueries({ queryKey: keys.purchases }),
      qc.invalidateQueries({ queryKey: ['formation'] }),
      qc.invalidateQueries({ queryKey: ['project-access'] }),
    ]);
  };
}
