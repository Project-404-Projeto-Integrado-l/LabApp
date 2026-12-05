import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const isSupabaseConfigured =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
  !supabaseUrl.includes("placeholder");

if (!isSupabaseConfigured && typeof window !== "undefined") {
  console.warn("⚠️ Supabase URL é um placeholder. Verifique seu arquivo .env.local e reinicie o servidor dev.");
}

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

export type UserRole = "admin" | "student";

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  username: string;
  turma: string | null;
  xp: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type GameType = "eletronica" | "quiz" | "memorizacao";

export type DifficultyLevel = "facil" | "medio" | "dificil";

export interface Flashcard {
  id: string;
  title: string;
  category: "placas" | "sensores" | "componentes" | "atuadores" | string;
  description: string;
  image_url?: string;
  difficulty?: DifficultyLevel;
  created_at?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_option_index: number;
  explanation?: string;
  category?: string;
  difficulty?: DifficultyLevel | "iniciante" | "intermediario" | "avancado";
  created_at?: string;
}

export interface RankingEntry {
  id: string;
  player_name: string;
  game_type: GameType;
  score: number;
  duration_seconds?: number;
  created_at: string;
}

export interface UserProgress {
  id: string;
  player_name: string;
  module_name: string;
  is_completed: boolean;
  score: number;
  updated_at: string;
}
