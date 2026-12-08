import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  isAdminClientConfigured,
} from "@/lib/supabase-server";

/**
 * Rota de keep-alive para evitar que o plano gratuito (Free Tier) do Supabase
 * pause o banco de dados por inatividade após alguns dias sem uso.
 *
 * É chamada automaticamente a cada 3 dias pelo Cron Job da Vercel (configurado em vercel.json),
 * realizando uma consulta leve apenas para manter a conexão ativa sem expor dados.
 */
export async function GET() {
  try {
    if (!isAdminClientConfigured()) {
      return NextResponse.json(
        { ok: false, reason: "Supabase não configurado." },
        { status: 200 }
      );
    }

    const adminClient = createAdminSupabaseClient();

    // Consulta mínima (apenas 1 registro, sem retornar dados sensíveis) para registrar atividade no banco
    const { error } = await adminClient
      .from("profiles")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Supabase ativo",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao verificar Supabase.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
