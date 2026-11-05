import { SUPABASE_URL } from '@/lib/supabase';

/** URL publique d'un fichier du bucket `media` (ou null si pas de chemin). */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/media/${path.split('/').map(encodeURIComponent).join('/')}`;
}
