import { createServerFn } from "@tanstack/react-start";
import { useSession, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { ggsCmsSaveSchema, ggsDiscountListSchema } from "./ggs-cms";
import { daftarHari, diskonUntukPenjualan, ggsSaleSchema, ggsSaleItemSchema, rentangHariJakarta, rentangPeriodeJakarta, totalPenjualan, type GgsSale } from "./ggs-kasir";
import { jakartaToday } from "../../scripts/ggs-hair-studio/diskon";
import bawaanDiskon from "../../scripts/ggs-hair-studio/diskon.json";

async function sesiAdminGgs() {
  const { kunciSesiAdminGgs } = await import("./ggs-admin.server");
  setResponseHeader("Cache-Control", "private, no-store");
  return useSession<{ ggsAdmin?: boolean }>({
    name: "ggs-admin-session", password: kunciSesiAdminGgs(process.env["LOVABLE_API_KEY"] ?? ""), maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
  });
}

async function wajibAdmin() {
  const session = await sesiAdminGgs();
  if (session.data.ggsAdmin !== true) throw new Error("Silakan masuk sebagai admin GGS.");
}

export const statusAdminGgs = createServerFn({ method: "GET" }).handler(async () => {
  const session = await sesiAdminGgs();
  return { unlocked: session.data.ggsAdmin === true };
});

export const masukAdminGgs = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: z.string().min(1).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { cocokkanSandiAdminGgs } = await import("./ggs-admin.server");
    if (!cocokkanSandiAdminGgs(data.password)) {
      await new Promise((r) => setTimeout(r, 500));
      return { ok: false };
    }
    const session = await sesiAdminGgs();
    await session.update({ ggsAdmin: true });
    return { ok: true };
  });

export const keluarAdminGgs = createServerFn({ method: "POST" }).handler(async () => {
  const session = await sesiAdminGgs();
  await session.clear();
  return { ok: true };
});

export const muatCmsGgs = createServerFn({ method: "GET" }).handler(async () => {
  await wajibAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("ggs_cms").select("key, data, updated_at");
  if (error) throw new Error("Data CMS GGS belum bisa dimuat.");
  return (data ?? []).map((r) => ({ key: r.key, data: JSON.stringify(r.data), updatedAt: r.updated_at }));
});

export const simpanCmsGgs = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ggsCmsSaveSchema.parse(input))
  .handler(async ({ data }) => {
    await wajibAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("ggs_cms")
      .upsert({ key: data.key, data: data.data, updated_at: new Date().toISOString() });
    if (error) throw new Error("Gagal menyimpan. Coba lagi.");
    return { ok: true };
  });

// Cashier (menu "Kasir"): every call checks the admin session, then uses the service client.
export const catatPenjualanGgs = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ggsSaleSchema.parse(input))
  .handler(async ({ data }) => {
    await wajibAdmin();
    const total = totalPenjualan(data.items);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.discountId) {
      const { data: row, error } = await supabaseAdmin.from("ggs_cms").select("data").eq("key", "diskon").maybeSingle();
      if (error) throw new Error("Diskon belum bisa diperiksa. Coba lagi.");
      const list = ggsDiscountListSchema.parse(row?.data ?? bawaanDiskon);
      if (!diskonUntukPenjualan(list, data.discountId, data.studio, data.items, jakartaToday()))
        throw new Error("Diskon tidak berlaku untuk studio, tanggal, atau item pesanan ini.");
    }
    const { error } = await supabaseAdmin.from("ggs_sales").insert({
      studio: data.studio, customer: data.customer, staff_id: data.staffId, items: data.items, total,
      paid: data.payment === "tunai" ? data.paid : total, payment: data.payment, note: data.note,
      discount_id: data.discountId ?? null,
    });
    if (error) throw new Error("Transaksi gagal disimpan. Coba lagi.");
    return { ok: true, total };
  });

export const daftarPenjualanGgs = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input))
  .handler(async ({ data }): Promise<GgsSale[]> => {
    await wajibAdmin();
    const { from, to } = rentangHariJakarta(data.date);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.from("ggs_sales")
      .select("id, created_at, studio, customer, staff_id, items, total, paid, payment, note, discount_id")
      .gte("created_at", from).lt("created_at", to).order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error("Transaksi belum bisa dimuat.");
    return (rows ?? []).map((r) => ({
      id: r.id, createdAt: r.created_at, studio: r.studio as GgsSale["studio"], customer: r.customer, staffId: r.staff_id,
      items: z.array(ggsSaleItemSchema).catch([]).parse(r.items), total: r.total, paid: r.paid,
      payment: r.payment as GgsSale["payment"], note: r.note, discountId: r.discount_id ?? "",
    }));
  });

export const batalkanPenjualanGgs = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    await wajibAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("ggs_sales").delete().eq("id", data.id);
    if (error) throw new Error("Transaksi gagal dibatalkan.");
    return { ok: true };
  });

const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Every transaction in a period (at most a year), for the admin dashboard. */
export const rekapPenjualanGgs = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ from: tanggal, to: tanggal })
    .refine((v) => v.from <= v.to && daftarHari(v.from, v.to).length <= 366, { message: "Rentang tanggal paling lama satu tahun." }).parse(input))
  .handler(async ({ data }): Promise<GgsSale[]> => {
    await wajibAdmin();
    const { from, to } = rentangPeriodeJakarta(data.from, data.to);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sales: GgsSale[] = [];
    for (let page = 0; page < 20; page += 1) {
      const { data: rows, error } = await supabaseAdmin.from("ggs_sales")
        .select("id, created_at, studio, customer, staff_id, items, total, paid, payment, note, discount_id")
        .gte("created_at", from).lt("created_at", to).order("created_at", { ascending: false }).order("id")
        .range(page * 1000, page * 1000 + 999);
      if (error) throw new Error("Transaksi belum bisa dimuat.");
      for (const r of rows ?? []) sales.push({
        id: r.id, createdAt: r.created_at, studio: r.studio as GgsSale["studio"], customer: r.customer, staffId: r.staff_id,
        items: z.array(ggsSaleItemSchema).catch([]).parse(r.items), total: r.total, paid: r.paid,
        payment: r.payment as GgsSale["payment"], note: r.note, discountId: r.discount_id ?? "",
      });
      if ((rows ?? []).length < 1000) break;
    }
    return sales;
  });
