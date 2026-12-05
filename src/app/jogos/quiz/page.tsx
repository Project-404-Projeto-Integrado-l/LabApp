"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Code2,
  Shuffle,
  SlidersHorizontal,
  Play,
  Layers,
} from "lucide-react";
import { Header } from "@/components/header";
import { QuizOption, OptionStatus } from "@/components/quiz/quiz-option";
import { QuizMascot, MascotPose } from "@/components/quiz/quiz-mascot";
import { QuizResultModal } from "@/components/modals/quiz-result-modal";
import { useSoundEffects } from "@/providers/sound-provider";
import { useAuth } from "@/providers/auth-provider";
import { supabase, QuizQuestion } from "@/lib/supabase";
import {
  DIFFICULTY_OPTIONS,
  getDifficultyBadgeClass,
  getDifficultyLabel,
  normalizeDifficulty,
  PedagogicalDifficulty,
} from "@/lib/difficulty";

type QuizDifficultyMode = "aleatorio" | PedagogicalDifficulty;

interface ExtendedQuizQuestion extends QuizQuestion {
  code_snippet?: string;
}

const DEFAULT_QUIZ_QUESTIONS: ExtendedQuizQuestion[] = [
  {
    id: "q-01",
    question: "Qual pino do Arduino Uno deve ser conectado ao terminal negativo (terra) de um circuito elétrico?",
    options: ["5V", "GND", "RESET", "AREF"],
    correct_option_index: 1,
    explanation: "GND significa 'Ground' (Terra) e representa a referência de 0 Volts (polo negativo) em circuitos eletrônicos.",
    category: "Eletrônica",
    difficulty: "iniciante",
  },
  {
    id: "q-02",
    question: "Qual função do Arduino é executada continuamente em um loop infinito após a inicialização da placa?",
    options: ["setup()", "loop()", "pinMode()", "digitalWrite()"],
    correct_option_index: 1,
    explanation: "A função void loop() roda repetidamente em ciclo infinito enquanto a placa estiver ligada à alimentação.",
    category: "Programação",
    difficulty: "iniciante",
    code_snippet: "void loop() {\n  // Este bloco de comandos repete continuamente\n}",
  },
  {
    id: "q-03",
    question: "Qual componente é obrigatório conectar em série com um LED para evitar que ele queime por excesso de corrente elétrica?",
    options: ["Capacitor", "Resistor", "Potenciômetro", "Diodo Zener"],
    correct_option_index: 1,
    explanation: "O resistor limita a corrente que percorre o circuito do LED, protegendo o componente semicondutor contra queima térmica.",
    category: "Eletrônica",
    difficulty: "iniciante",
  },
  {
    id: "q-04",
    question: "O que o comando digitalRead(pino) faz quando chamado no código do Arduino?",
    options: [
      "Envia um sinal de 5V para o pino",
      "Lê se o pino está em estado HIGH (5V) ou LOW (0V)",
      "Configura o pino como saída de alta potência",
      "Reinicia o microcontrolador ATmega328P",
    ],
    correct_option_index: 1,
    explanation: "digitalRead() realiza a leitura lógica de um pino digital, retornando HIGH (nível alto ~5V) ou LOW (nível baixo ~0V).",
    category: "Programação",
    difficulty: "intermediario",
    code_snippet: "int estadoBotao = digitalRead(7);",
  },
  {
    id: "q-05",
    question: "Qual função deve ser usada dentro do setup() para definir se um pino digital será entrada (INPUT) ou saída (OUTPUT)?",
    options: ["analogRead()", "delay()", "pinMode()", "Serial.begin()"],
    correct_option_index: 2,
    explanation: "A função pinMode(pino, modo) configura o comportamento do pino como INPUT ou OUTPUT antes de usá-lo.",
    category: "Programação",
    difficulty: "intermediario",
    code_snippet: "void setup() {\n  pinMode(13, OUTPUT);\n}",
  },
  {
    id: "q-06",
    question: "Em uma protoboard, como são conectadas internamente as fileiras centrais (a–e e f–j)?",
    options: [
      "Em colunas verticais separadas por um sulco central",
      "Todas ligadas juntas em uma única trilha contínua",
      "Em linhas horizontais de ponta a ponta da placa",
      "Apenas pelos pinos de alimentação externa",
    ],
    correct_option_index: 0,
    explanation: "Os furos de a–e são interligados em grupo e separados pelo canal central dos furos f–j, evitando curto-circuitos em chips.",
    category: "Hardware",
    difficulty: "intermediario",
  },
  {
    id: "q-07",
    question: "Qual sensor é mais indicado para medir a distância de um obstáculo utilizando ondas de som (eco)?",
    options: [
      "LDR (Sensor de Luz)",
      "Sensor Ultrassônico HC-SR04",
      "Sensor de Temperatura DHT11",
      "Potenciômetro Linear",
    ],
    correct_option_index: 1,
    explanation: "O sensor ultrassônico HC-SR04 emite um pulso de som inaudível e mede o tempo que o eco leva para retornar após bater em um obstáculo.",
    category: "Sensores",
    difficulty: "avancado",
  },
  {
    id: "q-08",
    question: "Para controlar o brilho gradual de um LED com analogWrite() no Arduino Uno, qual faixa de valores é aceita?",
    options: ["0 a 100", "0 a 255", "0 a 1023", "1 a 10"],
    correct_option_index: 1,
    explanation: "Os pinos PWM do Arduino Uno possuem resolução de 8 bits, aceitando valores de 0 (0%) a 255 (100% do ciclo de trabalho).",
    category: "Programação",
    difficulty: "avancado",
    code_snippet: "analogWrite(9, 128); // Aproximadamente 50% de brilho",
  },
  {
    id: "q-09",
    question: "Qual é a faixa de valores retornada por analogRead(A0) ao ler um sensor analógico no Arduino Uno?",
    options: ["0 a 255", "0 a 500", "0 a 1023", "0 a 4095"],
    correct_option_index: 2,
    explanation: "O conversor analógico-digital (ADC) do Arduino Uno tem 10 bits de resolução, convertendo 0V–5V em inteiros de 0 a 1023.",
    category: "Sensores",
    difficulty: "avancado",
  },
];

const XP_PER_CORRECT_ANSWER = 20;

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function QuizPlayPage() {
  const router = useRouter();
  const { playSuccess, playError, playClick } = useSoundEffects();
  const { refreshProfile } = useAuth();

  const [allQuestions, setAllQuestions] = useState<ExtendedQuizQuestion[]>(
    DEFAULT_QUIZ_QUESTIONS
  );
  const [questions, setQuestions] = useState<ExtendedQuizQuestion[]>(
    DEFAULT_QUIZ_QUESTIONS
  );
  const [selectedMode, setSelectedMode] = useState<QuizDifficultyMode | null>(
    null
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [mascotPose, setMascotPose] = useState<MascotPose>("question");
  const [mascotDialogue, setMascotDialogue] = useState<string>("");
  const [isCompletedModalOpen, setIsCompletedModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    async function loadQuestions() {
      try {
        const { data, error } = await supabase
          .from("quiz_questions")
          .select("*")
          .order("created_at", { ascending: false });

        if (!error && data && data.length > 0) {
          const formatted: ExtendedQuizQuestion[] = data.map((q) => ({
            id: q.id,
            question: q.question,
            options: Array.isArray(q.options)
              ? q.options
              : typeof q.options === "string"
              ? JSON.parse(q.options)
              : [],
            correct_option_index: q.correct_option_index ?? 0,
            explanation: q.explanation || "",
            category: q.category || "Robótica",
            difficulty: normalizeDifficulty(q.difficulty),
          }));
          setAllQuestions(formatted);
        }
      } catch {
        // Use default educational questions
      } finally {
        setLoading(false);
      }
    }

    loadQuestions();
  }, []);

  const difficultyCounts = useMemo(() => {
    const counts: Record<PedagogicalDifficulty, number> = {
      iniciante: 0,
      intermediario: 0,
      avancado: 0,
    };
    allQuestions.forEach((q) => {
      counts[normalizeDifficulty(q.difficulty)] += 1;
    });
    return counts;
  }, [allQuestions]);

  const startQuizWithMode = useCallback(
    (mode: QuizDifficultyMode) => {
      playClick();
      const pool =
        mode === "aleatorio"
          ? shuffleList(allQuestions)
          : allQuestions.filter((q) => normalizeDifficulty(q.difficulty) === mode);

      const finalPool = pool.length > 0 ? pool : allQuestions;
      setQuestions(finalPool);
      setSelectedMode(mode);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswered(false);
      setCorrectCount(0);
      setIncorrectCount(0);
      setMascotPose("question");
      setMascotDialogue("Leia a questão com atenção e escolha a alternativa correta.");
      setIsCompletedModalOpen(false);
      startedAtRef.current = Date.now();
    },
    [allQuestions, playClick]
  );

  const handleChangeLevel = () => {
    playClick();
    setSelectedMode(null);
    setIsCompletedModalOpen(false);
  };

  const currentQuestion = questions[currentIndex] || allQuestions[0];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const totalXp = correctCount * XP_PER_CORRECT_ANSWER;

  const handleSelectOption = (optionIndex: number) => {
    if (isAnswered) return;

    setSelectedOption(optionIndex);
    setIsAnswered(true);

    const isCorrect = optionIndex === currentQuestion.correct_option_index;

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setMascotPose("happy");
      setMascotDialogue("Mandou bem! Resposta certinha! +" + XP_PER_CORRECT_ANSWER + " XP 🎉");
      playSuccess();
    } else {
      setIncorrectCount((prev) => prev + 1);
      setMascotPose("nervous");
      setMascotDialogue("Ops, quase lá! Dê uma olhada na explicação abaixo para aprender.");
      playError();
    }
  };

  const handleNextQuestion = () => {
    playClick();

    if (isLastQuestion) {
      const durationSeconds = startedAtRef.current
        ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        : 0;

      const modeLabel =
        selectedMode === "aleatorio"
          ? "Aleatório"
          : getDifficultyLabel(selectedMode);

      fetch("/api/profile/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game_type: "quiz",
          activity_title: `Quiz (${modeLabel})`,
          score_xp: totalXp,
          correct_count: correctCount,
          error_count: incorrectCount,
          duration_seconds: durationSeconds,
          completed: true,
        }),
      })
        .then((res) => (res.ok ? refreshProfile() : undefined))
        .catch(() => {});

      setIsCompletedModalOpen(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setMascotPose("question");
      setMascotDialogue("Leia a questão com atenção e escolha a alternativa correta.");
    }
  };

  const handleRestartQuiz = useCallback(() => {
    if (selectedMode) {
      startQuizWithMode(selectedMode);
    }
  }, [selectedMode, startQuizWithMode]);

  const handleBackToGames = () => {
    setIsCompletedModalOpen(false);
    router.push("/jogos");
  };

  const getOptionStatus = (optionIndex: number): OptionStatus => {
    if (!isAnswered) {
      return "default";
    }

    if (optionIndex === currentQuestion.correct_option_index) {
      return "correct";
    }

    if (optionIndex === selectedOption) {
      return "incorrect";
    }

    return "dimmed";
  };

  const optionLabels = ["A", "B", "C", "D"];
  const progressPercent = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0;

  if (loading) {
    return (
      <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-lab-muted font-semibold">Carregando perguntas do quiz...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      {/* Background subtle dot pattern */}
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      {!selectedMode ? (
        <main className="relative z-10 flex-1 max-w-[1040px] w-full mx-auto px-6 py-10 flex flex-col justify-center gap-8">
          <div className="flex items-center justify-between">
            <Link
              href="/jogos"
              className="inline-flex items-center gap-2 text-sm font-bold text-lab-muted hover:text-lab-text transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para Jogos</span>
            </Link>
          </div>

          <div className="flex flex-col gap-3 text-center items-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lab-tint border border-lab-border text-lab-primary-strong text-xs font-extrabold uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              <span>Seleção de Dificuldade</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-lab-text">
              Escolha o Nível do Quiz
            </h1>
            <p className="text-sm md:text-base text-lab-muted font-semibold">
              Filtre as perguntas pelo seu nível de conhecimento ou selecione o modo Aleatório para responder questões variadas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => startQuizWithMode("aleatorio")}
              className="text-left bg-lab-surface border-2 border-lab-primary-strong hover:bg-lab-tint/40 rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                  <Shuffle className="w-6 h-6 text-lab-primary-strong" />
                </div>
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-lab-tint border border-lab-border text-lab-primary-strong">
                  {allQuestions.length} questões
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="text-xl font-extrabold text-lab-text">
                  Aleatório
                </h2>
                <p className="text-sm text-lab-muted font-semibold">
                  Mistura questões variadas de todos os níveis em ordem embaralhada a cada partida.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-sm font-bold text-lab-primary-strong pt-2">
                <Play className="w-4 h-4 fill-current" />
                <span>Começar Modo Aleatório</span>
              </div>
            </button>

            {DIFFICULTY_OPTIONS.map((opt) => {
              const count = difficultyCounts[opt.value];
              const disabled = count === 0;

              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => startQuizWithMode(opt.value)}
                  className="text-left bg-lab-surface border border-lab-border hover:border-lab-primary-strong rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`text-xs font-extrabold px-3 py-1 rounded-full border ${getDifficultyBadgeClass(
                        opt.value
                      )}`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-xs font-bold text-lab-muted">
                      {count} {count === 1 ? "questão" : "questões"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-xl font-extrabold text-lab-text">
                      Nível {opt.label}
                    </h2>
                    <p className="text-sm text-lab-muted font-semibold">
                      {opt.description}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-lab-primary-strong pt-2">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{disabled ? "Sem questões cadastradas" : `Jogar ${opt.label}`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      ) : (
        <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-4 sm:px-6 lg:px-0 py-6 sm:py-8 flex flex-col gap-6">
          {/* Navigation & Module Indicator Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-lab-border">
            <div className="flex items-center gap-4">
              <Link
                href="/jogos"
                className="flex items-center gap-2 text-sm font-bold text-lab-muted hover:text-lab-text transition-colors cursor-pointer group"
              >
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                <span>Voltar para Jogos</span>
              </Link>

              <button
                type="button"
                onClick={handleChangeLevel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lab-surface hover:bg-lab-tint border border-lab-border text-xs font-bold text-lab-text transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-lab-primary-strong" />
                <span>Trocar Nível</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs sm:text-sm font-bold text-lab-lavender-text bg-lab-lavender-bg border border-lab-lavender-border px-3.5 py-1 rounded-full uppercase tracking-wider">
                {currentQuestion.category || "Robótica Básica"}
              </span>

              <span
                className={`text-xs sm:text-sm font-bold border px-3.5 py-1 rounded-full ${getDifficultyBadgeClass(
                  currentQuestion.difficulty
                )}`}
              >
                {getDifficultyLabel(currentQuestion.difficulty)}
              </span>

              <div className="flex items-center text-xs sm:text-sm font-extrabold text-lab-amber-text bg-lab-amber-bg border border-lab-amber-border px-3.5 py-1 rounded-full">
                <span>+{totalXp} XP</span>
              </div>
            </div>
          </div>

          {/* Progress Bar & Question Counter */}
          <div className="flex flex-col gap-2 w-full">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-extrabold text-lab-text tracking-wide">
                Pergunta {String(currentIndex + 1).padStart(2, "0")} / {String(totalQuestions).padStart(2, "0")}
              </span>
              <span className="text-lab-muted font-semibold">
                Progresso: {progressPercent}%
              </span>
            </div>

            <div className="w-full h-2.5 bg-lab-tint rounded-full overflow-hidden border border-lab-border">
              <div
                className="h-full bg-gradient-to-r from-lab-primary to-lab-secondary rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Main Quiz Area: Question + Mascot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-auto">
            {/* Question & Options Area (Left/Center Column) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Question Box Card */}
              <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 sm:p-8 flex flex-col gap-5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-lab-muted">
                  <HelpCircle className="w-4 h-4 text-lab-primary-strong" />
                  <span>Módulo de Robótica &amp; Arduino</span>
                </div>

                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-lab-text leading-snug">
                  {currentQuestion.question}
                </h1>

                {/* Optional Code Snippet Block (JetBrains Mono on Midnight Lab) */}
                {currentQuestion.code_snippet && (
                  <div className="bg-lab-code-bg border border-lab-code-border rounded-xl p-4 font-mono text-xs sm:text-sm text-[#7CE6C2] overflow-x-auto flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 text-[#9FB2CC] text-[11px] pb-1.5 border-b border-[#2E3E5C]">
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Trecho de Código C++ Arduino</span>
                    </div>
                    <pre className="pt-2 leading-relaxed whitespace-pre-wrap font-mono">
                      {currentQuestion.code_snippet}
                    </pre>
                  </div>
                )}
              </div>

              {/* 4 Options Grid */}
              <div className="flex flex-col gap-3">
                {currentQuestion.options.map((optionText, optIndex) => (
                  <QuizOption
                    key={optIndex}
                    index={optIndex}
                    label={optionLabels[optIndex] || String(optIndex + 1)}
                    text={optionText}
                    status={getOptionStatus(optIndex)}
                    disabled={isAnswered}
                    onSelect={handleSelectOption}
                  />
                ))}
              </div>

              {/* Answer Explanation & Feedback Banner */}
              {isAnswered && (
                <div
                  className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 animate-fade-in ${
                    selectedOption === currentQuestion.correct_option_index
                      ? "bg-lab-success-bg border-lab-success-border text-lab-text"
                      : "bg-lab-error-bg border-lab-error-border text-lab-text"
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1">
                    {selectedOption === currentQuestion.correct_option_index ? (
                      <CheckCircle2 className="w-6 h-6 text-lab-success-text mt-0.5" />
                    ) : (
                      <XCircle className="w-6 h-6 text-lab-error-text mt-0.5" />
                    )}

                    <div className="flex flex-col gap-1">
                      <span className="font-extrabold text-base text-lab-text">
                        {selectedOption === currentQuestion.correct_option_index
                          ? "Correto! Resposta certa!"
                          : "Incorreto! A resposta correta foi destacada em verde."}
                      </span>
                      {currentQuestion.explanation && (
                        <p className="text-xs sm:text-sm leading-relaxed text-lab-muted">
                          {currentQuestion.explanation}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Next Question / Finish Button */}
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full sm:w-auto px-6 py-3.5 bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{isLastQuestion ? "Ver Resultado" : "Próxima Pergunta"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Mascot Side Panel (Right Column) */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-4">
              <div className="sticky top-28 w-full flex flex-col items-center">
                <QuizMascot
                  pose={mascotPose}
                  dialogueText={mascotDialogue}
                  className="w-full max-w-[320px]"
                />

                {/* Educational Tip Box below mascot */}
                <div className="mt-4 w-full max-w-[280px] bg-lab-surface border border-lab-border rounded-2xl p-3.5 text-xs text-lab-muted flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-lab-amber-text mt-0.5" />
                  <span className="leading-relaxed font-semibold">
                    Dica: leia atentamente cada alternativa antes de clicar para garantir seu bônus de XP!
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>

      <QuizResultModal
        isOpen={isCompletedModalOpen}
        totalQuestions={totalQuestions}
        correctAnswers={correctCount}
        incorrectAnswers={incorrectCount}
        xpGained={totalXp}
        onRestart={handleRestartQuiz}
        onBackToGames={handleBackToGames}
      />
    </div>
  );
}
