"use client";

import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useSoundEffects } from "@/providers/sound-provider";

interface ConfirmExitModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmExitModal({
  isOpen,
  title = "Sair da atividade?",
  message,
  confirmLabel = "Sair mesmo assim",
  cancelLabel = "Continuar jogo",
  onConfirm,
  onCancel,
}: ConfirmExitModalProps) {
  const { playPopupOpen, playPopupClose, playClick } = useSoundEffects();

  useEffect(() => {
    if (isOpen) {
      playPopupOpen();
    }
  }, [isOpen, playPopupOpen]);

  if (!isOpen) return null;

  const handleCancel = () => {
    playPopupClose();
    onCancel();
  };

  const handleConfirm = () => {
    playClick();
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121926]/70 animate-fade-in"
      onClick={handleCancel}
      data-sound="none"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-exit-title"
        className="bg-lab-surface border border-lab-border text-lab-text w-full max-w-[460px] rounded-2xl p-6 sm:p-7 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
        data-sound="none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-lab-amber-bg border border-lab-amber-border flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-lab-amber-text" />
            </div>
            <h2
              id="confirm-exit-title"
              className="text-xl font-extrabold text-lab-text"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            aria-label="Fechar aviso"
            data-sound="none"
            className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text hover:bg-lab-tint transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm sm:text-base text-lab-muted font-semibold leading-relaxed">
          {message}
        </p>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2 border-t border-lab-border">
          <button
            type="button"
            onClick={handleCancel}
            data-sound="none"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text font-bold text-sm transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            data-sound="none"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-lab-error-bg hover:bg-lab-error-border/35 border border-lab-error-border text-lab-error-text font-bold text-sm transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
