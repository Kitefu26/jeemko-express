import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AvailableDriversView } from "@/components/drivers/available-drivers-view";
import { DriverAssignmentDialog } from "@/components/deliveries/driver-assignment-dialog";
import { DeliveriesView } from "@/components/deliveries/deliveries-view";
import { AdminApiError } from "@/lib/api/admin-api-client";
import { DELIVERY_STATUSES } from "@/lib/deliveries/types";
import { deliveryFixture } from "@/test/delivery-fixture";
import { driverFixture } from "@/test/driver-fixture";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const deliveriesProps = {
  selectedStatus: undefined,
  loading: false,
  error: null,
  onStatusChange: vi.fn(),
  onRetry: vi.fn(),
};

describe("available drivers page", () => {
  it("renders loading, empty, and error/retry states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<AvailableDriversView drivers={[]} error={null} loading onRetry={onRetry} />);
    expect(screen.getByText("Chargement des livreurs…")).toBeInTheDocument();
    rerender(<AvailableDriversView drivers={[]} error={null} loading={false} onRetry={onRetry} />);
    expect(screen.getByText("Aucun livreur disponible.")).toBeInTheDocument();
    rerender(<AvailableDriversView drivers={[]} error="Backend indisponible" loading={false} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows only fields returned by the available driver contract", () => {
    render(<AvailableDriversView drivers={[driverFixture()]} error={null} loading={false} onRetry={vi.fn()} />);
    expect(screen.getByText("Moussa Fall")).toBeInTheDocument();
    expect(screen.getByText("DK-1234-AA")).toBeInTheDocument();
    expect(screen.getByText("Disponible")).toBeInTheDocument();
  });
});

describe("driver assignment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each(["PENDING", "CONFIRMED"] as const)("opens assignment for %s from the list", async (status) => {
    const delivery = deliveryFixture({ status });
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ drivers: [driverFixture()] })));
    render(<DeliveriesView {...deliveriesProps} deliveries={[delivery]} />);
    fireEvent.click(screen.getByRole("button", { name: `Affecter ${delivery.trackingNumber}` }));
    expect(screen.getByRole("dialog", { name: `Affecter ${delivery.trackingNumber}` })).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: /Moussa Fall/ })).toBeInTheDocument();
  });

  it.each(DELIVERY_STATUSES.filter((status) => status !== "PENDING" && status !== "CONFIRMED"))(
    "hides assignment for %s",
    (status) => {
      const delivery = deliveryFixture({ status });
      render(<DeliveriesView {...deliveriesProps} deliveries={[delivery]} />);
      expect(screen.queryByRole("button", { name: `Affecter ${delivery.trackingNumber}` })).not.toBeInTheDocument();
    },
  );

  it("assigns a selected driver once and refreshes deliveries and drivers", async () => {
    const delivery = deliveryFixture();
    const driver = driverFixture();
    let resolveAssignment!: (response: Response) => void;
    const assignmentResponse = new Promise<Response>((resolve) => {
      resolveAssignment = resolve;
    });
    const fetcher = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("/assign")) return assignmentResponse;
      return Response.json({ drivers: [driver] });
    });
    vi.stubGlobal("fetch", fetcher);
    const onSuccess = vi.fn();
    render(<DriverAssignmentDialog delivery={delivery} onClose={vi.fn()} onConflict={vi.fn()} onSuccess={onSuccess} />);

    const assignButton = screen.getByRole("button", { name: "Affecter" });
    expect(assignButton).toBeDisabled();
    fireEvent.click(await screen.findByRole("radio", { name: /Moussa Fall/ }));
    fireEvent.click(assignButton);
    fireEvent.click(assignButton);
    expect(fetcher.mock.calls.filter(([url]) => String(url).includes("/assign"))).toHaveLength(1);
    resolveAssignment(Response.json({ delivery: { ...delivery, status: "ASSIGNED", driverId: driver.driverId, assignedAt: "2026-10-03T12:00:00.000Z" } }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    await waitFor(() => expect(fetcher.mock.calls.filter(([url]) => String(url).includes("/available")).length).toBeGreaterThanOrEqual(2));
  });

  it("keeps the dialog coherent on 409 and refreshes both data sources", async () => {
    const delivery = deliveryFixture();
    const driver = driverFixture();
    const fetcher = vi.fn(async (input: string | URL | Request) => {
      if (String(input).includes("/assign")) {
        return Response.json({ message: "Cette affectation n’est plus possible." }, { status: 409 });
      }
      return Response.json({ drivers: [driver] });
    });
    vi.stubGlobal("fetch", fetcher);
    const onConflict = vi.fn();
    render(<DriverAssignmentDialog delivery={delivery} onClose={vi.fn()} onConflict={onConflict} onSuccess={vi.fn()} />);
    fireEvent.click(await screen.findByRole("radio", { name: /Moussa Fall/ }));
    fireEvent.click(screen.getByRole("button", { name: "Affecter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Cette affectation n’est plus possible.");
    expect(screen.getByRole("button", { name: "Affecter" })).toBeDisabled();
    expect(onConflict).toHaveBeenCalledOnce();
    await waitFor(() => expect(fetcher.mock.calls.filter(([url]) => String(url).includes("/available")).length).toBeGreaterThanOrEqual(2));
  });

  it("supports keyboard closing and blocks a delivery made ineligible", async () => {
    const onClose = vi.fn();
    const fetcher = vi.fn(async () => Response.json({ drivers: [driverFixture()] }));
    vi.stubGlobal("fetch", fetcher);
    const { rerender } = render(
      <DriverAssignmentDialog delivery={deliveryFixture()} onClose={onClose} onConflict={vi.fn()} onSuccess={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Fermer l’affectation" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();

    rerender(
      <DriverAssignmentDialog delivery={deliveryFixture({ status: "ASSIGNED" })} onClose={onClose} onConflict={vi.fn()} onSuccess={vi.fn()} />,
    );
    fireEvent.click(await screen.findByRole("radio", { name: /Moussa Fall/ }));
    expect(screen.getByRole("button", { name: "Affecter" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("ne peut plus être affectée");
  });

  it("exposes the 409 error type used by the dialog", () => {
    expect(new AdminApiError(409, "Conflit")).toMatchObject({ status: 409 });
  });
});
