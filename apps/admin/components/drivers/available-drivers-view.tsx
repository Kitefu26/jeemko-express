"use client";

import { Bike, RefreshCw, UserRound } from "lucide-react";

import type { AvailableDriver } from "@/lib/drivers/types";

interface AvailableDriversViewProps {
  drivers: AvailableDriver[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function AvailableDriversView({ drivers, loading, error, onRetry }: AvailableDriversViewProps) {
  return (
    <>
      <div className="drivers-heading">
        <div><span className="eyebrow">Équipe terrain</span><h2>Livreurs disponibles</h2><p>Profils actifs signalés comme disponibles par le backend.</p></div>
        <button className="refresh-button" disabled={loading} onClick={onRetry} type="button"><RefreshCw size={17} /> Actualiser</button>
      </div>
      {loading && <section className="data-state" aria-live="polite"><span className="loader" /> Chargement des livreurs…</section>}
      {!loading && error && <section className="data-state data-state--error" role="alert"><strong>Chargement impossible</strong><p>{error}</p><button onClick={onRetry} type="button">Réessayer</button></section>}
      {!loading && !error && drivers.length === 0 && <section className="data-state"><strong>Aucun livreur disponible.</strong><p>Actualisez la liste lorsque l’équipe terrain est prête.</p></section>}
      {!loading && !error && drivers.length > 0 && (
        <section className="drivers-grid" aria-label="Livreurs disponibles">
          {drivers.map((driver) => (
            <article key={driver.driverId}>
              <header><span><UserRound size={21} /></span><div><h3>{driver.firstName} {driver.lastName}</h3><p>{driver.phone}</p></div><strong>Disponible</strong></header>
              <dl>
                <div><dt><Bike size={15} /> Véhicule</dt><dd>{driver.vehicleType ?? "Non renseigné"}</dd></div>
                <div><dt>Immatriculation</dt><dd>{driver.vehicleRegistration ?? "Non renseignée"}</dd></div>
                <div><dt>Driver ID</dt><dd title={driver.driverId}>{driver.driverId}</dd></div>
              </dl>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
