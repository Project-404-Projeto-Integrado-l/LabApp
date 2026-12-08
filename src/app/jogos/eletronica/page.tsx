"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  RotateCcw,
  Lightbulb,
  HelpCircle,
  Sliders,
  X,
  Play,
  Layers,
  Info,
  Zap,
} from "lucide-react";
import { Header } from "@/components/header";
import { QuizMascot, MascotPose } from "@/components/quiz/quiz-mascot";
import { CircuitoResultModal } from "@/components/modals/circuito-result-modal";
import { CircuitoErrorModal, SlotValidationError } from "@/components/modals/circuito-error-modal";
import { ConfirmExitModal } from "@/components/modals/confirm-exit-modal";
import { useExitGuard } from "@/hooks/use-exit-guard";
import { useSoundEffects } from "@/providers/sound-provider";
import { useAuth } from "@/providers/auth-provider";
import {
  CircuitChallenge,
  AVAILABLE_COMPONENTS,
  getStoredCircuits,
} from "@/lib/circuitos-data";
import {
  DIFFICULTY_OPTIONS,
  getDifficultyBadgeClass,
  getDifficultyLabel,
  getNextDifficulty,
  normalizeDifficulty,
  PedagogicalDifficulty,
} from "@/lib/difficulty";

export default function JogoEletronicaPage() {
  const router = useRouter();
  const { playClick, playSuccess, playError, playToggle } = useSoundEffects();
  const { refreshProfile, isAdmin } = useAuth();

  const [circuits] = useState<CircuitChallenge[]>(() => getStoredCircuits());
  const [difficultyFilter, setDifficultyFilter] = useState<"todos" | PedagogicalDifficulty>("todos");
  const [currentCircuitIndex, setCurrentCircuitIndex] = useState(0);
  const [placedComponents, setPlacedComponents] = useState<Record<string, string>>({});

  // Selection state for click-to-place accessibility fallback
  const [selectedLibraryComponent, setSelectedLibraryComponent] = useState<string | null>(null);

  // Drag-and-drop state
  const [draggedComponentId, setDraggedComponentId] = useState<string | null>(null);
  const [activeHoverSlotId, setActiveHoverSlotId] = useState<string | null>(null);

  // Active slot hint popover state (hover and click)
  const [activeHintSlotId, setActiveHintSlotId] = useState<string | null>(null);
  const [hoveredHintSlotId, setHoveredHintSlotId] = useState<string | null>(null);

  // Simulation & validation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [isCircuitEnergized, setIsCircuitEnergized] = useState(false);
  const [simulationErrors, setSimulationErrors] = useState<SlotValidationError[]>([]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [circuitErrorCount, setCircuitErrorCount] = useState(0);
  const circuitStartedAtRef = useRef<number>(0);

  const difficultyCounts = useMemo(() => {
    const counts: Record<PedagogicalDifficulty, number> = {
      iniciante: 0,
      intermediario: 0,
      avancado: 0,
    };
    circuits.forEach((c) => {
      counts[normalizeDifficulty(c.difficulty)] += 1;
    });
    return counts;
  }, [circuits]);

  const filteredCircuits = useMemo(() => {
    if (difficultyFilter === "todos") return circuits;
    const filtered = circuits.filter(
      (c) => normalizeDifficulty(c.difficulty) === difficultyFilter
    );
    return filtered.length > 0 ? filtered : circuits;
  }, [circuits, difficultyFilter]);

  useEffect(() => {
    circuitStartedAtRef.current = Date.now();
  }, [currentCircuitIndex, difficultyFilter]);

  // Mascot state
  const [mascotPose, setMascotPose] = useState<MascotPose>("question");
  const [mascotSpeech, setMascotSpeech] = useState<string>(() => {
    const initial = getStoredCircuits();
    return initial[0]
      ? `Desafio: ${initial[0].practicalObjective}`
      : "Arraste as peças da bancada para os slots vazios no circuito ou clique para selecionar.";
  });

  const currentCircuit = filteredCircuits[currentCircuitIndex] || filteredCircuits[0] || null;

  /**
   * Troca o desafio atual na bancada e limpa os slots e mensagens anteriores.
   */
  const switchCircuit = (index: number, list: CircuitChallenge[] = filteredCircuits) => {
    setCurrentCircuitIndex(index);
    setPlacedComponents({});
    setSelectedLibraryComponent(null);
    setIsCircuitEnergized(false);
    setIsSimulating(false);
    setActiveHintSlotId(null);
    setHoveredHintSlotId(null);
    setCircuitErrorCount(0);
    setMascotPose("question");
    const target = list[index];
    setMascotSpeech(
      target
        ? `Desafio: ${target.practicalObjective}`
        : "Selecione as peças para iniciar a montagem."
    );
  };

  const handleSelectDifficulty = (nextFilter: "todos" | PedagogicalDifficulty) => {
    playClick();
    setDifficultyFilter(nextFilter);
    const nextList =
      nextFilter === "todos"
        ? circuits
        : circuits.filter((c) => normalizeDifficulty(c.difficulty) === nextFilter);
    switchCircuit(0, nextList.length > 0 ? nextList : circuits);
  };

  // Determine allowed components for the current challenge
  const availableComponentsList = useMemo(() => {
    if (!currentCircuit) return AVAILABLE_COMPONENTS;
    if (!currentCircuit.allowedComponents || currentCircuit.allowedComponents.length === 0) {
      return AVAILABLE_COMPONENTS;
    }
    return AVAILABLE_COMPONENTS.filter((comp) =>
      currentCircuit.allowedComponents.includes(comp.id)
    );
  }, [currentCircuit]);

  // Check how many slots are filled
  const totalSlots = currentCircuit?.slots.length || 0;
  const filledSlotsCount = useMemo(() => {
    if (!currentCircuit) return 0;
    return currentCircuit.slots.filter((slot) => Boolean(placedComponents[slot.id])).length;
  }, [currentCircuit, placedComponents]);

  const hasWorkbenchProgress =
    !isCircuitEnergized &&
    !isSuccessModalOpen &&
    Object.values(placedComponents).some(Boolean);

  const { isExitModalOpen, requestExit, cancelExit, confirmExit } =
    useExitGuard(hasWorkbenchProgress);

  const isAllSlotsFilled = totalSlots > 0 && filledSlotsCount === totalSlots;

  // Handle Drag Start from component library
  const handleDragStart = (e: React.DragEvent, componentId: string) => {
    e.dataTransfer.setData("text/plain", componentId);
    e.dataTransfer.effectAllowed = "copy";
    setDraggedComponentId(componentId);
    playClick();
  };

  const handleDragEnd = () => {
    setDraggedComponentId(null);
    setActiveHoverSlotId(null);
  };

  // Handle Drag Over slot
  const handleDragOver = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (activeHoverSlotId !== slotId) {
      setActiveHoverSlotId(slotId);
    }
  };

  const handleDragLeave = (slotId: string) => {
    if (activeHoverSlotId === slotId) {
      setActiveHoverSlotId(null);
    }
  };

  // Handle Drop onto slot
  const handleDrop = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    const compId = e.dataTransfer.getData("text/plain") || draggedComponentId;
    if (compId) {
      setPlacedComponents((prev) => ({
        ...prev,
        [slotId]: compId,
      }));
      playToggle(true);
      setActiveHoverSlotId(null);
      setDraggedComponentId(null);
      setSelectedLibraryComponent(null);
      setActiveHintSlotId(null);
    }
  };

  // Click-to-place fallback
  const handleSlotClick = (slotId: string) => {
    if (selectedLibraryComponent) {
      setPlacedComponents((prev) => ({
        ...prev,
        [slotId]: selectedLibraryComponent,
      }));
      playToggle(true);
      setSelectedLibraryComponent(null);
      setActiveHintSlotId(null);
    }
  };

  // Remove component from slot
  const handleRemoveFromSlot = (e: React.MouseEvent, slotId: string) => {
    e.stopPropagation();
    playClick();
    setPlacedComponents((prev) => {
      const updated = { ...prev };
      delete updated[slotId];
      return updated;
    });
    setIsCircuitEnergized(false);
  };

  // Clear entire workbench
  const handleClearWorkbench = () => {
    playClick();
    setPlacedComponents({});
    setSelectedLibraryComponent(null);
    setIsCircuitEnergized(false);
    setActiveHintSlotId(null);
  };

  // Validate circuit
  /**
   * Verifica se todos os componentes colocados nos slots estão corretos e registra o resultado.
   */
  const handleValidateCircuit = () => {
    if (!currentCircuit || !isAllSlotsFilled) return;

    setIsSimulating(true);
    playClick();

    const errors: SlotValidationError[] = [];
    currentCircuit.slots.forEach((slot) => {
      const placed = placedComponents[slot.id];
      if (placed !== slot.targetComponentId) {
        errors.push({
          slotName: slot.name,
          expectedComponentId: slot.targetComponentId,
          actualComponentId: placed || null,
          slotDescription: slot.description || slot.hint || "",
        });
      }
    });

    if (errors.length === 0) {
      setIsCircuitEnergized(true);
      setMascotPose("happy");
      setMascotSpeech("Circuito energizado com sucesso! Todas as conexões estão corretas! 🎉");
      playSuccess();

      const earnedXp = currentCircuit.xpReward || 50;
      const durationSeconds = circuitStartedAtRef.current
        ? Math.max(1, Math.round((Date.now() - circuitStartedAtRef.current) / 1000))
        : 0;

      fetch("/api/profile/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game_type: "eletronica",
          activity_title: currentCircuit.title,
          score_xp: earnedXp,
          correct_count: 1,
          error_count: circuitErrorCount,
          duration_seconds: durationSeconds,
          completed: true,
        }),
      })
        .then((res) => (res.ok ? refreshProfile() : undefined))
        .catch(() => {});

      setTimeout(() => {
        setIsSuccessModalOpen(true);
        setIsSimulating(false);
      }, 900);
    } else {
      setIsCircuitEnergized(false);
      setSimulationErrors(errors);
      setCircuitErrorCount((prev) => prev + 1);
      setMascotPose("nervous");
      setMascotSpeech("Ops! O circuito apresentou falha de ligação. Vamos revisar os componentes?");
      playError();

      setTimeout(() => {
        setIsErrorModalOpen(true);
        setIsSimulating(false);
      }, 500);
    }
  };

  const handleNextCircuit = () => {
    setIsSuccessModalOpen(false);
    if (currentCircuitIndex < filteredCircuits.length - 1) {
      switchCircuit(currentCircuitIndex + 1);
    }
  };

  const activeDifficultyForProgression =
    difficultyFilter === "todos"
      ? normalizeDifficulty(currentCircuit?.difficulty)
      : difficultyFilter;
  const nextDifficultyKey = getNextDifficulty(activeDifficultyForProgression);
  const nextDifficultyHasCircuits = nextDifficultyKey
    ? difficultyCounts[nextDifficultyKey] > 0
    : false;
  const nextDifficultyLabel =
    nextDifficultyKey && nextDifficultyHasCircuits
      ? getDifficultyLabel(nextDifficultyKey)
      : null;

  const handleGoToNextDifficulty = () => {
    setIsSuccessModalOpen(false);
    if (nextDifficultyKey && nextDifficultyHasCircuits) {
      handleSelectDifficulty(nextDifficultyKey);
    }
  };

  const getComponentObj = (id: string | null) => {
    if (!id) return null;
    return AVAILABLE_COMPONENTS.find((c) => c.id === id) || null;
  };

  if (!currentCircuit) {
    return (
      <div className="min-h-screen bg-lab-canvas text-lab-text flex flex-col justify-between">
        <Header />
        <div className="text-center py-24 text-lab-muted font-semibold">Carregando bancada de circuitos...</div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between select-none">
      {/* Background dot grid pattern */}
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-lab-border">
          <div className="flex items-center gap-4">
            <Link
              href="/jogos"
              className="p-2.5 rounded-xl bg-lab-surface hover:bg-lab-tint border border-lab-border text-lab-muted hover:text-lab-text transition-all flex items-center gap-2 text-sm font-bold cursor-pointer active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar aos Jogos</span>
            </Link>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-extrabold tracking-wider text-lab-primary-strong bg-lab-tint px-2.5 py-0.5 rounded-lg border border-lab-border">
                  Desafio {String(currentCircuitIndex + 1).padStart(2, "0")} / {String(filteredCircuits.length).padStart(2, "0")}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${getDifficultyBadgeClass(
                    currentCircuit.difficulty
                  )}`}
                >
                  {getDifficultyLabel(currentCircuit.difficulty)}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-lab-text tracking-tight mt-1">
                {currentCircuit.title}
              </h1>
            </div>
          </div>

          {/* Difficulty Filter + Circuit Selector Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={difficultyFilter}
              onChange={(e) => {
                const next = e.target.value as "todos" | PedagogicalDifficulty;
                requestExit(() => handleSelectDifficulty(next));
              }}
              aria-label="Filtrar por dificuldade"
              className="px-3.5 py-2 rounded-xl bg-lab-surface border border-lab-border text-lab-text text-xs sm:text-sm font-bold focus:outline-none focus:border-lab-primary-strong transition-colors cursor-pointer"
            >
              <option value="todos">Nível: Todos ({circuits.length})</option>
              {DIFFICULTY_OPTIONS.map((opt) => {
                const count = difficultyCounts[opt.value];
                if (count === 0) return null;
                return (
                  <option key={opt.value} value={opt.value}>
                    Nível: {opt.label} ({count})
                  </option>
                );
              })}
            </select>

            <select
              value={currentCircuitIndex}
              onChange={(e) => {
                const nextIdx = Number(e.target.value);
                requestExit(() => {
                  playClick();
                  switchCircuit(nextIdx);
                });
              }}
              aria-label="Selecionar circuito"
              className="px-3.5 py-2 rounded-xl bg-lab-surface border border-lab-border text-lab-text text-xs sm:text-sm font-bold focus:outline-none focus:border-lab-primary-strong transition-colors cursor-pointer max-w-[260px]"
            >
              {filteredCircuits.map((c, idx) => (
                <option key={c.id} value={idx}>
                  Circuito {idx + 1}: {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Practical Objective Banner */}
        <div className="bg-lab-surface border border-lab-border rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-lab-amber-bg border border-lab-amber-border text-lab-amber-text">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-extrabold uppercase tracking-wider text-lab-amber-text">
                Objetivo do Desafio
              </span>
              <p className="text-sm sm:text-base text-lab-text font-semibold leading-relaxed">
                {currentCircuit.practicalObjective}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-3">
              <Link
                href="/admin/circuitos"
                className="text-xs font-bold text-lab-primary-strong hover:underline flex items-center gap-1 transition-colors"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Gerenciar Slots</span>
              </Link>
            </div>
          )}
        </div>

        {/* 3-Column Interactive Area */}
        <div className="flex flex-col lg:flex-row items-start gap-5">
          {/* 1. Component Library / Shelf on the LEFT */}
          <div className="w-full lg:w-72 xl:w-80 shrink-0 bg-lab-surface border border-lab-border rounded-2xl p-4 flex flex-col gap-3 shadow-sm order-2 lg:order-1">
            <div className="flex items-center justify-between border-b border-lab-border pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-lab-primary-strong" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-lab-text">
                  Biblioteca de Componentes
                </h2>
              </div>
              <span className="text-[10px] text-lab-muted font-mono bg-lab-tint px-2 py-0.5 rounded-lg border border-lab-border">
                {availableComponentsList.length} itens
              </span>
            </div>

            <p className="text-[11px] text-lab-muted leading-snug font-semibold">
              Arraste para os slots do circuito ou clique no componente para selecionar.
            </p>

            <div className="flex flex-col gap-2.5 max-h-[580px] overflow-y-auto pr-1">
              {availableComponentsList.map((comp) => {
                const isSelected = selectedLibraryComponent === comp.id;

                return (
                  <div
                    key={comp.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, comp.id)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      playClick();
                      setSelectedLibraryComponent(isSelected ? null : comp.id);
                      if (!isSelected) {
                        setActiveHintSlotId(null);
                        setHoveredHintSlotId(null);
                      }
                    }}
                    className={`relative border rounded-xl p-3 flex items-center gap-3 cursor-grab active:cursor-grabbing transition-all select-none hover:-translate-y-0.5 shadow-xs ${
                      isSelected
                        ? "border-lab-primary bg-lab-tint ring-2 ring-lab-primary"
                        : "bg-lab-tint/50 border-lab-border hover:border-lab-primary hover:bg-lab-tint"
                    }`}
                    title={`${comp.name} - ${comp.description}`}
                  >
                    <div className="relative w-14 h-14 shrink-0 flex items-center justify-center bg-lab-surface rounded-xl p-1 border border-lab-border">
                      <Image
                        src={comp.image_url}
                        alt={comp.name}
                        fill
                        className="object-contain pointer-events-none p-1"
                      />
                    </div>

                    <div className="flex flex-col overflow-hidden min-w-0">
                      <span className="text-xs font-bold text-lab-text truncate">
                        {comp.name}
                      </span>
                      <span className="text-[10px] text-lab-primary-strong font-bold truncate">
                        {comp.category}
                      </span>
                      <p className="text-[10px] text-lab-muted line-clamp-1 mt-0.5">
                        {comp.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Virtual Workbench / Circuit Canvas in the CENTER */}
          <div className="flex-1 min-w-0 flex flex-col gap-4 order-1 lg:order-2 w-full">
            <div className="relative bg-lab-surface border border-lab-border rounded-2xl overflow-hidden shadow-sm p-4 sm:p-5 flex flex-col items-center justify-center">
              {/* Circuit Board Header Indicators */}
              <div className="w-full flex items-center justify-between text-xs text-lab-muted mb-3 border-b border-lab-border pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-lab-secondary animate-pulse" />
                  <span className="font-mono font-bold tracking-wider uppercase text-lab-text text-xs">
                    Bancada Virtual de Prototipagem
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-lab-muted text-xs">
                    Slots: <strong className="text-lab-text">{filledSlotsCount}</strong> / {totalSlots}
                  </span>
                  <button
                    onClick={handleClearWorkbench}
                    disabled={filledSlotsCount === 0}
                    className="text-xs font-bold text-lab-muted hover:text-lab-error-text disabled:opacity-40 disabled:hover:text-lab-muted cursor-pointer flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpar</span>
                  </button>
                </div>
              </div>

              {/* The Circuit Illustration with Absolute Overlay Slots */}
              <div className="relative w-full max-w-[880px] aspect-[4/3] rounded-2xl overflow-hidden border border-lab-border bg-[#121926] shadow-inner flex items-center justify-center">
                {/* Background Illustration */}
                <div
                  className={`relative w-full h-full transition-all duration-700 ${
                    isCircuitEnergized ? "filter drop-shadow-[0_0_25px_rgba(108,217,180,0.5)] brightness-110" : ""
                  }`}
                >
                  <Image
                    src={currentCircuit.image_url}
                    alt={currentCircuit.title}
                    fill
                    className="object-contain pointer-events-none"
                    priority
                  />

                  {/* Simulated Energized Glow Overlay */}
                  {isCircuitEnergized && (
                    <div className="absolute inset-0 bg-[#6CD9B4]/10 pointer-events-none animate-pulse flex items-center justify-center">
                      <div className="absolute top-4 right-4 bg-[#121926]/90 border border-[#7CE6C2]/60 text-[#7CE6C2] px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg font-mono">
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>Circuito Ativo: 5V / 9V Corrente Estável</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Interactive Slots */}
                {currentCircuit.slots.map((slot, index) => {
                  const placedCompId = placedComponents[slot.id];
                  const placedComp = getComponentObj(placedCompId);
                  const isHovered = activeHoverSlotId === slot.id;
                  const isHintActive = activeHintSlotId === slot.id || hoveredHintSlotId === slot.id;

                  return (
                    <div
                      key={slot.id}
                      style={{
                        left: `${slot.x}%`,
                        top: `${slot.y}%`,
                        width: `${slot.width || 12}%`,
                        height: `${slot.height || 14}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                      onDragOver={(e) => handleDragOver(e, slot.id)}
                      onDragLeave={() => handleDragLeave(slot.id)}
                      onDrop={(e) => handleDrop(e, slot.id)}
                      onClick={() => handleSlotClick(slot.id)}
                      className={`absolute rounded-xl flex flex-col items-center justify-center transition-all duration-200 cursor-pointer ${
                        placedComp
                          ? "bg-[#1B2538]/95 border-2 border-[#7CE6C2] shadow-lg shadow-[#7CE6C2]/20 backdrop-blur-xs"
                          : isHovered
                          ? "bg-[#64A8F5]/40 border-2 border-[#9AC9FC] scale-105 shadow-xl animate-pulse"
                          : selectedLibraryComponent
                          ? "bg-[#1B2538]/85 border-2 border-dashed border-[#7BB8FA] hover:bg-[#64A8F5]/25 hover:scale-102"
                          : "bg-[#121926]/85 border-2 border-dashed border-[#5C6F87] hover:border-[#7BB8FA] hover:bg-[#1B2538]/90"
                      }`}
                    >
                      {placedComp ? (
                        <div className="relative w-full h-full p-1 flex flex-col items-center justify-between group">
                          <button
                            onClick={(e) => handleRemoveFromSlot(e, slot.id)}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-[#F78C8C] hover:bg-[#FA9E9E] text-[#121926] font-extrabold rounded-full flex items-center justify-center text-xs shadow-md z-20 cursor-pointer opacity-90 group-hover:opacity-100 transition-opacity"
                            title="Remover peça"
                          >
                            <X className="w-3 h-3" />
                          </button>

                          <div className="relative w-full flex-1 flex items-center justify-center">
                            <Image
                              src={placedComp.image_url}
                              alt={placedComp.name}
                              fill
                              className="object-contain p-1"
                            />
                          </div>

                          <span className="w-full text-center text-[10px] font-bold text-[#F1F6FC] truncate bg-[#121926]/80 rounded px-1">
                            {placedComp.name}
                          </span>
                        </div>
                      ) : (
                        <div className="relative w-full h-full flex flex-col items-center justify-center p-1 text-center">
                          <div className="w-5 h-5 rounded-full bg-[#24324A] border border-[#2E3E5C] text-[#F1F6FC] text-[10px] font-bold flex items-center justify-center shadow-xs">
                            {index + 1}
                          </div>

                          {!selectedLibraryComponent && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playClick();
                                setActiveHintSlotId(activeHintSlotId === slot.id ? null : slot.id);
                              }}
                              onMouseEnter={() => setHoveredHintSlotId(slot.id)}
                              onMouseLeave={() => setHoveredHintSlotId((prev) => (prev === slot.id ? null : prev))}
                              className="mt-1 p-1 rounded-full bg-[#FFD166]/20 hover:bg-[#FFD166]/35 border border-[#FFD166]/60 text-[#FFE08A] transition-all hover:scale-110 shadow-sm cursor-pointer"
                              title="Ver dica do componente desta área"
                            >
                              <Lightbulb className="w-3.5 h-3.5 animate-pulse" />
                            </button>
                          )}

                          <span className="text-[9px] text-[#9FB2CC] mt-0.5 font-semibold">
                            {selectedLibraryComponent ? "Clique para inserir" : "Slot Vazio"}
                          </span>

                          {!selectedLibraryComponent && isHintActive && (
                            <div
                              className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 sm:w-56 bg-lab-surface border border-lab-amber-border rounded-xl p-3 shadow-2xl z-40 text-left pointer-events-auto animate-scale-in"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center justify-between text-lab-amber-text text-xs font-extrabold mb-1 border-b border-lab-border pb-1">
                                <div className="flex items-center gap-1.5">
                                  <Lightbulb className="w-3.5 h-3.5" />
                                  <span>Dica do Slot {index + 1}</span>
                                </div>
                                {activeHintSlotId === slot.id && (
                                  <button
                                    onClick={() => setActiveHintSlotId(null)}
                                    className="text-lab-muted hover:text-lab-text text-xs cursor-pointer"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                              <p className="text-[11px] text-lab-text leading-snug">
                                {slot.description || slot.hint || "Posicione o componente adequado nesta seção do circuito."}
                              </p>
                              <div
                                className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px]"
                                style={{ borderTopColor: "var(--lab-amber-border)" }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Action Bar Below Workbench */}
              <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 pt-3 border-t border-lab-border">
                <div className="flex items-center gap-2 text-xs text-lab-muted font-semibold">
                  <Info className="w-4 h-4 text-lab-primary-strong shrink-0" />
                  <span>
                    {isAllSlotsFilled
                      ? "Todos os slots preenchidos! Pronto para validar."
                      : `Faltam ${totalSlots - filledSlotsCount} componentes para habilitar a validação.`}
                  </span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleValidateCircuit}
                    disabled={!isAllSlotsFilled || isSimulating}
                    className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isAllSlotsFilled
                        ? "bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] shadow-md active:scale-98 animate-pulse"
                        : "bg-lab-tint text-lab-muted border border-lab-border cursor-not-allowed"
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Validar Circuito</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Sidebar: Mascot + Theory/Info on the RIGHT */}
          <div className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-4 order-3">
            {/* Mascot Advisor */}
            <div className="bg-lab-surface border border-lab-border rounded-2xl p-4 flex flex-col items-center shadow-sm">
              <QuizMascot
                pose={mascotPose}
                dialogueText={mascotSpeech}
                className="w-full"
              />
            </div>

            {/* Explanation / Circuit Theory */}
            <div className="bg-lab-surface border border-lab-border rounded-2xl p-4 flex flex-col gap-2 shadow-sm text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-lab-lavender-text font-bold">
                <HelpCircle className="w-4 h-4" />
                <span>Como Funciona Este Circuito</span>
              </div>
              <p className="text-lab-muted leading-relaxed text-xs">
                {currentCircuit.explanation}
              </p>
            </div>

            {/* Quick Tip Card */}
            <div className="bg-lab-success-bg border border-lab-success-border rounded-2xl p-4 flex flex-col gap-2 shadow-sm text-xs">
              <div className="flex items-center gap-1.5 text-lab-success-text font-bold">
                <Lightbulb className="w-4 h-4 text-lab-amber-text" />
                <span>Dica Rápida do Módulo</span>
              </div>
              <p className="text-lab-text leading-relaxed">
                {currentCircuit.pedagogicalTips[0] || "Preste atenção aos polos positivos e negativos e aos limites de corrente."}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Result Modals */}
      <CircuitoResultModal
        isOpen={isSuccessModalOpen}
        circuitTitle={currentCircuit.title}
        xpGained={currentCircuit.xpReward || 50}
        totalSlots={totalSlots}
        hasNextCircuit={currentCircuitIndex < filteredCircuits.length - 1}
        nextDifficultyLabel={nextDifficultyLabel}
        onNextCircuit={handleNextCircuit}
        onNextDifficulty={handleGoToNextDifficulty}
        onRestart={() => {
          setIsSuccessModalOpen(false);
          handleClearWorkbench();
        }}
        onBackToGames={() => {
          setIsSuccessModalOpen(false);
          router.push("/jogos");
        }}
      />

      <CircuitoErrorModal
        isOpen={isErrorModalOpen}
        errors={simulationErrors}
        pedagogicalTips={currentCircuit.pedagogicalTips}
        onRetry={() => {
          setIsErrorModalOpen(false);
        }}
        onClose={() => {
          setIsErrorModalOpen(false);
        }}
      />

      <ConfirmExitModal
        isOpen={isExitModalOpen}
        title="Sair da montagem?"
        message="Você já inseriu componentes na bancada e ainda não concluiu este circuito. Se sair agora, seu progresso atual será perdido."
        onConfirm={confirmExit}
        onCancel={cancelExit}
      />
    </div>
  );
}
