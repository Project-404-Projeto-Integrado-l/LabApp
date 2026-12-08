import type { FlashcardData } from "@/components/memorizacao/flashcard";

const STORAGE_KEY = "labapp_memorizacao_cards_v1";

export const AVAILABLE_COMPONENT_IMAGES: { label: string; value: string }[] = [
  { label: "Resistor", value: "/components/resistor.png" },
  { label: "LED Vermelho", value: "/components/led-vermelho.png" },
  { label: "Arduino Uno", value: "/components/arduino.png" },
  { label: "Capacitor", value: "/components/capacitor.png" },
  { label: "Botão (Push Button)", value: "/components/botao.png" },
  { label: "Bateria 9V", value: "/components/bateria-9v.png" },
];

export const DEFAULT_MEMORIZATION_CARDS: FlashcardData[] = [
  {
    id: "card-resistor",
    name: "Resistor",
    category: "Componente Passivo",
    description:
      "Componente eletrônico que oferece oposição à passagem da corrente elétrica. É fundamental para limitar a corrente e proteger LEDs e outros circuitos contra queima.",
    functionText: "Limitar corrente elétrica e atuar como divisor de tensão no circuito.",
    imageSrc: "/components/resistor.png",
    options: ["Resistor", "Capacitor", "Indutor", "Diodo Zener"],
    correctOptionIndex: 0,
    synonyms: [
      "resistor",
      "resistencia",
      "resistor de filme",
      "resistor 220",
      "resistor 220 ohm",
      "resistor 220 ohms",
    ],
  },
  {
    id: "card-led",
    name: "LED (Diodo Emissor de Luz)",
    category: "Semicondutor Óptico",
    description:
      "Diodo semicondutor que emite luz quando percorrido por corrente contínua no sentido direto. Possui polaridade definida: terminal longo é o anodo (+) e terminal curto é o catodo (-).",
    functionText: "Sinalização luminosa de estados e indicadores visuais no projeto.",
    imageSrc: "/components/led-vermelho.png",
    options: ["LDR (Fotoresistor)", "LED (Diodo Emissor de Luz)", "Fototransistor", "Lâmpada Neon"],
    correctOptionIndex: 1,
    synonyms: ["led", "led vermelho", "diodo emissor de luz", "diodo led"],
  },
  {
    id: "card-arduino",
    name: "Arduino Uno",
    category: "Placa Microcontroladora",
    description:
      "Placa de desenvolvimento aberta baseada no microcontrolador ATmega328P. Possui 14 pinos digitais, 6 pinos analógicos e conexão USB para alimentação e gravação de firmware.",
    functionText:
      "Cérebro do projeto: processa comandos em código C++, lê sensores e controla atuadores.",
    imageSrc: "/components/arduino.png",
    options: ["Raspberry Pi", "Protoboard", "Arduino Uno", "Módulo ESP32"],
    correctOptionIndex: 2,
    synonyms: ["arduino", "arduino uno", "placa arduino", "microcontrolador arduino"],
  },
  {
    id: "card-capacitor",
    name: "Capacitor",
    category: "Componente Passivo",
    description:
      "Componente capaz de armazenar cargas elétricas em um campo eletrostático e liberá-las rapidamente. Essencial para filtragem de ruídos em fontes e desacoplamento de sinais.",
    functionText: "Armazenar cargas e estabilizar variações de tensão na alimentação.",
    imageSrc: "/components/capacitor.png",
    options: ["Transformador", "Bateria", "Potenciômetro", "Capacitor"],
    correctOptionIndex: 3,
    synonyms: ["capacitor", "condensador", "capacitor eletrolitico", "capacitor ceramico"],
  },
  {
    id: "card-botao",
    name: "Botão (Push Button)",
    category: "Entrada Digital",
    description:
      "Chave táctil momentânea que fecha o contato elétrico apenas enquanto pressionada. Permite que o microcontrolador receba comandos humanos de pulso digital (HIGH ou LOW).",
    functionText: "Fornecer sinal digital de acionamento manual ao microcontrolador.",
    imageSrc: "/components/botao.png",
    options: ["Botão (Push Button)", "Relé Eletromecânico", "Chave Alavanca", "Trimpot"],
    correctOptionIndex: 0,
    synonyms: [
      "botao",
      "botão",
      "push button",
      "pulsador",
      "chave tactil",
      "chave táctil",
      "interruptor",
    ],
  },
  {
    id: "card-bateria",
    name: "Bateria 9V",
    category: "Fonte de Energia",
    description:
      "Fonte portátil de alimentação de corrente contínua (DC) com tensão nominal de 9 Volts. Usada para garantir funcionamento móvel e autônomo ao protótipo sem conexão USB.",
    functionText: "Fornecer tensão contínua portátil para alimentar o Arduino e módulos.",
    imageSrc: "/components/bateria-9v.png",
    options: ["Pilha AA", "Bateria 9V", "Célula de Lítio", "Power Bank USB"],
    correctOptionIndex: 1,
    synonyms: [
      "bateria",
      "bateria 9v",
      "bateria de 9v",
      "bateria 9 volts",
      "fonte 9v",
      "pilha 9v",
    ],
  },
];

/**
 * Carrega os flashcards salvos localmente ou retorna os padrões do sistema.
 */
export function getStoredMemorizationCards(): FlashcardData[] {
  if (typeof window === "undefined") return DEFAULT_MEMORIZATION_CARDS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_MEMORIZATION_CARDS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as FlashcardData[];
    }
    return DEFAULT_MEMORIZATION_CARDS;
  } catch {
    return DEFAULT_MEMORIZATION_CARDS;
  }
}

/**
 * Salva a lista atualizada de flashcards no armazenamento local do navegador.
 */
export function saveStoredMemorizationCards(cards: FlashcardData[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // Ignora erro de quota do navegador
  }
}

/**
 * Restaura os flashcards de memorização para a lista padrão inicial.
 */
export function resetStoredMemorizationCards(): FlashcardData[] {
  saveStoredMemorizationCards(DEFAULT_MEMORIZATION_CARDS);
  return DEFAULT_MEMORIZATION_CARDS;
}
