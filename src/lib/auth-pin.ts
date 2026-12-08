import crypto from "node:crypto";

const STUDENT_EMAIL_DOMAIN = "alunos.labapp.local";

/**
 * Normaliza o identificador (usuário/matrícula) do aluno para evitar divergências
 * de maiúsculas, acentos ou espaços extras no login por PIN.
 */
export function normalizeStudentUsername(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "");
}

/**
 * Gera o e-mail técnico interno usado no Supabase Auth para representar o aluno.
 * O aluno nunca precisa digitar ou conhecer esse e-mail.
 */
export function buildStudentSyntheticEmail(username: string): string {
  const normalized = normalizeStudentUsername(username);
  return `${normalized}@${STUDENT_EMAIL_DOMAIN}`;
}

/**
 * Verifica se o PIN informado possui apenas números e entre 4 e 6 dígitos.
 */
export function validatePinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

/**
 * Deriva uma senha forte determinística no backend combinando usuário + PIN + segredo do servidor.
 * Satisfaz os requisitos de senha do Supabase Auth sem exigir que o aluno digite senhas complexas.
 */
export function deriveStudentPassword(username: string, pin: string): string {
  const secret = process.env.AUTH_PIN_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_PIN_SECRET não configurado ou muito curto (mínimo 16 caracteres) no servidor."
    );
  }

  const normalized = normalizeStudentUsername(username);
  const cleanPin = pin.trim();
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`labapp-student:${normalized}:${cleanPin}`)
    .digest("base64url");

  return `Lab$${digest}!9`;
}
