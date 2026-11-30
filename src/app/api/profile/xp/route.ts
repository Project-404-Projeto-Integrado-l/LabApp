import { NextRequest, NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getAuthenticatedProfile,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json({ saved: false }, { status: 200 });
    }

    const { userId, profile } = await getAuthenticatedProfile();
    if (!userId || !profile) {
      return NextResponse.json({ saved: false }, { status: 200 });
    }

    const body = await request.json();
    const points = typeof body.points === "number" ? Math.floor(body.points) : 0;
    const gameType = typeof body.game_type === "string" ? body.game_type : "quiz";

    if (points <= 0 || points > 500) {
      return NextResponse.json(
        { error: "Pontuação de XP inválida." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data: newXp, error: rpcError } = await supabase.rpc("add_my_xp", {
      points,
    });

    if (rpcError) {
      return NextResponse.json(
        { error: "Erro ao salvar XP: " + rpcError.message },
        { status: 500 }
      );
    }

    try {
      await supabase.from("rankings").insert({
        player_name: profile.name,
        game_type: gameType,
        score: points,
      });
    } catch {
      // Tabela rankings opcional
    }

    return NextResponse.json({
      saved: true,
      xp: typeof newXp === "number" ? newXp : profile.xp + points,
    });
  } catch {
    return NextResponse.json({ saved: false }, { status: 200 });
  }
}
