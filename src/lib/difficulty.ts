export type PedagogicalDifficulty = "iniciante" | "intermediario" | "avancado";

export const DIFFICULTY_OPTIONS: {
  value: PedagogicalDifficulty;
  label: string;
  description: string;
}[] = [
  {
    value: "iniciante",
    label: "Iniciante",
    description: "Conceitos fundamentais de eletrônica e Arduino.",
  },
  {
    value: "intermediario",
    label: "Intermediário",
    description: "Lógica de controle, funções e associações práticas.",
  },
  {
    value: "avancado",
    label: "Avançado",
    description: "Sensores, modulação PWM e desafios completos.",
  },
];

export const DIFFICULTY_LABELS: Record<PedagogicalDifficulty, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export const DIFFICULTY_BADGE_CLASSES: Record<PedagogicalDifficulty, string> = {
  iniciante: "bg-lab-success-bg border-lab-success-border text-lab-success-text",
  intermediario: "bg-lab-amber-bg border-lab-amber-border text-lab-amber-text",
  avancado: "bg-lab-lavender-bg border-lab-lavender-border text-lab-lavender-text",
};

/**
 * Padroniza qualquer texto de dificuldade (ex: "facil", "medio", "dificil") para iniciante, intermediario ou avancado.
 */
export function normalizeDifficulty(raw?: string | null): PedagogicalDifficulty {
  const clean = (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

  if (clean === "avancado" || clean === "dificil") {
    return "avancado";
  }
  if (clean === "intermediario" || clean === "medio") {
    return "intermediario";
  }
  return "iniciante";
}

/**
 * Retorna o nome formatado da dificuldade com acentuação correta para exibir na tela.
 */
export function getDifficultyLabel(raw?: string | null): string {
  return DIFFICULTY_LABELS[normalizeDifficulty(raw)];
}

export function getDifficultyBadgeClass(raw?: string | null): string {
  return DIFFICULTY_BADGE_CLASSES[normalizeDifficulty(raw)];
}

/**
 * Indica qual é o próximo nível de dificuldade após o nível atual.
 */
export function getNextDifficulty(
  current: PedagogicalDifficulty
): PedagogicalDifficulty | null {
  if (current === "iniciante") return "intermediario";
  if (current === "intermediario") return "avancado";
  return null;
}
