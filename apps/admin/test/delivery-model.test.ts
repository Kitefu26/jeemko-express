import { describe, expect, it } from "vitest";

import { calculateDeliveryCounts, isDeliveryInProgress, searchDeliveries } from "@/lib/deliveries/dashboard";
import { formatDeliveryDate, formatXof } from "@/lib/deliveries/formatters";
import { DELIVERY_STATUSES, DELIVERY_STATUS_META, parseAdminDeliveries } from "@/lib/deliveries/types";
import { deliveryFixture, deliveryWithStatus } from "@/test/delivery-fixture";

describe("admin delivery model", () => {
  it("parses the exact backend entity shape and rejects an unknown status", () => {
    expect(parseAdminDeliveries([deliveryFixture()])).toHaveLength(1);
    expect(() => parseAdminDeliveries([{ ...deliveryFixture(), status: "UNKNOWN" }])).toThrow("Invalid delivery status");
  });

  it("maps all nine statuses without fallback", () => {
    expect(Object.keys(DELIVERY_STATUS_META)).toEqual(DELIVERY_STATUSES);
    expect(DELIVERY_STATUSES).toHaveLength(9);
  });

  it("defines and counts in-progress deliveries centrally", () => {
    const deliveries = DELIVERY_STATUSES.map((status, index) => deliveryWithStatus(status, index + 1));
    expect((["ASSIGNED", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"] as const).every(isDeliveryInProgress)).toBe(true);
    expect(calculateDeliveryCounts(deliveries)).toEqual({ total: 9, pending: 1, inProgress: 4, delivered: 1 });
  });

  it("searches only loaded data on useful fields", () => {
    const deliveries = [deliveryFixture(), deliveryFixture({ id: "other", trackingNumber: "JMK-OTHER", recipientName: "Moussa Fall" })];
    expect(searchDeliveries(deliveries, "awa").map((item) => item.trackingNumber)).toEqual(["JMK-20261003-ABC123"]);
    expect(searchDeliveries(deliveries, "almadies")).toHaveLength(2);
  });

  it("formats the server price snapshot and readable dates", () => {
    expect(formatXof("2000.00").replace(/\s/g, " ")).toBe("2 000 FCFA");
    expect(formatDeliveryDate("2026-10-03T10:00:00.000Z")).not.toBe("—");
  });
});
