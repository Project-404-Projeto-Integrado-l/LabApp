"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Dices,
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  RotateCcw,
  X,
  Layers,
  AlertCircle,
  ShieldCheck,
  Tag,
  Upload,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/header";
import type { FlashcardData } from "@/components/memorizacao/flashcard";
import {
  AVAILABLE_COMPONENT_IMAGES,
  getStoredMemorizationCards,
  resetStoredMemorizationCards,
  saveStoredMemorizationCards,
} from "@/lib/memorizacao-data";
import { useAuth } from "@/providers/auth-provider";
import { useSoundEffects } from "@/providers/sound-provider";

export default function AdminMemorizacaoPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const { playPopupOpen, playPopupClose } = useSoundEffects();

  const [cards, setCards] = useState<FlashcardData[]>(() =>
    getStoredMemorizationCards()
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("todas");
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<FlashcardData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FlashcardData | null>(null);

  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Componente Passivo");
  const [formImageSrc, setFormImageSrc] = useState("/components/resistor.png");
  const [formFunctionText, setFormFunctionText] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formOptions, setFormOptions] = useState<string[]>(["", "", "", ""]);
  const [formCorrectIndex, setFormCorrectIndex] = useState(0);
  const [formSynonyms, setFormSynonyms] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "components");

      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Erro ao enviar imagem.", "error");
        return;
      }

      setFormImageSrc(data.rawUrl || data.path);
      showToast("Imagem enviada para o GitHub com sucesso!");
    } catch {
      showToast("Erro de conexão ao enviar imagem.", "error");
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const categories = useMemo(
    () => Array.from(new Set(cards.map((c) => c.category))),
    [cards]
  );

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cards.filter((c) => {
      const matchesCat =
        selectedCategory === "todas" || c.category === selectedCategory;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.functionText.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [cards, searchTerm, selectedCategory]);

  const totalSynonyms = useMemo(
    () => cards.reduce((acc, c) => acc + c.synonyms.length, 0),
    [cards]
  );

  const openCreateModal = () => {
    setEditingCard(null);
    setFormName("");
    setFormCategory("Componente Passivo");
    setFormImageSrc("/components/resistor.png");
    setFormFunctionText("");
    setFormDescription("");
    setFormOptions(["", "", "", ""]);
    setFormCorrectIndex(0);
    setFormSynonyms("");
    playPopupOpen();
    setIsModalOpen(true);
  };

  const openEditModal = (card: FlashcardData) => {
    setEditingCard(card);
    setFormName(card.name);
    setFormCategory(card.category);
    setFormImageSrc(card.imageSrc);
    setFormFunctionText(card.functionText);
    setFormDescription(card.description);
    setFormOptions(
      card.options.length >= 4
        ? [...card.options]
        : [
            card.options[0] || "",
            card.options[1] || "",
            card.options[2] || "",
            card.options[3] || "",
          ]
    );
    setFormCorrectIndex(card.correctOptionIndex);
    setFormSynonyms(card.synonyms.join(", "));
    playPopupOpen();
    setIsModalOpen(true);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = formName.trim();
    const cleanCategory = formCategory.trim();
    const cleanFunction = formFunctionText.trim();
    const cleanDescription = formDescription.trim();
    const cleanOptions = formOptions.map((o) => o.trim());

    if (!cleanName || !cleanCategory || !cleanFunction || !cleanDescription) {
      showToast("Preencha todos os campos obrigatórios.", "error");
      return;
    }

    if (cleanOptions.some((o) => !o)) {
      showToast("Preencha todas as 4 alternativas do Modo Lúdico.", "error");
      return;
    }

    const parsedSynonyms = formSynonyms
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (parsedSynonyms.length === 0) {
      parsedSynonyms.push(cleanName.toLowerCase());
    }

    const nextCard: FlashcardData = {
      id: editingCard ? editingCard.id : `card-${Date.now()}`,
      name: cleanName,
      category: cleanCategory,
      imageSrc: formImageSrc.trim() || "/components/resistor.png",
      functionText: cleanFunction,
      description: cleanDescription,
      options: cleanOptions,
      correctOptionIndex: formCorrectIndex,
      synonyms: parsedSynonyms,
    };

    const updated = editingCard
      ? cards.map((c) => (c.id === editingCard.id ? nextCard : c))
      : [nextCard, ...cards];

    setCards(updated);
    saveStoredMemorizationCards(updated);
    setIsModalOpen(false);
    showToast(
      editingCard
        ? "Flashcard atualizado com sucesso!"
        : "Novo flashcard adicionado ao jogo!"
    );
  };

  const handleDeleteCard = () => {
    if (!deleteTarget) return;
    if (cards.length <= 1) {
      showToast("Mantenha pelo menos 1 flashcard cadastrado.", "error");
      setDeleteTarget(null);
      return;
    }
    const updated = cards.filter((c) => c.id !== deleteTarget.id);
    setCards(updated);
    saveStoredMemorizationCards(updated);
    setDeleteTarget(null);
    showToast(`Flashcard "${deleteTarget.name}" removido.`);
  };

  const handleRestoreDefaults = () => {
    const defaults = resetStoredMemorizationCards();
    setCards(defaults);
    showToast("Flashcards restaurados para a lista padrão!");
  };

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-10 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-lab-lavender-text">
              <ShieldCheck className="w-4 h-4" />
              <span>Painel Administrativo</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-lab-text">
              Gerenciamento de Memorização
            </h1>
            <p className="text-sm md:text-base text-lab-muted font-semibold">
              Crie, edite e organize os flashcards, alternativas e sinônimos do Jogo de Memorização.
            </p>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-lab-surface hover:bg-lab-tint border border-lab-border text-lab-text font-bold text-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restaurar Padrão</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text font-bold text-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Flashcard</span>
              </button>
            </div>
          )}
        </div>

        {toast && (
          <div
            role="status"
            className={`p-4 rounded-xl border font-semibold text-sm flex items-center justify-between gap-3 ${
              toast.type === "success"
                ? "bg-lab-success-bg border-lab-success-border text-lab-success-text"
                : "bg-lab-error-bg border-lab-error-border text-lab-error-text"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!authLoading && !isAdmin ? (
          <div className="bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col items-center text-center gap-4 max-w-xl mx-auto my-8">
            <div className="w-14 h-14 rounded-2xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-lab-lavender-text" />
            </div>
            <h2 className="text-xl font-bold text-lab-text">
              Acesso exclusivo para administradores
            </h2>
            <p className="text-sm text-lab-muted font-semibold">
              Entre com sua conta administrativa para gerenciar os flashcards do jogo de memorização.
            </p>
            <Link
              href="/admin/login?redirect=/admin/memorizacao"
              className="bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text px-6 py-3 rounded-xl font-bold text-sm transition-colors"
            >
              Ir para Login Admin
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                  <Dices className="w-6 h-6 text-lab-primary-strong" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Flashcards Ativos
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {cards.length}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
                  <Layers className="w-6 h-6 text-lab-lavender-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Categorias
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {categories.length}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-success-bg border border-lab-success-border/50 flex items-center justify-center">
                  <Tag className="w-6 h-6 text-lab-success-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Sinônimos Mapeados
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {totalSynonyms}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-96">
                <Search className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar componente, função ou descrição..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filtrar por categoria"
                className="px-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong cursor-pointer"
              >
                <option value="todas">Todas as categorias ({cards.length})</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({cards.filter((c) => c.category === cat).length})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-lab-surface border border-lab-border rounded-2xl p-6 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-16 h-16 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center p-2">
                        <Image
                          src={card.imageSrc}
                          alt={card.name}
                          fill
                          unoptimized
                          className="object-contain p-1.5"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-lab-lavender-text">
                          {card.category}
                        </span>
                        <h2 className="text-lg font-extrabold text-lab-text">
                          {card.name}
                        </h2>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(card)}
                        className="p-2 rounded-xl bg-lab-tint hover:bg-lab-border/70 border border-lab-border text-lab-text transition-colors cursor-pointer"
                        title="Editar flashcard"
                      >
                        <Edit3 className="w-4 h-4 text-lab-primary-strong" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(card)}
                        className="p-2 rounded-xl bg-lab-error-bg hover:bg-lab-error-border/30 border border-lab-error-border text-lab-error-text transition-colors cursor-pointer"
                        title="Excluir flashcard"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs sm:text-sm text-lab-muted leading-relaxed">
                    <strong className="text-lab-text">Função:</strong> {card.functionText}
                  </div>

                  <p className="text-xs text-lab-muted leading-relaxed">
                    {card.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-lab-border">
                    {card.options.map((opt, idx) => (
                      <span
                        key={idx}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 ${
                          idx === card.correctOptionIndex
                            ? "bg-lab-success-bg border-lab-success-border text-lab-success-text"
                            : "bg-lab-canvas border-lab-border text-lab-muted"
                        }`}
                      >
                        {idx === card.correctOptionIndex && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {opt}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121926]/70 overflow-y-auto"
          onClick={() => {
            playPopupClose();
            setIsModalOpen(false);
          }}
        >
          <div
            className="bg-lab-surface border border-lab-border text-lab-text w-full max-w-2xl rounded-2xl p-6 my-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-lab-border pb-4">
              <h2 className="text-xl font-extrabold text-lab-text">
                {editingCard ? "Editar Flashcard" : "Novo Flashcard de Memorização"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  playPopupClose();
                  setIsModalOpen(false);
                }}
                className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text hover:bg-lab-tint cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-lab-text">
                    Nome do Componente *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ex: Sensor Ultrassônico HC-SR04"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-lab-text">
                    Categoria *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ex: Componente Passivo"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-lab-text">
                    Imagem Padrão
                  </label>
                  <select
                    value={
                      AVAILABLE_COMPONENT_IMAGES.some((i) => i.value === formImageSrc)
                        ? formImageSrc
                        : ""
                    }
                    onChange={(e) => {
                      if (e.target.value) setFormImageSrc(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong cursor-pointer"
                  >
                    <option value="">Selecionar ilustração...</option>
                    {AVAILABLE_COMPONENT_IMAGES.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-bold text-lab-text">
                    Enviar Imagem para o GitHub *
                  </label>
                  <label className="w-full px-3.5 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/60 border border-lab-border text-lab-text text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                    {isUploadingImage ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-lab-primary-strong" />
                        <span>Escolher arquivo (PNG, JPG, SVG)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleUploadImage}
                      disabled={isUploadingImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Função Principal *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Limitar corrente elétrica e proteger LEDs."
                  value={formFunctionText}
                  onChange={(e) => setFormFunctionText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Descrição Técnica *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Explicação exibida no verso do flashcard..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-lab-text">
                  Alternativas (Modo Lúdico) — marque a correta *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {formOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                        formCorrectIndex === idx
                          ? "bg-lab-success-bg border-lab-success-border"
                          : "bg-lab-canvas border-lab-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name="card_correct_opt"
                        checked={formCorrectIndex === idx}
                        onChange={() => setFormCorrectIndex(idx)}
                        className="w-4 h-4 accent-lab-secondary cursor-pointer"
                      />
                      <input
                        type="text"
                        required
                        placeholder={`Opção ${String.fromCharCode(65 + idx)}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...formOptions];
                          next[idx] = e.target.value;
                          setFormOptions(next);
                        }}
                        className="flex-1 bg-transparent text-sm font-semibold text-lab-text focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Sinônimos Aceitos no Modo Avançado (separados por vírgula)
                </label>
                <input
                  type="text"
                  placeholder="ex: resistor, resistencia, resistor 220"
                  value={formSynonyms}
                  onChange={(e) => setFormSynonyms(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-lab-border">
                <button
                  type="button"
                  onClick={() => {
                    playPopupClose();
                    setIsModalOpen(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/70 text-lab-text text-sm font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text text-sm font-bold cursor-pointer"
                >
                  {editingCard ? "Salvar Alterações" : "Criar Flashcard"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121926]/70"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-lab-surface border border-lab-border text-lab-text w-full max-w-md rounded-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-lab-error-text">
              <AlertCircle className="w-6 h-6" />
              <h2 className="text-lg font-extrabold text-lab-text">
                Confirmar exclusão
              </h2>
            </div>
            <p className="text-sm text-lab-muted font-semibold">
              Deseja remover o flashcard{" "}
              <strong className="text-lab-text">{deleteTarget.name}</strong>?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/70 text-lab-text text-sm font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteCard}
                className="px-4 py-2.5 rounded-xl bg-lab-error-text text-white text-sm font-bold cursor-pointer"
              >
                Excluir Flashcard
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>
    </div>
  );
}
