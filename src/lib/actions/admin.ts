"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";

async function requireAdmin() {
  const session = await getSessionProfile();
  if (!session || session.profile.role !== "admin") redirect("/login");
  return session;
}

export async function approveProfile(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));
  await session.supabase
    .from("profiles")
    .update({ status: "approved", approved_by: session.user.id, approved_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/aprovacoes");
}

export async function rejectProfile(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));
  await session.supabase
    .from("profiles")
    .update({ status: "rejected", approved_by: session.user.id, approved_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/aprovacoes");
}

export async function approveRating(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));
  await session.supabase
    .from("ratings")
    .update({ status: "approved", reviewed_by: session.user.id })
    .eq("id", id);
  revalidatePath("/admin/avaliacoes");
}

export async function rejectRating(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));
  await session.supabase
    .from("ratings")
    .update({ status: "rejected", reviewed_by: session.user.id })
    .eq("id", id);
  revalidatePath("/admin/avaliacoes");
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createCategory(formData: FormData) {
  const session = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await session.supabase
    .from("categories")
    .insert({ name, slug: slugify(name), created_by: session.user.id });
  revalidatePath("/admin/categorias");
}

export async function toggleCategory(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));
  const active = formData.get("active") === "true";
  await session.supabase.from("categories").update({ active: !active }).eq("id", id);
  revalidatePath("/admin/categorias");
}


// Exclui uma conta cadastrada errada (só arquiteto/fornecedor) e os arquivos dela no Storage.
export async function deleteUser(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id"));

  const { data, error } = await session.supabase.rpc("admin_delete_user", { target: id });
  if (error) redirect(`/admin/usuarios?error=${encodeURIComponent(error.message)}`);

  // Limpeza dos arquivos: se alguma falhar, a conta já foi removida e sobra só um arquivo solto.
  for (const [bucket, paths] of Object.entries(data ?? {})) {
    if (paths.length > 0) await session.supabase.storage.from(bucket).remove(paths).catch(() => {});
  }

  revalidatePath("/admin/usuarios");
  redirect("/admin/usuarios?deleted=1");
}
