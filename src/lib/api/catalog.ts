import { supabase } from '@/lib/supabase';
import type { FruitWithProducts, ProductDetail } from './types';

export async function getFruitBySlug(slug: string): Promise<FruitWithProducts | null> {
  const { data, error } = await supabase
    .from('fruits')
    .select('id, name, slug, scientific_name, description, key_info, nutrition, products(id, name, slug, icon, photo_path, sort_order, is_published)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const products = ((data.products ?? []) as (FruitWithProducts['products'][number] & { sort_order: number; is_published: boolean })[])
    .filter((p) => p.is_published)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    scientific_name: data.scientific_name,
    description: data.description ?? '',
    key_info: data.key_info ?? [],
    nutrition: data.nutrition ?? [],
    products,
  };
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, slug, icon, photo_path, fabrication_steps, parameters, conservation_tips, formations(slug, subtitle)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const f = data.formations as unknown as { slug: string; subtitle: string } | null;
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    icon: data.icon,
    photo_path: data.photo_path,
    fabrication_steps: data.fabrication_steps ?? [],
    parameters: data.parameters ?? [],
    conservation_tips: data.conservation_tips ?? [],
    formation: f ? { slug: f.slug, subtitle: f.subtitle } : null,
  };
}

export async function getFavoriteIds(): Promise<string[]> {
  const { data, error } = await supabase.from('favorites').select('product_id');
  if (error) throw error;
  return (data ?? []).map((r) => r.product_id as string);
}

export async function getFavoriteProducts() {
  const { data, error } = await supabase
    .from('favorites')
    .select('created_at, products(id, name, slug, icon, photo_path)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? [])
    .map((r) => r.products as unknown as FruitWithProducts['products'][number] | null)
    .filter((p): p is FruitWithProducts['products'][number] => p !== null);
}

export async function setFavorite(productId: string, userId: string, on: boolean) {
  const q = on
    ? supabase.from('favorites').upsert({ user_id: userId, product_id: productId })
    : supabase.from('favorites').delete().eq('user_id', userId).eq('product_id', productId);
  const { error } = await q;
  if (error) throw error;
}
