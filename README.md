# Épices Agrotech — application mobile (Expo SDK 57)

Toutes les données viennent de Supabase (`@supabase/supabase-js` + TanStack Query). Aucun contenu en dur.

## Démarrage
```bash
npm install --legacy-peer-deps
cp .env.example .env   # EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (clé publishable uniquement)
npx expo start
```
Ne mettez **jamais** la clé `secret` / `service_role` dans l'app.

## Architecture
- `src/lib/supabase.ts` client unique (session persistée dans AsyncStorage) · `src/lib/api/*` une fonction typée par besoin · `src/hooks/queries.ts` hooks TanStack Query.
- `src/providers/auth-provider.tsx` session + profil (solde de crédits), refus des comptes désactivés, migration unique des anciens projets locaux.
- Droits et facturation **côté serveur** : RLS + RPC (`unlock_module`, `unlock_project`, `request_credit_purchase`, `save_project`, `submit_quiz_attempt`). Le mobile ne fait qu'afficher et appeler ces RPC.

## Crédits et achats
- Les modules payants (`price_credits`) et projets (`project_price_credits`) sont verrouillés par la RLS : le contenu n'est pas renvoyé tant que l'utilisateur ne les a pas débloqués. Un déblocage est idempotent (jamais débité deux fois).
- Écran `/credits` : solde, packs (multiples du prix du crédit défini dans le back-office), récapitulatif, **Payer avec Wave**, paiements en attente, `/historique`.
- Wave : l'app crée une demande d'achat (prix fixé par le serveur), l'Edge Function `wave-checkout` renvoie le lien Wave, l'app l'ouvre. Les crédits ne sont ajoutés **que** par le webhook Wave signé (`wave-webhook`) ou la validation d'un admin ; revenir dans l'app ne prouve rien.

## Reste à configurer (voir `../supabase/README.md`)
Migration `20261105000001_wave_payments.sql`, déploiement des fonctions, secrets Wave, lien Wave Business dans le back-office.
