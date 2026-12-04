// Browser-safe shapes and sums for the GGS cashier (admin CMS, menu "Kasir").
import { z } from "zod";

export const ggsSaleItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  price: z.number().int().min(0).max(100_000_000),
  qty: z.number().int().min(1).max(99),
});
export type GgsSaleItem = z.infer<typeof ggsSaleItemSchema>;

export const ggsSaleSchema = z.object({
  studio: z.enum(["pria", "wanita"]),
  customer: z.string().trim().max(80),
  staffId: z.string().max(60),
  items: z.array(ggsSaleItemSchema).min(1).max(50),
  payment: z.enum(["tunai", "qris", "transfer"]),
  paid: z.number().int().min(0).max(1_000_000_000),
  note: z.string().trim().max(200),
}).refine((s) => s.payment !== "tunai" || s.paid >= totalPenjualan(s.items), { message: "Uang diterima kurang dari total." });
export type GgsSaleInput = z.infer<typeof ggsSaleSchema>;

export type GgsSale = {
  id: string; createdAt: string; studio: "pria" | "wanita"; customer: string; staffId: string;
  items: GgsSaleItem[]; total: number; paid: number; payment: "tunai" | "qris" | "transfer"; note: string;
};

/** Price times quantity, added up over the whole cart. */
export const totalPenjualan = (items: { price: number; qty: number }[]) =>
  items.reduce((sum, i) => sum + i.price * i.qty, 0);

/** Change to hand back; never negative. */
export const kembalian = (total: number, paid: number) => Math.max(0, paid - total);

/** The day's takings: count, total, and total per payment method. */
export function ringkasanPenjualan(sales: { total: number; payment: GgsSale["payment"] }[]) {
  const perBayar = { tunai: 0, qris: 0, transfer: 0 };
  for (const s of sales) perBayar[s.payment] += s.total;
  return { jumlah: sales.length, total: sales.reduce((sum, s) => sum + s.total, 0), perBayar };
}

/** Start and end (exclusive) of a YYYY-MM-DD day in Garut time, as ISO instants. */
export function rentangHariJakarta(date: string) {
  const start = new Date(`${date}T00:00:00+07:00`);
  return { from: start.toISOString(), to: new Date(start.getTime() + 86400000).toISOString() };
}

export const rupiah = (value: number) => `Rp${Math.round(value).toLocaleString("id-ID")}`;
