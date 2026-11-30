import { NextRequest, NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getAuthenticatedProfile,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";

const ALLOWED_GAME_TYPES = new Set(["quiz", "eletronica", "memorizacao"]);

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
    const gameType =
      typeof body.game_type === "string" && ALLOWED_GAME_TYPES.has(body.game_type)
        ? body.game_type
        : "quiz";

    const activityTitle =
      typeof body.activity_title === "string"
        ? body.activity_title.trim().slice(0, 140)
        : null;

    const scoreXp =
      gameType === "memorizacao"
        ? 0
        : Math.max(0, Math.min(500, Math.floor(Number(body.score_xp) || 0)));

    const correctCount = Math.max(0, Math.floor(Number(body.correct_count) || 0));
    const errorCount = Math.max(0, Math.floor(Number(body.error_count) || 0));
    const durationSeconds = Math.max(
      0,
      Math.min(86400, Math.floor(Number(body.duration_seconds) || 0))
    );
    const completed = body.completed !== false;

    const supabase = await createServerSupabaseClient();

    const { error: insertError } = await supabase
      .from("activity_attempts")
      .insert({
        user_id: userId,
        game_type: gameType,
        activity_title: activityTitle,
        score_xp: scoreXp,
        correct_count: correctCount,
        error_count: errorCount,
        duration_seconds: durationSeconds,
        completed,
      });

    if (insertError) {
      return NextResponse.json(
        { error: "Erro ao registrar tentativa: " + insertError.message },
        { status: 500 }
      );
    }

    let updatedXp = profile.xp;
    if (scoreXp > 0) {
      const { data: newXp } = await supabase.rpc("add_my_xp", {
        points: scoreXp,
      });
      if (typeof newXp === "number") {
        updatedXp = newXp;
      }

      try {
        await supabase.from("rankings").insert({
          player_name: profile.name,
          game_type: gameType,
          score: scoreXp,
          duration_seconds: durationSeconds,
        });
      } catch {
        // Tabela rankings opcional
      }
    }

    return NextResponse.json({
      saved: true,
      xp: updatedXp,
    });
  } catch {
    return NextResponse.json({ saved: false }, { status: 200 });
  }
}
