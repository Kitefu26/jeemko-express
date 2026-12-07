"use client";

import { Bike, RefreshCw, UserRound } from "lucide-react";

import type { AvailableDriver } from "@/lib/drivers/types";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

interface AvailableDriversViewProps {
  drivers: AvailableDriver[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function AvailableDriversView({ drivers, loading, error, onRetry }: AvailableDriversViewProps) {
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "24px", gap: "24px" }}>
        <div>
          <span className="eyebrow">Équipe terrain</span>
          <h2>Livreurs disponibles</h2>
          <p style={{ color: "var(--color-muted)" }}>
            Profils actifs signalés comme disponibles par le backend.
          </p>
        </div>
        <Button variant="secondary" onClick={onRetry} disabled={loading} icon={<RefreshCw size={17} />}>
          Actualiser
        </Button>
      </div>
      {loading && (
        <Card padding="lg">
          <CardContent className="text-center">
            <span className="loader mr-2" /> Chargement des livreurs…
          </CardContent>
        </Card>
      )}
      {!loading && error && (
        <Card variant="bordered" padding="lg">
          <CardContent className="text-center text-[var(--color-error)]">
            <strong>Chargement impossible</strong>
            <p>{error}</p>
            <Button variant="secondary" onClick={onRetry} type="button">
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}
      {!loading && !error && drivers.length === 0 && (
        <Card padding="lg">
          <CardContent className="text-center text-[var(--color-muted)]">
            <strong>Aucun livreur disponible.</strong>
            <p>Actualisez la liste lorsque l&apos;équipe terrain est prête.</p>
          </CardContent>
        </Card>
      )}
      {!loading && !error && drivers.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "18px",
          }}>
          {drivers.map((driver) => (
            <Card key={driver.driverId} padding="md">
              <CardHeader>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span
                    style={{
                      display: "grid",
                      width: "46px",
                      height: "46px",
                      placeItems: "center",
                      color: "var(--color-primary)",
                      borderRadius: "14px",
                      background: "#f6e8d9",
                    }}
                  >
                    <UserRound size={21} />
                  </span>
                  <div>
                    <CardTitle>{driver.firstName} {driver.lastName}</CardTitle>
                    <p
                      style={{ color: "var(--color-muted)", fontSize: "0.76rem" }}
                    >
                      {driver.phone}
                    </p>
                  </div>
                  <Badge variant="success" dot>Disponible</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <dl
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px",
                  }}>
                  <div>
                    <dt
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        color: "var(--color-muted)",
                        fontSize: "0.67rem",
                        fontWeight: "750",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      <Bike size={15} /> Véhicule
                    </dt>
                    <dd
                      style={{
                        marginTop: "6px",
                        overflow: "hidden",
                        fontSize: "0.8rem",
                        fontWeight: "750",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>
                      {driver.vehicleType ?? "Non renseigné"}
                    </dd>
                  </div>
                  <div>
                    <dt
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        color: "var(--color-muted)",
                        fontSize: "0.67rem",
                        fontWeight: "750",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Immatriculation
                    </dt>
                    <dd
                      style={{
                        marginTop: "6px",
                        overflow: "hidden",
                        fontSize: "0.8rem",
                        fontWeight: "750",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>
                      {driver.vehicleRegistration ?? "Non renseignée"}
                    </dd>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <dt
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        color: "var(--color-muted)",
                        fontSize: "0.67rem",
                        fontWeight: "750",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Driver ID
                    </dt>
                    <dd
                      style={{
                        marginTop: "6px",
                        overflow: "hidden",
                        fontSize: "0.8rem",
                        fontWeight: "750",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={driver.driverId}
                    >
                      {driver.driverId}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}