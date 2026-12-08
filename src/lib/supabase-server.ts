import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { UserProfile } from "@/lib/supabase";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export function isSupabaseServerConfigured(): boolean {
  return (
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
    !supabaseUrl.includes("placeholder")
  );
}

export function isAdminClientConfigured(): boolean {
  return isSupabaseServerConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Cria o cliente do Supabase no servidor usando os cookies de sessão do usuário logado.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Ignored when called from a Server Component without mutable cookies
        }
      },
    },
  });
}

/**
 * Cria o cliente administrativo do Supabase (com Service Role) para gerenciar alunos e PINs.
 */
export function createAdminSupabaseClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseServerConfigured() || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_URL não configurados no servidor."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Busca os dados do usuário autenticado e seu perfil na tabela profiles.
 */
export async function getAuthenticatedProfile(): Promise<{
  userId: string | null;
  profile: UserProfile | null;
}> {
  if (!isSupabaseServerConfigured()) {
    return { userId: null, profile: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { userId: null, profile: null };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, name, username, turma, xp, is_active, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return { userId: user.id, profile: null };
  }

  return {
    userId: user.id,
    profile: profile as UserProfile,
  };
}

/**
 * Garante que a requisição atual pertence a um administrador ativo antes de liberar ações de gestão.
 */
export async function requireAdminSession(): Promise<
  | { ok: true; adminProfile: UserProfile }
  | { ok: false; status: number; error: string }
> {
  if (!isAdminClientConfigured()) {
    return {
      ok: false,
      status: 503,
      error:
        "Configuração do servidor incompleta. Verifique SUPABASE_SERVICE_ROLE_KEY e NEXT_PUBLIC_SUPABASE_URL no .env.local.",
    };
  }

  const { userId, profile } = await getAuthenticatedProfile();
  if (!userId || !profile) {
    return { ok: false, status: 401, error: "Sessão não autenticada." };
  }

  if (profile.role !== "admin" || !profile.is_active) {
    return {
      ok: false,
      status: 403,
      error: "Acesso permitido apenas para administradores.",
    };
  }

  return { ok: true, adminProfile: profile };
}
