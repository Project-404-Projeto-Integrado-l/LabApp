import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAdminSession,
} from "@/lib/supabase-server";
import { deriveStudentPassword, validatePinFormat } from "@/lib/auth-pin";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    const adminClient = createAdminSupabaseClient();

    const { data: existing, error: lookupError } = await adminClient
      .from("profiles")
      .select("id, role, username, name, turma, xp, is_active")
      .eq("id", id)
      .maybeSingle();

    if (lookupError || !existing || existing.role !== "student") {
      return NextResponse.json(
        { error: "Aluno não encontrado." },
        { status: 404 }
      );
    }

    const updates: Record<string, unknown> = {};

    if (typeof body.name === "string") {
      const cleanName = body.name.trim();
      if (cleanName.length < 2) {
        return NextResponse.json(
          { error: "O nome deve ter pelo menos 2 caracteres." },
          { status: 400 }
        );
      }
      updates.name = cleanName;
    }

    if (body.turma !== undefined) {
      updates.turma = typeof body.turma === "string" && body.turma.trim() ? body.turma.trim() : null;
    }

    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;
    }

    if (typeof body.xp === "number" && Number.isFinite(body.xp) && body.xp >= 0) {
      updates.xp = Math.floor(body.xp);
    }

    if (typeof body.pin === "string" && body.pin.trim().length > 0) {
      const cleanPin = body.pin.trim();
      if (!validatePinFormat(cleanPin)) {
        return NextResponse.json(
          { error: "O novo PIN deve conter de 4 a 6 dígitos numéricos." },
          { status: 400 }
        );
      }

      const newDerivedPassword = deriveStudentPassword(existing.username, cleanPin);
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(id, {
        password: newDerivedPassword,
      });

      if (authUpdateError) {
        return NextResponse.json(
          { error: "Erro ao atualizar PIN no Supabase Auth: " + authUpdateError.message },
          { status: 500 }
        );
      }
    }

    if (Object.keys(updates).length > 0) {
      const { data: updatedProfile, error: updateError } = await adminClient
        .from("profiles")
        .update(updates)
        .eq("id", id)
        .select("id, role, name, username, turma, xp, is_active, created_at, updated_at")
        .single();

      if (updateError) {
        return NextResponse.json(
          { error: "Erro ao atualizar dados do aluno: " + updateError.message },
          { status: 500 }
        );
      }

      return NextResponse.json({ student: updatedProfile });
    }

    return NextResponse.json({ student: existing });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao atualizar aluno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const adminClient = createAdminSupabaseClient();

    const { data: existing } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (!existing || existing.role !== "student") {
      return NextResponse.json(
        { error: "Aluno não encontrado." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(id);
    if (deleteError) {
      return NextResponse.json(
        { error: "Erro ao remover aluno: " + deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao remover aluno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
