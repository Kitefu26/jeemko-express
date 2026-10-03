import { Bike, Package } from "lucide-react";

export function BrandLogo({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`brand-logo${inverse ? " brand-logo--inverse" : ""}`} aria-label="Jeem'ko Express">
      <span className="brand-logo__mark" aria-hidden="true">
        <Bike size={29} strokeWidth={2.4} />
        <Package className="brand-logo__parcel" size={12} />
      </span>
      <span className="brand-logo__name">
        <strong>Jeem’ko</strong>
        <small>Express</small>
      </span>
    </div>
  );
}
