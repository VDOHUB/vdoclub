"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";

function fail(message: string): never {
  redirect(`/app/perfil?error=${encodeURIComponent(message)}`);
}

// Edição dos próprios dados depois do cadastro: nome, telefone e (fornecedor) categorias.
// Papel e status continuam protegidos pelo trigger de privilégios no banco.
export async function updateProfile(formData: FormData) {
  const session = await getSessionProfile();
  if (!session) redirect("/login");
  const { supabase, profile, user } = session;

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (name.length < 2) fail("Informe seu nome.");
  if (phone.length < 8) fail("Informe um telefone válido.");

  const categoryIds = Array.from(new Set(formData.getAll("category_ids").map(String).filter(Boolean)));
  if (profile.role === "supplier" && categoryIds.length === 0) {
    fail("Selecione ao menos uma categoria.");
  }

  const { error } = await supabase.from("profiles").update({ name, phone }).eq("id", user.id);
  if (error) fail(error.message);

  if (profile.role === "supplier") {
    const { error: delError } = await supabase.from("supplier_categories").delete().eq("supplier_id", user.id);
    if (delError) fail(delError.message);
    const { error: insError } = await supabase
      .from("supplier_categories")
      .insert(categoryIds.map((category_id) => ({ supplier_id: user.id, category_id })));
    if (insError) fail(insError.message);
  }

  revalidatePath("/app", "layout");
  redirect("/app/perfil?saved=1");
}
