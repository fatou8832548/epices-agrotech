import { QueryClient, focusManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // le contenu change rarement : évite les rechargements inutiles
      gcTime: 10 * 60_000,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnReconnect: true,
    },
  },
});

// Rafraîchit les données périmées quand l'app revient au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (status) => focusManager.setFocused(status === 'active'));
}

/** Clés de requête centralisées pour invalider proprement. */
export const keys = {
  fruit: (slug: string) => ['fruit', slug] as const,
  preparation: (scanId: string) => ['preparation', scanId] as const,
  product: (slug: string) => ['product', slug] as const,
  formations: ['formations'] as const,
  formation: (slug: string) => ['formation', slug] as const,
  projects: ['projects'] as const,
  project: (slug: string) => ['project', slug] as const,
  favorites: ['favorites'] as const,
  favoriteIds: ['favorite-ids'] as const,
  credits: ['credits'] as const,
  creditSettings: ['credit-settings'] as const,
  history: ['credit-history'] as const,
  purchases: ['purchases'] as const,
};
