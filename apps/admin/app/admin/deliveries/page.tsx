import { PackageOpen } from "lucide-react";

export default function DeliveriesPlaceholderPage() {
  return (
    <section className="placeholder-page">
      <span><PackageOpen size={30} /></span>
      <p className="eyebrow">Phase suivante</p>
      <h2>Gestion des livraisons</h2>
      <p>La liste, les filtres et l’affectation des livreurs seront branchés sur les APIs réelles ultérieurement.</p>
    </section>
  );
}
