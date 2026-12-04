import { createServerFn } from "@tanstack/react-start";
import { useSession, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { ggsCmsSaveSchema } from "./ggs-cms";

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
