export interface ActivityAttemptItem {
  id: string;
  game_type: "quiz" | "eletronica" | "memorizacao";
  activity_title: string | null;
  score_xp: number;
  correct_count: number;
  error_count: number;
  duration_seconds: number;
  completed: boolean;
  created_at: string;
}

export interface EnrichedAttempt extends ActivityAttemptItem {
  stars: number;
}

export interface CompletedCircuitSummary {
  title: string;
  completions: number;
  bestStars: number;
  totalErrors: number;
  lastCompletedAt: string;
}

export interface StudentAchievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  category: "eletronica" | "quiz" | "memorizacao" | "geral";
}

/**
 * Calcula de 0 a 3 estrelas para uma partida com base nos acertos ou erros cometidos.
 */
export function calculateStarsForAttempt(attempt: ActivityAttemptItem): number {
  if (!attempt.completed) return 0;

  if (attempt.game_type === "eletronica") {
    if (attempt.error_count === 0) return 3;
    if (attempt.error_count === 1) return 2;
    return 1;
  }

  const total = attempt.correct_count + attempt.error_count;
  if (total <= 0) return 0;
  const ratio = attempt.correct_count / total;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.5) return 2;
  if (attempt.correct_count > 0) return 1;
  return 0;
}

/**
 * Avalia o histórico do aluno e retorna suas conquistas desbloqueadas, circuitos concluídos e total de estrelas.
 */
export function evaluateStudentAchievements(
  attempts: EnrichedAttempt[],
  xp: number
): {
  achievements: StudentAchievement[];
  completedCircuits: CompletedCircuitSummary[];
  totalStars: number;
} {
  const totalStars = attempts.reduce((acc, item) => acc + item.stars, 0);

  const circuitAttempts = attempts.filter(
    (a) => a.game_type === "eletronica" && a.completed
  );
  const perfectCircuits = circuitAttempts.filter((a) => a.error_count === 0).length;

  const circuitMap = new Map<string, CompletedCircuitSummary>();
  circuitAttempts.forEach((att) => {
    const title = att.activity_title || "Circuito Prático";
    const existing = circuitMap.get(title);
    if (!existing) {
      circuitMap.set(title, {
        title,
        completions: 1,
        bestStars: att.stars,
        totalErrors: att.error_count,
        lastCompletedAt: att.created_at,
      });
    } else {
      existing.completions += 1;
      existing.bestStars = Math.max(existing.bestStars, att.stars);
      existing.totalErrors += att.error_count;
      if (att.created_at > existing.lastCompletedAt) {
        existing.lastCompletedAt = att.created_at;
      }
    }
  });

  const completedCircuits = Array.from(circuitMap.values());

  const highScoreQuizzes = attempts.filter((a) => {
    if (a.game_type !== "quiz" || !a.completed) return false;
    const total = a.correct_count + a.error_count;
    return total > 0 && a.correct_count / total >= 0.8;
  }).length;

  const memorizacaoCompleted = attempts.filter(
    (a) => a.game_type === "memorizacao" && a.completed
  ).length;

  const achievements: StudentAchievement[] = [
    {
      id: "primeiro-passo",
      title: "Primeiro Passo",
      description: "Concluiu sua primeira atividade no LabApp.",
      unlocked: attempts.length >= 1,
      category: "geral",
    },
    {
      id: "engenheiro-bancada",
      title: "Engenheiro de Bancada",
      description: "Finalizou seu primeiro circuito elétrico na bancada.",
      unlocked: circuitAttempts.length >= 1,
      category: "eletronica",
    },
    {
      id: "conexao-perfeita",
      title: "Conexão Perfeita",
      description: "Energizou um circuito sem cometer nenhum erro (3 estrelas).",
      unlocked: perfectCircuits >= 1,
      category: "eletronica",
    },
    {
      id: "mestre-circuitos",
      title: "Mestre dos Circuitos",
      description: "Finalizou 3 ou mais montagens na bancada de eletrônica.",
      unlocked: circuitAttempts.length >= 3,
      category: "eletronica",
    },
    {
      id: "cerebro-programador",
      title: "Cérebro Programador",
      description: "Alcançou 80% ou mais de acertos em uma partida do Quiz.",
      unlocked: highScoreQuizzes >= 1,
      category: "quiz",
    },
    {
      id: "memoria-robo",
      title: "Memória de Robô",
      description: "Completou uma rodada completa no Jogo de Memorização.",
      unlocked: memorizacaoCompleted >= 1,
      category: "memorizacao",
    },
    {
      id: "colecionador-xp",
      title: "Colecionador de XP",
      description: "Acumulou 100 XP ou mais no laboratório.",
      unlocked: xp >= 100,
      category: "geral",
    },
    {
      id: "veterano-estrelas",
      title: "Caçador de Estrelas",
      description: "Conquistou 10 ou mais estrelas nas atividades.",
      unlocked: totalStars >= 10,
      category: "geral",
    },
  ];

  return {
    achievements,
    completedCircuits,
    totalStars,
  };
}
