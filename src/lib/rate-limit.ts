interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
  firstAttemptAt: number;
}

const attemptsMap = new Map<string, RateLimitEntry>();

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const BLOCK_DURATION_MS = 5 * 60 * 1000;

/**
 * Verifica se o usuário/IP ainda pode tentar fazer login ou se está bloqueado temporariamente.
 */
export function checkPinRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = attemptsMap.get(key);

  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.blockedUntil - now) / 1000),
    };
  }

  if (now - entry.firstAttemptAt > WINDOW_MS) {
    attemptsMap.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Registra uma tentativa de PIN incorreta e bloqueia o acesso por 5 minutos após 5 erros seguidos.
 */
export function recordFailedPinAttempt(key: string): {
  blocked: boolean;
  remainingAttempts: number;
} {
  const now = Date.now();
  const existing = attemptsMap.get(key);

  if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
    attemptsMap.set(key, {
      attempts: 1,
      blockedUntil: 0,
      firstAttemptAt: now,
    });
    return { blocked: false, remainingAttempts: MAX_ATTEMPTS - 1 };
  }

  const nextAttempts = existing.attempts + 1;
  if (nextAttempts >= MAX_ATTEMPTS) {
    attemptsMap.set(key, {
      attempts: nextAttempts,
      blockedUntil: now + BLOCK_DURATION_MS,
      firstAttemptAt: existing.firstAttemptAt,
    });
    return { blocked: true, remainingAttempts: 0 };
  }

  attemptsMap.set(key, {
    ...existing,
    attempts: nextAttempts,
  });

  return { blocked: false, remainingAttempts: MAX_ATTEMPTS - nextAttempts };
}

/**
 * Limpa o contador de erros após um login ou cadastro bem-sucedido.
 */
export function resetPinRateLimit(key: string): void {
  attemptsMap.delete(key);
}
