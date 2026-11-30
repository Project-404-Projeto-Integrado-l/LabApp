import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAdminSession,
} from "@/lib/supabase-server";

interface AttemptRow {
  id: string;
  user_id: string;
  game_type: "quiz" | "eletronica" | "memorizacao";
  activity_title: string | null;
  score_xp: number;
  correct_count: number;
  error_count: number;
  duration_seconds: number;
  completed: boolean;
  created_at: string;
}

interface StudentRow {
  id: string;
  name: string;
  username: string;
  turma: string | null;
  xp: number;
  is_active: boolean;
}

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const adminClient = createAdminSupabaseClient();

    const [studentsResult, attemptsResult] = await Promise.all([
      adminClient
        .from("profiles")
        .select("id, name, username, turma, xp, is_active")
        .eq("role", "student")
        .order("name", { ascending: true }),
      adminClient
        .from("activity_attempts")
        .select(
          "id, user_id, game_type, activity_title, score_xp, correct_count, error_count, duration_seconds, completed, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    if (studentsResult.error) {
      return NextResponse.json(
        { error: "Erro ao buscar alunos: " + studentsResult.error.message },
        { status: 500 }
      );
    }

    if (attemptsResult.error) {
      return NextResponse.json(
        {
          error:
            "Erro ao buscar métricas das atividades (verifique se executou o schema.sql atualizado): " +
            attemptsResult.error.message,
        },
        { status: 500 }
      );
    }

    const students = (studentsResult.data || []) as StudentRow[];
    const attempts = (attemptsResult.data || []) as AttemptRow[];

    const studentMap = new Map<string, StudentRow>();
    students.forEach((s) => studentMap.set(s.id, s));

    const statsByUser = new Map<
      string,
      {
        activitiesCount: number;
        totalCorrect: number;
        totalErrors: number;
        totalDurationSeconds: number;
        lastActivityAt: string | null;
        gamesPlayed: { quiz: number; eletronica: number; memorizacao: number };
      }
    >();

    attempts.forEach((att) => {
      const current = statsByUser.get(att.user_id) || {
        activitiesCount: 0,
        totalCorrect: 0,
        totalErrors: 0,
        totalDurationSeconds: 0,
        lastActivityAt: null,
        gamesPlayed: { quiz: 0, eletronica: 0, memorizacao: 0 },
      };

      current.activitiesCount += 1;
      current.totalCorrect += att.correct_count || 0;
      current.totalErrors += att.error_count || 0;
      current.totalDurationSeconds += att.duration_seconds || 0;
      if (!current.lastActivityAt || att.created_at > current.lastActivityAt) {
        current.lastActivityAt = att.created_at;
      }
      if (att.game_type in current.gamesPlayed) {
        current.gamesPlayed[att.game_type] += 1;
      }

      statsByUser.set(att.user_id, current);
    });

    const studentReports = students.map((s) => {
      const stats = statsByUser.get(s.id) || {
        activitiesCount: 0,
        totalCorrect: 0,
        totalErrors: 0,
        totalDurationSeconds: 0,
        lastActivityAt: null,
        gamesPlayed: { quiz: 0, eletronica: 0, memorizacao: 0 },
      };
      const totalAnswers = stats.totalCorrect + stats.totalErrors;
      const accuracyPercent =
        totalAnswers > 0 ? Math.round((stats.totalCorrect / totalAnswers) * 100) : null;

      return {
        ...s,
        ...stats,
        accuracyPercent,
      };
    });

    const recentAttempts = attempts.slice(0, 50).map((att) => {
      const student = studentMap.get(att.user_id);
      return {
        ...att,
        studentName: student?.name || "Aluno",
        studentTurma: student?.turma || null,
      };
    });

    return NextResponse.json({
      studentReports,
      recentAttempts,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno ao gerar relatório.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
