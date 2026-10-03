"use client";

import { Bike, RefreshCw, X } from "lucide-react";
import { useRef, useState } from "react";

import { useDialogKeyboard } from "@/components/use-dialog-keyboard";
import { adminApiClient, AdminApiError } from "@/lib/api/admin-api-client";
import { isDeliveryAssignable, type AdminDelivery } from "@/lib/deliveries/types";
import { useAvailableDrivers } from "@/lib/drivers/use-available-drivers";

export function DriverAssignmentDialog({
  delivery,
  onClose,
  onSuccess,
  onConflict,
}: {
  delivery: AdminDelivery;
  onClose(): void;
  onSuccess(): void;
  onConflict(): void;
}) {
  const available = useAvailableDrivers();
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const eligible = isDeliveryAssignable(delivery.status);
  const dialogRef = useDialogKeyboard<HTMLElement>(onClose, submitting);

  async function assign() {
    if (!selectedDriverId || submittingRef.current || !eligible) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await adminApiClient.assignDriver(delivery.id, selectedDriverId);
      available.reload();
      onSuccess();
    } catch (error) {
      const message =
        error instanceof AdminApiError
          ? error.message
          : "Impossible d’affecter ce livreur.";
      setSubmitError(message);
      available.reload();
      if (error instanceof AdminApiError && error.status === 409) {
        setSelectedDriverId(null);
        onConflict();
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="detail-backdrop" role="presentation">
      <section aria-label={`Affecter ${delivery.trackingNumber}`} aria-modal="true" className="assignment-dialog" ref={dialogRef} role="dialog">
        <header><div><span className="eyebrow">Affectation</span><h2>Affecter un livreur</h2><p>{delivery.trackingNumber}</p></div><button aria-label="Fermer l’affectation" disabled={submitting} onClick={onClose} type="button"><X size={20} /></button></header>
        {available.loading && <div className="assignment-state"><span className="loader" /> Chargement des livreurs…</div>}
        {!available.loading && available.error && <div className="assignment-state assignment-state--error"><p>{available.error}</p><button onClick={available.reload} type="button"><RefreshCw size={15} /> Réessayer</button></div>}
        {!available.loading && !available.error && available.drivers.length === 0 && <div className="assignment-state"><strong>Aucun livreur disponible.</strong><button onClick={available.reload} type="button"><RefreshCw size={15} /> Actualiser</button></div>}
        {!available.loading && !available.error && available.drivers.length > 0 && (
          <div className="assignment-list" role="radiogroup" aria-label="Choisir un livreur">
            {available.drivers.map((driver) => (
              <label className={selectedDriverId === driver.driverId ? "selected" : undefined} key={driver.driverId}>
                <input checked={selectedDriverId === driver.driverId} disabled={submitting} name="driver" onChange={() => setSelectedDriverId(driver.driverId)} type="radio" value={driver.driverId} />
                <span><Bike size={19} /></span>
                <div><strong>{driver.firstName} {driver.lastName}</strong><small>{driver.phone} · {driver.vehicleType ?? "Véhicule non renseigné"}</small></div>
                <em>Disponible</em>
              </label>
            ))}
          </div>
        )}
        {(submitError || !eligible) && <p className="assignment-error" role="alert">{submitError ?? "Cette livraison ne peut plus être affectée dans son état actuel."}</p>}
        <footer><button className="secondary-button" disabled={submitting} onClick={onClose} type="button">Annuler</button><button className="assign-button" disabled={!selectedDriverId || submitting || available.loading || !eligible} onClick={() => void assign()} type="button">{submitting ? "Affectation…" : "Affecter"}</button></footer>
      </section>
    </div>
  );
}
