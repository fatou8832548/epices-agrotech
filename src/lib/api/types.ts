export type ProductIcon = 'drink' | 'jam' | 'dried' | 'powder' | 'syrup' | 'puree' | 'flower' | 'oil' | 'fermented' | 'other';
export type ChannelIcon = 'handshake' | 'store' | 'cart' | 'restaurant' | 'globe' | 'basket' | 'star';

export type ProductSummary = { id: string; name: string; slug: string; icon: ProductIcon; photo_path: string | null };
/** Ligne libellé / valeur : paramètres de fabrication, valeurs nutritionnelles. */
export type LabelValue = { label: string; value: string };
export type FruitWithProducts = {
  id: string;
  name: string;
  slug: string;
  scientific_name: string | null;
  description: string;
  key_info: string[];
  /** Pour 100 g de matière brute. */
  nutrition: LabelValue[];
  products: ProductSummary[];
};
export type ProductDetail = ProductSummary & {
  fabrication_steps: string[];
  parameters: LabelValue[];
  conservation_tips: string[];
  formation: { slug: string; subtitle: string } | null;
};

export type QuizQuestion = { question: string; options: string[]; correct_index: number };
export type DocumentRow = { id: string; title: string; type: 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'other'; file_path: string };
export type QuizRow = { id: string; title: string; questions: QuizQuestion[] };

export type ModuleItem = {
  id: string;
  position: number;
  title: string;
  duration_minutes: number | null;
  /** Vrai si le contenu est lisible (gratuit ou débloqué) : décidé par la RLS côté serveur. */
  unlocked: boolean;
  content: string[];
  document: DocumentRow | null;
  quiz: QuizRow | null;
};
export type FormationListItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  fruit_name: string | null;
  module_count: number;
  total_minutes: number;
  price_credits: number;
  free_modules: number;
};
export type FormationDetail = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  video_path: string | null;
  packaging_title: string | null;
  packaging_emoji: string | null;
  packaging_features: string[];
  price_credits: number;
  free_modules: number;
  /** Gratuite ou débloquée par l'utilisateur (décidé par le serveur). */
  unlocked: boolean;
  modules: ModuleItem[];
  channels: { id: string; label: string; icon: ChannelIcon }[];
};

export type ProjectInput = { id: string; name: string; quantity: string; unitPrice: string };
export type ProjectSummary = {
  id: string;
  formation_slug: string;
  formation_subtitle: string;
  production_cost: number;
  recommended_price: number;
  quantity_sold: number | null;
  updated_at: string;
};
export type SavedProject = {
  inputs: ProjectInput[];
  quantityObtained: string;
  margin: string;
  quantitySold: string;
};

export type HistoryItem = {
  id: string;
  kind: 'purchase' | 'formation_unlock' | 'module_unlock' | 'project_unlock';
  credits: number;
  label: string;
  status: 'done' | 'pending';
  created_at: string;
};
export type CreditPurchase = {
  id: string;
  credits: number;
  amount_fcfa: number;
  validated: boolean;
  payment_reference: string | null;
  created_at: string;
};
