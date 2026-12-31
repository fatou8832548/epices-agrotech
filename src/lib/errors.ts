type ErrorLike = { message?: string; status?: number; code?: string } | null | undefined;

const MAP: [RegExp, string][] = [
  [/invalid login credentials/i, 'Identifiant ou mot de passe incorrect.'],
  [/email not confirmed/i, "Confirme ton email avant de te connecter."],
  [/user already registered|already been registered/i, 'Un compte existe déjà avec ces informations.'],
  [/password should be at least/i, 'Le mot de passe doit contenir au moins 8 caractères.'],
  [/weak.*password|password.*(weak|known|easy)/i, 'Ce mot de passe est trop facile à deviner, choisis-en un autre.'],
  [/token has expired|otp.*expired|invalid.*(token|otp)/i, 'Code invalide ou expiré.'],
  [/rate limit|too many/i, 'Trop de tentatives, réessaie dans quelques minutes.'],
  [/same password|different from the old/i, "Le nouveau mot de passe doit être différent de l'ancien."],
  [/failed to fetch|network request failed|network error|timeout|fetch failed/i, 'Connexion impossible. Vérifie ta connexion Internet.'],
  [/jwt expired|not authenticated|connexion requise/i, 'Ta session a expiré, reconnecte-toi.'],
];

/** Message utilisateur en français pour une erreur Supabase / réseau. Les messages métier (RPC) sont déjà en français. */
export function errorMessage(error: unknown, fallback = 'Une erreur est survenue. Réessaie.'): string {
  const e = error as ErrorLike;
  const raw = e?.message ?? (typeof error === 'string' ? error : '');
  if (!raw) return fallback;
  for (const [re, text] of MAP) if (re.test(raw)) return text;
  return /[éèêàçùô]|crédits|requis|introuvable|verrouill|invalide|déjà|trop/i.test(raw) ? raw : fallback;
}

export function isNetworkError(error: unknown): boolean {
  const raw = (error as ErrorLike)?.message ?? '';
  return /failed to fetch|network request failed|network error|fetch failed/i.test(raw);
}
