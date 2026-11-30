import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getAuthenticatedProfile,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";
import {
  ActivityAttemptItem,
  calculateStarsForAttempt,
  EnrichedAttempt,
  evaluateStudentAchievements,
} from "@/lib/achievements";

export async function GET() {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json({
        attempts: [],
        completedCircuits: [],
        achievements: [],
        summary: {
          totalAttempts: 0,
          totalStars: 0,
          circuitsCompleted: 0,
          unlockedAchievements: 0,
        },
      });
    }

    const { userId, profile } = await getAuthenticatedProfile();
    if (!userId || !profile) {
      return NextResponse.json(
        { error: "Sessão não autenticada." },
        { status: 401 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("activity_attempts")
      .select(
        "id, game_type, activity_title, score_xp, correct_count, error_count, duration_seconds, completed, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json(
        { error: "Erro ao carregar histórico: " + error.message },
        { status: 500 }
      );
    }

    const rawAttempts = (data || []) as ActivityAttemptItem[];
    const attempts: EnrichedAttempt[] = rawAttempts.map((item) => ({
      ...item,
      stars: calculateStarsForAttempt(item),
    }));

    const { achievements, completedCircuits, totalStars } =
      evaluateStudentAchievements(attempts, profile.xp);

    return NextResponse.json({
      attempts,
      completedCircuits,
      achievements,
      summary: {
        totalAttempts: attempts.length,
        totalStars,
        circuitsCompleted: completedCircuits.length,
        unlockedAchievements: achievements.filter((a) => a.unlocked).length,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao buscar histórico.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
