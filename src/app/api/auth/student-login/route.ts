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
            "Configuração do servidor incompleta. Verifique NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY no .env.local.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const rawNameOrUsername =
      typeof body.name === "string"
        ? body.name
        : typeof body.username === "string"
        ? body.username
        : "";
    const rawPin = typeof body.pin === "string" ? body.pin : "";

    const username = normalizeStudentUsername(rawNameOrUsername);
    const pin = rawPin.trim();

    if (!username || username.length < 2) {
      return NextResponse.json(
        { error: "Informe seu nome para entrar." },
        { status: 400 }
      );
    }

    if (!validatePinFormat(pin)) {
      return NextResponse.json(
        { error: "O PIN deve conter de 4 a 6 dígitos numéricos." },
        { status: 400 }
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "local";
    const rateLimitKey = `${clientIp}:${username}`;

    const rateCheck = checkPinRateLimit(rateLimitKey);
    if (!rateCheck.allowed) {
      const minutes = Math.ceil(rateCheck.retryAfterSeconds / 60);
      return NextResponse.json(
        {
          error: `Muitas tentativas incorretas. Aguarde ${minutes} min e tente novamente.`,
        },
        { status: 429 }
      );
    }

    const adminClient = createAdminSupabaseClient();
    const { data: studentProfile, error: lookupError } = await adminClient
      .from("profiles")
      .select("id, role, name, username, turma, xp, is_active")
      .eq("username", username)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json(
        { error: "Erro ao verificar usuário no banco de dados." },
        { status: 500 }
      );
    }

    if (!studentProfile || studentProfile.role !== "student") {
      recordFailedPinAttempt(rateLimitKey);
      return NextResponse.json(
        { error: "Nome ou PIN inválido." },
        { status: 401 }
      );
    }

    if (!studentProfile.is_active) {
      return NextResponse.json(
        { error: "Esta conta de aluno está desativada. Fale com o professor." },
        { status: 403 }
      );
    }

    const derivedPassword = deriveStudentPassword(username, pin);
    const syntheticEmail = buildStudentSyntheticEmail(username);

    const supabase = await createServerSupabaseClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: syntheticEmail,
      password: derivedPassword,
    });

    if (signInError) {
      const attempt = recordFailedPinAttempt(rateLimitKey);
      if (attempt.blocked) {
        return NextResponse.json(
          { error: "Muitas tentativas incorretas. Acesso bloqueado por 5 minutos." },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error: `PIN incorreto. Você ainda tem ${attempt.remainingAttempts} tentativa(s).`,
        },
        { status: 401 }
      );
    }

    resetPinRateLimit(rateLimitKey);

    return NextResponse.json({
      profile: studentProfile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno no login do aluno.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
