"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Hook que exibe um aviso de confirmação caso o aluno tente sair da atividade com progresso não salvo.
 */
export function useExitGuard(hasUnsavedProgress: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const requestExit = useCallback(
    (action: () => void) => {
      if (!hasUnsavedProgress) {
        action();
        return;
      }
      setPendingAction(() => action);
      setIsExitModalOpen(true);
    },
    [hasUnsavedProgress]
  );

  const cancelExit = useCallback(() => {
    setIsExitModalOpen(false);
    setPendingAction(null);
  }, []);

  const confirmExit = useCallback(() => {
    const action = pendingAction;
    setIsExitModalOpen(false);
    setPendingAction(null);
    if (action) {
      action();
    }
  }, [pendingAction]);

  useEffect(() => {
    if (!hasUnsavedProgress) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank") return;

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href === pathname) return;

      e.preventDefault();
      e.stopPropagation();
      requestExit(() => router.push(href));
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [hasUnsavedProgress, pathname, requestExit, router]);

  return {
    isExitModalOpen,
    requestExit,
    cancelExit,
    confirmExit,
  };
}
