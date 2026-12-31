import { File, UploadType } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

import { SUPABASE_KEY, SUPABASE_URL, supabase } from '@/lib/supabase';
import type { ProductSummary } from './types';

export type ScanResult = {
  scan_id: string;
  name: string;
  scientific_name: string | null;
  confidence: number | null;
  key_info: string[];
  fruit: { id: string; name: string; slug: string; products: ProductSummary[] } | null;
};

export class ScanError extends Error {}

export type Preparation = {
  status: 'ready' | 'running' | 'failed' | 'limit' | 'hidden' | 'not_found';
  slug: string | null;
  /** Photos de produits encore en préparation. */
  images_pending?: number;
};

/**
 * Demande la fiche complète de la matière scannée. Générée une seule fois par matière, puis lue en base :
 * à rappeler tant que le statut est « running » ou que des photos restent à créer.
 */
export async function prepareMaterial(scanId: string): Promise<Preparation> {
  const { data, error } = await supabase.functions.invoke('recommend', { body: { scan_id: scanId } });
  if (error) throw error;
  return data as Preparation;
}

/** Envoie la photo (réduite) à l'Edge Function `scan` (identification IA + correspondance catalogue). */
export async function scanImage(imageUri: string): Promise<ScanResult> {
  const resized = await ImageManipulator.manipulateAsync(imageUri, [{ resize: { width: 1024 } }], {
    compress: 0.6,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { apikey: SUPABASE_KEY };
  if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;

  let result;
  try {
    result = await new File(resized.uri).upload(`${SUPABASE_URL}/functions/v1/scan`, {
      uploadType: UploadType.MULTIPART,
      fieldName: 'file',
      mimeType: 'image/jpeg',
      headers,
    });
  } catch {
    throw new ScanError('Connexion impossible. Vérifie ta connexion Internet.');
  }

  let body: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    body = JSON.parse(result.body);
  } catch {
    /* réponse non JSON */
  }
  if (result.status >= 200 && result.status < 300 && body) return body as ScanResult;
  if (result.status === 429 && body?.error === 'rate_limited') throw new ScanError('Trop de scans, réessaie dans une minute.');
  if (result.status === 429) throw new ScanError("Quota quotidien de l'IA atteint. Réessaie plus tard ou demain.");
  // 422 : photo analysée mais inexploitable (floue, matière douteuse, non agricole…)
  if ((result.status === 400 || result.status === 422) && body?.message) throw new ScanError(body.message);
  throw new ScanError("L'analyse a échoué, réessaie.");
}
