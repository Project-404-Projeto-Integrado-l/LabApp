import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAdminSession,
} from "@/lib/supabase-server";
import {
  buildStudentSyntheticEmail,
  deriveStudentPassword,
  normalizeStudentUsername,
  validatePinFormat,
} from "@/lib/auth-pin";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const adminClient = createAdminSupabaseClient();
    const { data, error } = await adminClient
      .from("profiles")
      .select("id, role, name, username, turma, xp, is_active, created_at, updated_at")
      .eq("role", "student")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Erro ao listar alunos: " + error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ students: data || [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao buscar alunos.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rawUsername = typeof body.username === "string" ? body.username : "";
    const turma = typeof body.turma === "string" ? body.turma.trim() : "";
    const pin = typeof body.pin === "string" ? body.pin.trim() : "";

    const username = normalizeStudentUsername(rawUsername);

    if (name.length < 2) {
      return NextResponse.json(
        { error: "O nome do aluno deve ter pelo menos 2 caracteres." },
        { status: 400 }
      );
    }

    if (username.length < 3) {
      return NextResponse.json(
        { error: "O usuário/matrícula deve ter pelo menos 3 caracteres válidos." },
        { status: 400 }
      );
    }

    if (!validatePinFormat(pin)) {
      return NextResponse.json(
        { error: "O PIN do aluno deve conter de 4 a 6 dígitos numéricos." },
        { status: 400 }
      );
    }

    const adminClient = createAdminSupabaseClient();

    const { data: existing } = await adminClient
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: `O usuário "${username}" já está cadastrado.` },
        { status: 409 }
      );
    }

    const derivedPassword = deriveStudentPassword(username, pin);
    const syntheticEmail = buildStudentSyntheticEmail(username);

    const { data: createdAuth, error: createAuthError } =
      await adminClient.auth.admin.createUser({
        email: syntheticEmail,
        password: derivedPassword,
        email_confirm: true,
        user_metadata: {
          name,
          username,
          turma: turma || null,
        },
        app_metadata: {
          role: "student",
        },
      });

    if (createAuthError || !createdAuth.user) {
      return NextResponse.json(
        { error: "Falha ao criar acesso no Supabase Auth: " + (createAuthError?.message || "") },
        { status: 500 }
      );
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: createdAuth.user.id,
          role: "student",
          name,
          username,
          turma: turma || null,
          xp: 0,
          is_active: true,
        },
        { onConflict: "id" }
      )
      .select("id, role, name, username, turma, xp, is_active, created_at, updated_at")
      .single();

    if (profileError) {
      await adminClient.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json(
        { error: "Erro ao salvar perfil do aluno: " + profileError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ student: profile }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno ao cadastrar aluno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
