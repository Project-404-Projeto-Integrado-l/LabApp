"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/header";
import { useAuth } from "@/providers/auth-provider";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/admin/alunos";
  const { setProfileDirect, refreshProfile } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg("Preencha o e-mail e a senha de administrador.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || "Falha ao autenticar administrador.");
        return;
      }

      if (data.profile) {
        setProfileDirect(data.profile);
      } else {
        await refreshProfile();
      }

      router.push(
        redirectTarget.startsWith("/admin") ? redirectTarget : "/admin/alunos"
      );
      router.refresh();
    } catch {
      setErrorMsg("Erro de conexão ao tentar entrar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[460px] bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center items-center">
        <div className="w-16 h-16 rounded-2xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center mb-1">
          <ShieldCheck className="w-8 h-8 text-lab-lavender-text" />
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-lab-text">
          Acesso Administrativo
        </h1>
        <p className="text-sm text-lab-muted font-semibold">
          Área exclusiva para professores e gestores do Projeto LabiNEC.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-lab-error-bg border border-lab-error-border text-lab-error-text text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-email"
            className="text-sm font-bold text-lab-text"
          >
            E-mail do Administrador
          </label>
          <div className="relative">
            <Mail className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="professor@labinec.ufc.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-semibold focus:outline-none focus:border-lab-lavender transition-colors"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-password"
            className="text-sm font-bold text-lab-text"
          >
            Senha Forte
          </label>
          <div className="relative">
            <Lock className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha de administrador"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              className="w-full pl-11 pr-12 py-3 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-semibold focus:outline-none focus:border-lab-lavender transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-lab-muted hover:text-lab-text cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] py-3.5 px-6 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Autenticando...</span>
            </>
          ) : (
            <>
              <LogIn className="w-5 h-5" />
              <span>Acessar Painel Admin</span>
            </>
          )}
        </button>
      </form>

      <div className="border-t border-lab-border pt-4 flex justify-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-lab-primary-strong hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para login de aluno (PIN)</span>
        </Link>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-12 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-[460px] bg-lab-surface border border-lab-border rounded-2xl p-8 text-center font-semibold text-lab-muted">
              Carregando acesso administrativo...
            </div>
          }
        >
          <AdminLoginForm />
        </Suspense>
      </main>

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>
    </div>
  );
}
