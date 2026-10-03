import { Truck } from "lucide-react";

export default function DriversPlaceholderPage() {
  return (
    <section className="placeholder-page">
      <span><Truck size={30} /></span>
      <p className="eyebrow">Phase suivante</p>
      <h2>Gestion des livreurs</h2>
      <p>Les profils, disponibilités et actions métier seront connectés sans utiliser de données fictives.</p>
    </section>
  );
}
