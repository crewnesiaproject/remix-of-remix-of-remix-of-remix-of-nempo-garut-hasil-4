import { describe, expect, it } from "vitest";
import { ggsSaleSchema, kembalian, rentangHariJakarta, ringkasanPenjualan, totalPenjualan } from "./ggs-kasir";

const sale = { studio: "pria" as const, customer: "", staffId: "barber-1", note: "", items: [{ name: "Potong", price: 25000, qty: 2 }, { name: "Cuci", price: 10000, qty: 1 }] };

describe("GGS cashier", () => {
  it("adds up price times quantity", () => {
    expect(totalPenjualan(sale.items)).toBe(60000);
  });
  it("gives change only when more than the total was paid", () => {
    expect(kembalian(60000, 100000)).toBe(40000);
    expect(kembalian(60000, 60000)).toBe(0);
    expect(kembalian(60000, 50000)).toBe(0);
  });
  it("refuses cash below the total but accepts QRIS and transfer for the exact bill", () => {
    expect(ggsSaleSchema.safeParse({ ...sale, payment: "tunai", paid: 50000 }).success).toBe(false);
    expect(ggsSaleSchema.safeParse({ ...sale, payment: "tunai", paid: 60000 }).success).toBe(true);
    expect(ggsSaleSchema.safeParse({ ...sale, payment: "qris", paid: 0 }).success).toBe(true);
    expect(ggsSaleSchema.safeParse({ ...sale, payment: "tunai", paid: 60000, items: [] }).success).toBe(false);
  });
  it("sums the day per payment method", () => {
    expect(ringkasanPenjualan([{ total: 60000, payment: "tunai" }, { total: 85000, payment: "qris" }, { total: 15000, payment: "tunai" }]))
      .toEqual({ jumlah: 3, total: 160000, perBayar: { tunai: 75000, qris: 85000, transfer: 0 } });
  });
  it("covers the whole Garut day", () => {
    expect(rentangHariJakarta("2026-12-05")).toEqual({ from: "2026-12-04T17:00:00.000Z", to: "2026-12-05T17:00:00.000Z" });
  });
});
