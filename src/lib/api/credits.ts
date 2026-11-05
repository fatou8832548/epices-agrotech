import { supabase } from '@/lib/supabase';
import type { CreditPurchase, HistoryItem } from './types';

const PURCHASE_COLUMNS = 'id, credits, amount_fcfa, validated, payment_reference, created_at';

export async function getCreditSettings(): Promise<{ credit_value_fcfa: number }> {
  const { data, error } = await supabase.from('app_settings').select('credit_value_fcfa').eq('id', 1).single();
  if (error) throw error;
  return data;
}

export async function getBalance(userId: string): Promise<number> {
  const { data, error } = await supabase.from('profiles').select('credit_balance').eq('id', userId).single();
  if (error) throw error;
  return data.credit_balance as number;
}

export async function getHistory(): Promise<HistoryItem[]> {
  const { data, error } = await supabase
    .from('my_credit_history')
    .select('id, kind, credits, label, status, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as HistoryItem[];
}

export async function getPendingPurchases(): Promise<CreditPurchase[]> {
  const { data, error } = await supabase
    .from('credit_purchases')
    .select(PURCHASE_COLUMNS)
    .eq('validated', false)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CreditPurchase[];
}

export async function getPurchase(id: string): Promise<CreditPurchase | null> {
  const { data, error } = await supabase.from('credit_purchases').select(PURCHASE_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as CreditPurchase | null;
}

export type WaveLink = { url: string; mode: 'checkout' | 'manual' };

/** Crée la demande d'achat (prix fixé par le serveur) puis demande le lien de paiement Wave. */
export async function startWavePurchase(credits: number): Promise<{ purchase: CreditPurchase } & WaveLink> {
  const { data: purchase, error } = await supabase.rpc('request_credit_purchase', {
    p_credits: credits,
    p_payment_method: 'wave',
    p_payment_reference: null,
  });
  if (error) throw error;
  const p = purchase as CreditPurchase;
  return { purchase: p, ...(await getWaveLink(p.id)) };
}

export async function getWaveLink(purchaseId: string): Promise<WaveLink> {
  const { data, error } = await supabase.functions.invoke('wave-checkout', { body: { purchase_id: purchaseId } });
  if (error) {
    let message = error.message;
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.message) message = body.message;
    } catch {
      /* corps non JSON */
    }
    throw new Error(message);
  }
  return data as WaveLink;
}

export async function cancelPurchase(id: string) {
  const { error } = await supabase.rpc('cancel_credit_purchase', { p_purchase_id: id });
  if (error) throw error;
}

export async function setPurchaseReference(id: string, reference: string) {
  const { error } = await supabase.rpc('set_purchase_reference', { p_purchase_id: id, p_reference: reference });
  if (error) throw error;
}
