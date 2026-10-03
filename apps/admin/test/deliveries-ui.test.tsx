import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DeliveryDashboard } from "@/components/dashboard/delivery-dashboard";
import { DeliveriesView } from "@/components/deliveries/deliveries-view";
import { deliveryFixture, deliveryWithStatus } from "@/test/delivery-fixture";

const baseProps = {
  selectedStatus: undefined,
  loading: false,
  error: null,
  onStatusChange: vi.fn(),
  onRetry: vi.fn(),
};

describe("deliveries UI", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/admin/deliveries");
    vi.clearAllMocks();
  });

  it("renders the real list and requests a server status filter", () => {
    const onStatusChange = vi.fn();
    render(<DeliveriesView {...baseProps} deliveries={[deliveryFixture()]} onStatusChange={onStatusChange} />);
    expect(screen.getByText("JMK-20261003-ABC123")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Affectée" }));
    expect(onStatusChange).toHaveBeenCalledWith("ASSIGNED");
  });

  it("searches the loaded list locally", () => {
    render(<DeliveriesView {...baseProps} deliveries={[deliveryFixture(), deliveryFixture({ id: "other", trackingNumber: "JMK-MOUSSA", recipientName: "Moussa Fall" })]} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Moussa" } });
    expect(screen.getByText("JMK-MOUSSA")).toBeInTheDocument();
    expect(screen.queryByText("JMK-20261003-ABC123")).not.toBeInTheDocument();
  });

  it("opens a detail panel using the selected list row", () => {
    render(<DeliveriesView {...baseProps} deliveries={[deliveryFixture()]} />);
    fireEvent.click(screen.getByRole("button", { name: "Voir JMK-20261003-ABC123" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Awa Ndiaye")).toBeInTheDocument();
    expect(within(dialog).getByText(/2.000 FCFA/)).toBeInTheDocument();
    expect(within(dialog).getByText("Non assigné")).toBeInTheDocument();
  });

  it("focuses and closes the detail dialog with Escape", () => {
    render(<DeliveriesView {...baseProps} deliveries={[deliveryFixture()]} />);
    const opener = screen.getByRole("button", { name: "Voir JMK-20261003-ABC123" });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole("button", { name: "Fermer le détail" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("shows empty and error states with a working retry", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DeliveriesView {...baseProps} deliveries={[]} />);
    expect(screen.getByText("Aucune livraison trouvée.")).toBeInTheDocument();
    rerender(<DeliveriesView {...baseProps} deliveries={[]} error="Backend indisponible" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("refreshes the successful list manually", () => {
    const onRetry = vi.fn();
    render(<DeliveriesView {...baseProps} deliveries={[deliveryFixture()]} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("delivery dashboard", () => {
  it("renders real counts and links recent deliveries to their detail", () => {
    const deliveries = [deliveryWithStatus("PENDING", 1), deliveryWithStatus("ASSIGNED", 2), deliveryWithStatus("DELIVERED", 3)];
    render(<DeliveryDashboard deliveries={deliveries} error={null} loading={false} onRetry={vi.fn()} />);
    const stats = screen.getByRole("region", { name: "Statistiques livraisons" });
    expect(within(stats).getByText("3")).toBeInTheDocument();
    expect(within(stats).getAllByText("1")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /JMK-PENDING-1/ })).toHaveAttribute("href", `/admin/deliveries?delivery=${deliveries[0].id}`);
  });
});
