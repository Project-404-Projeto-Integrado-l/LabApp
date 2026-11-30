import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isAdminClientConfigured,
} from "@/lib/supabase-server";
import {
  buildStudentSyntheticEmail,
  deriveStudentPassword,
  normalizeStudentUsername,
  validatePinFormat,
} from "@/lib/auth-pin";
import {
  checkPinRateLimit,
  recordFailedPinAttempt,
  resetPinRateLimit,
} from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    if (!isAdminClientConfigured()) {
      return NextResponse.json(
        {
          error:
            "Configuração do servidor incompleta. Verifique as chaves do Supabase na Vercel ou .env.local.",
        },
        { status: 503 }
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "local";
    const rateLimitKey = `register:${clientIp}`;

    const rateCheck = checkPinRateLimit(rateLimitKey);
    if (!rateCheck.allowed) {
      const minutes = Math.ceil(rateCheck.retryAfterSeconds / 60);
      return NextResponse.json(
        {
          error: `Muitas tentativas de cadastro. Aguarde ${minutes} min e tente novamente.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawName = typeof body.name === "string" ? body.name.trim() : "";
    const rawPin = typeof body.pin === "string" ? body.pin.trim() : "";
    const rawTurma = typeof body.turma === "string" ? body.turma.trim() : "";

    if (rawName.length < 2) {
      return NextResponse.json(
        { error: "Informe seu nome completo ou apelido (mínimo 2 caracteres)." },
        { status: 400 }
      );
    }

    const username = normalizeStudentUsername(rawName);
    if (username.length < 2) {
      return NextResponse.json(
        { error: "Informe um nome válido usando letras ou números." },
        { status: 400 }
      );
    }

    if (!validatePinFormat(rawPin)) {
      return NextResponse.json(
        { error: "O PIN deve conter de 4 a 6 dígitos numéricos." },
        { status: 400 }
      );
    }

    const adminClient = createAdminSupabaseClient();

    const { data: existingProfile, error: checkError } = await adminClient
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (checkError) {
      return NextResponse.json(
        { error: "Erro ao verificar disponibilidade do nome." },
        { status: 500 }
      );
    }

    if (existingProfile) {
      recordFailedPinAttempt(rateLimitKey);
      return NextResponse.json(
        {
          error:
            "Já existe um aluno cadastrado com esse nome. Adicione seu sobrenome ou acesse pela aba Entrar.",
        },
        { status: 409 }
      );
    }

    const derivedPassword = deriveStudentPassword(username, rawPin);
    const syntheticEmail = buildStudentSyntheticEmail(username);
    const cleanTurma = rawTurma ? rawTurma : null;

    const { data: createdAuth, error: createAuthError } =
      await adminClient.auth.admin.createUser({
        email: syntheticEmail,
        password: derivedPassword,
        email_confirm: true,
        user_metadata: {
          name: rawName,
          username,
          turma: cleanTurma,
        },
        app_metadata: {
          role: "student",
        },
      });

    if (createAuthError || !createdAuth.user) {
      return NextResponse.json(
        {
          error:
            "Não foi possível concluir seu cadastro: " +
            (createAuthError?.message || ""),
        },
        { status: 500 }
      );
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: createdAuth.user.id,
          role: "student",
          name: rawName,
          username,
          turma: cleanTurma,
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

    const supabase = await createServerSupabaseClient();
    await supabase.auth.signInWithPassword({
      email: syntheticEmail,
      password: derivedPassword,
    });

    resetPinRateLimit(rateLimitKey);

    return NextResponse.json({ profile }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao cadastrar aluno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
