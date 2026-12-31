import { ProductDetailView } from '@/components/product-detail-view';

/**
 * Fiche produit hors onglets, ouverte depuis « Mes favoris ». Y pousser /home/product-detail
 * empilerait une deuxième barre d'onglets et le retour ne mènerait plus aux favoris.
 */
export default function ProduitScreen() {
  return <ProductDetailView />;
}
