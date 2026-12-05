-- ==============================================================================
-- LabApp — Schema de Autenticação, Perfis (Admin + Alunos por PIN) e XP
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ==============================================================================

-- 1. Tabela de Perfis vinculada ao auth.users do Supabase
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  name text NOT NULL,
  username text UNIQUE NOT NULL,
  turma text,
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_xp ON public.profiles(xp DESC);

-- 2. Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Trigger opcional para criar perfil automaticamente ao criar usuário no Dashboard
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_name text;
  v_username text;
BEGIN
  v_role := COALESCE(NEW.raw_app_meta_data ->> 'role', 'student');
  IF v_role NOT IN ('admin', 'student') THEN
    v_role := 'student';
  END IF;

  v_username := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'username', ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    NEW.id::text
  );

  v_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
    v_username
  );

  INSERT INTO public.profiles (id, role, name, username, turma)
  VALUES (
    NEW.id,
    v_role,
    v_name,
    lower(v_username),
    NULLIF(NEW.raw_user_meta_data ->> 'turma', '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 4. Função auxiliar segura para verificar se o usuário logado é Admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

-- 5. Habilitar Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuários podem ver o próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem ver o próprio perfil"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins têm acesso total aos perfis" ON public.profiles;
CREATE POLICY "Admins têm acesso total aos perfis"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. RPC segura para somar XP ao usuário logado (evita manipulação arbitrária de role/xp)
CREATE OR REPLACE FUNCTION public.add_my_xp(points integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_xp integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  IF points <= 0 OR points > 500 THEN
    RAISE EXCEPTION 'Quantidade de XP inválida';
  END IF;

  UPDATE public.profiles
  SET xp = xp + points
  WHERE id = auth.uid() AND is_active = true
  RETURNING xp INTO v_new_xp;

  RETURN COALESCE(v_new_xp, 0);
END;
$$;

-- 7. RPC segura para consultar o Ranking de alunos sem expor dados sensíveis
CREATE OR REPLACE FUNCTION public.get_student_leaderboard(limit_count integer DEFAULT 20)
RETURNS TABLE (
  id uuid,
  name text,
  turma text,
  xp integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.turma, p.xp
  FROM public.profiles p
  WHERE p.role = 'student'
    AND p.is_active = true
  ORDER BY p.xp DESC, p.created_at ASC
  LIMIT GREATEST(1, LEAST(limit_count, 100));
$$;

GRANT EXECUTE ON FUNCTION public.add_my_xp(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_leaderboard(integer) TO anon, authenticated;

-- 8. Tabela de Métricas e Tentativas das Atividades (RF24 - Relatório de Acompanhamento)
CREATE TABLE IF NOT EXISTS public.activity_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_type text NOT NULL CHECK (game_type IN ('quiz', 'eletronica', 'memorizacao')),
  activity_title text,
  score_xp integer NOT NULL DEFAULT 0 CHECK (score_xp >= 0),
  correct_count integer NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  error_count integer NOT NULL DEFAULT 0 CHECK (error_count >= 0),
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  completed boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_attempts_user ON public.activity_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_attempts_game ON public.activity_attempts(game_type);
CREATE INDEX IF NOT EXISTS idx_activity_attempts_created ON public.activity_attempts(created_at DESC);

ALTER TABLE public.activity_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuários podem registrar suas próprias tentativas" ON public.activity_attempts;
CREATE POLICY "Usuários podem registrar suas próprias tentativas"
  ON public.activity_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem ver suas próprias tentativas" ON public.activity_attempts;
CREATE POLICY "Usuários podem ver suas próprias tentativas"
  ON public.activity_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins podem ver todas as tentativas" ON public.activity_attempts;
CREATE POLICY "Admins podem ver todas as tentativas"
  ON public.activity_attempts
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9. Coluna de dificuldade para o Quiz (RF28 - Filtragem por Dificuldade)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'quiz_questions'
  ) THEN
    ALTER TABLE public.quiz_questions
      ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'iniciante';
  END IF;
END $$;

-- ==============================================================================
-- COMO PROMOVER O PRIMEIRO ADMINISTRADOR:
-- 1. No Supabase Dashboard -> Authentication -> Users -> Add User,
--    crie o usuário do professor/admin com e-mail real e SENHA FORTE.
-- 2. Execute o SQL abaixo substituindo 'admin@sua-escola.com' pelo e-mail criado:
--
-- UPDATE public.profiles p
-- SET role = 'admin', name = 'Administrador LabiNEC'
-- FROM auth.users u
-- WHERE p.id = u.id AND u.email = 'admin@sua-escola.com';
-- ==============================================================================
