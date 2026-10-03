import { MapPin, Package, Phone, UserRound, X } from "lucide-react";

import { useDialogKeyboard } from "@/components/use-dialog-keyboard";
import { StatusBadge } from "@/components/deliveries/status-badge";
import { formatDeliveryDate, formatXof, shortId } from "@/lib/deliveries/formatters";
import type { AdminDelivery } from "@/lib/deliveries/types";

export function DeliveryDetail({ delivery, onClose }: { delivery: AdminDelivery; onClose(): void }) {
  const dialogRef = useDialogKeyboard<HTMLElement>(onClose);

  return (
    <div className="detail-backdrop" role="presentation" onMouseDown={onClose}>
      <aside aria-label={`Détail ${delivery.trackingNumber}`} aria-modal="true" className="delivery-detail" ref={dialogRef} role="dialog" onMouseDown={(event) => event.stopPropagation()}>
        <header>
          <div><span className="eyebrow">Détail livraison</span><h2>{delivery.trackingNumber}</h2></div>
          <button aria-label="Fermer le détail" onClick={onClose} type="button"><X size={20} /></button>
        </header>
        <StatusBadge status={delivery.status} />
        <section className="detail-section">
          <h3><UserRound size={17} /> Client et destinataire</h3>
          <dl>
            <div><dt>Client</dt><dd title={delivery.customerId}>{shortId(delivery.customerId)}</dd></div>
            <div><dt>Destinataire</dt><dd>{delivery.recipientName}</dd></div>
            <div><dt><Phone size={14} /> Téléphone</dt><dd>{delivery.recipientPhone}</dd></div>
          </dl>
        </section>
        <section className="detail-section">
          <h3><MapPin size={17} /> Trajet</h3>
          <div className="detail-route">
            <div><span>Départ</span><strong>{delivery.pickupAddress}</strong><small>Localité {shortId(delivery.pickupLocalityId)}</small></div>
            <div><span>Destination</span><strong>{delivery.deliveryAddress}</strong><small>Localité {shortId(delivery.deliveryLocalityId)}</small></div>
          </div>
        </section>
        <section className="detail-section">
          <h3><Package size={17} /> Colis et tarif</h3>
          <dl>
            <div><dt>Type</dt><dd>{delivery.packageType ?? "Non renseigné"}</dd></div>
            <div><dt>Poids</dt><dd>{delivery.packageWeight ? `${delivery.packageWeight} kg` : "Non renseigné"}</dd></div>
            <div><dt>Prix</dt><dd className="detail-price">{formatXof(delivery.price)}</dd></div>
            <div><dt>Livreur</dt><dd title={delivery.driverId ?? undefined}>{delivery.driverId ? shortId(delivery.driverId) : "Non assigné"}</dd></div>
          </dl>
          {delivery.packageDescription && <p>{delivery.packageDescription}</p>}
          {delivery.customerNotes && <p><strong>Notes :</strong> {delivery.customerNotes}</p>}
        </section>
        <section className="detail-section detail-section--dates">
          <h3>Chronologie disponible</h3>
          <dl>
            <div><dt>Créée</dt><dd>{formatDeliveryDate(delivery.createdAt)}</dd></div>
            <div><dt>Mise à jour</dt><dd>{formatDeliveryDate(delivery.updatedAt)}</dd></div>
            <div><dt>Affectée</dt><dd>{formatDeliveryDate(delivery.assignedAt)}</dd></div>
            <div><dt>Récupérée</dt><dd>{formatDeliveryDate(delivery.pickedUpAt)}</dd></div>
            <div><dt>Livrée</dt><dd>{formatDeliveryDate(delivery.deliveredAt)}</dd></div>
            <div><dt>Annulée</dt><dd>{formatDeliveryDate(delivery.cancelledAt)}</dd></div>
          </dl>
        </section>
      </aside>
    </div>
  );
}
