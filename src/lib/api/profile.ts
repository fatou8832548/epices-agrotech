import { supabase } from '@/lib/supabase';

export async function updateProfile(userId: string, patch: { full_name: string; contact_email: string }) {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: patch.full_name.trim(), contact_email: patch.contact_email.trim() || null })
    .eq('id', userId);
  if (error) throw error;
}

export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function deleteMyAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}
