import { QuizQuestion } from "@/lib/supabase";

export interface ExtendedQuizQuestion extends QuizQuestion {
  code_snippet?: string;
}

export const DEFAULT_QUIZ_QUESTIONS: ExtendedQuizQuestion[] = [
  // ========================
  // INICIANTE (4 perguntas)
  // ========================
  {
    id: "00000000-0000-0000-0000-000000000001",
    question: "Qual pino do Arduino Uno deve ser conectado ao terminal negativo (terra) de um circuito elétrico?",
    options: ["5V", "GND", "RESET", "AREF"],
    correct_option_index: 1,
    explanation: "GND significa Ground (Terra) e representa a referência de 0 Volts (polo negativo) em circuitos eletrônicos.",
    category: "eletronica",
    difficulty: "iniciante",
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    question: "Qual função no código do Arduino é executada repetidamente em um loop infinito após a inicialização?",
    options: ["setup()", "loop()", "pinMode()", "digitalWrite()"],
    correct_option_index: 1,
    explanation: "A função void loop() roda continuamente em ciclo infinito enquanto o Arduino estiver ligado à alimentação.",
    category: "programacao",
    difficulty: "iniciante",
    code_snippet: "void loop() {\n  // Este bloco de comandos repete continuamente\n}",
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    question: "Qual componente é essencial para evitar que um LED queime ao ser conectado a uma saída de 5V?",
    options: ["Capacitor", "Resistor", "Potenciômetro", "Diodo Zener"],
    correct_option_index: 1,
    explanation: "O resistor limita a corrente elétrica que percorre o LED, protegendo o componente contra sobrecarga térmica.",
    category: "eletronica",
    difficulty: "iniciante",
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    question: "Qual função do Arduino é executada apenas uma única vez quando a placa é ligada ou reiniciada?",
    options: ["loop()", "delay()", "setup()", "analogRead()"],
    correct_option_index: 2,
    explanation: "A função void setup() roda uma única vez no início do programa e serve para configurações iniciais, como pinMode().",
    category: "programacao",
    difficulty: "iniciante",
  },

  // ============================
  // INTERMEDIÁRIO (4 perguntas)
  // ============================
  {
    id: "00000000-0000-0000-0000-000000000005",
    question: "O que o comando digitalRead(pino) faz quando chamado no código do Arduino?",
    options: [
      "Envia um sinal de 5V para o pino",
      "Lê se o pino está em estado HIGH (5V) ou LOW (0V)",
      "Configura o pino como saída de alta potência",
      "Reinicia o microcontrolador ATmega328P",
    ],
    correct_option_index: 1,
    explanation: "digitalRead() realiza a leitura lógica de um pino digital, retornando HIGH (~5V) ou LOW (~0V).",
    category: "programacao",
    difficulty: "intermediario",
    code_snippet: "int estadoBotao = digitalRead(7);",
  },
  {
    id: "00000000-0000-0000-0000-000000000006",
    question: "Qual função deve ser chamada dentro do setup() para definir um pino digital como entrada (INPUT) ou saída (OUTPUT)?",
    options: ["analogRead()", "delay()", "pinMode()", "Serial.begin()"],
    correct_option_index: 2,
    explanation: "A função pinMode(pino, modo) configura o comportamento do pino como INPUT, INPUT_PULLUP ou OUTPUT antes de usá-lo.",
    category: "programacao",
    difficulty: "intermediario",
    code_snippet: "void setup() {\n  pinMode(13, OUTPUT);\n}",
  },
  {
    id: "00000000-0000-0000-0000-000000000007",
    question: "Em uma protoboard, como os furos das fileiras centrais (a–e e f–j) são conectados internamente?",
    options: [
      "Em colunas verticais separadas por um canal central",
      "Todos os furos ligados em uma única trilha",
      "Apenas em linhas horizontais de ponta a ponta",
      "Somente pelos terminais de alimentação externa",
    ],
    correct_option_index: 0,
    explanation: "Os furos de a–e formam um grupo e ficam isolados dos furos f–j pelo sulco central, evitando curtos em circuitos integrados.",
    category: "hardware",
    difficulty: "intermediario",
  },
  {
    id: "00000000-0000-0000-0000-000000000008",
    question: "Para pausar a execução do programa por exatamente 2 segundos no Arduino, qual comando deve ser utilizado?",
    options: ["delay(2);", "wait(2000);", "delay(2000);", "sleep(2);"],
    correct_option_index: 2,
    explanation: "A função delay() recebe o tempo em milissegundos. Como 1 segundo equivale a 1000 ms, 2 segundos equivalem a delay(2000).",
    category: "programacao",
    difficulty: "intermediario",
  },

  // ========================
  // AVANÇADO (4 perguntas)
  // ========================
  {
    id: "00000000-0000-0000-0000-000000000009",
    question: "Qual é o valor da tensão de saída dos pinos digitais do Arduino Uno quando em estado HIGH?",
    options: ["3.3V", "5V", "12V", "0V"],
    correct_option_index: 1,
    explanation: "No Arduino Uno, que opera em nível lógico TTL de 5V, o estado HIGH fornece aproximadamente 5 Volts.",
    category: "hardware",
    difficulty: "avancado",
  },
  {
    id: "00000000-0000-0000-0000-000000000010",
    question: "Qual sensor é indicado para medir a distância até um obstáculo utilizando ondas sonoras ultrassônicas?",
    options: [
      "LDR (Sensor de Luz)",
      "Sensor Ultrassônico HC-SR04",
      "Sensor de Temperatura DHT11",
      "Potenciômetro Linear",
    ],
    correct_option_index: 1,
    explanation: "O HC-SR04 emite pulsos ultrassônicos pelo pino Trig e mede o tempo de retorno do eco no pino Echo para calcular a distância.",
    category: "sensores",
    difficulty: "avancado",
  },
  {
    id: "00000000-0000-0000-0000-000000000011",
    question: "Para controlar o brilho gradual de um LED com analogWrite() via PWM no Arduino Uno, qual faixa de valores é aceita?",
    options: ["0 a 100", "0 a 255", "0 a 1023", "1 a 10"],
    correct_option_index: 1,
    explanation: "Os pinos PWM (~) do Arduino Uno possuem resolução de 8 bits, aceitando valores de 0 (0%) a 255 (100% do ciclo de trabalho).",
    category: "programacao",
    difficulty: "avancado",
    code_snippet: "analogWrite(9, 128); // Aproximadamente 50% de brilho",
  },
  {
    id: "00000000-0000-0000-0000-000000000012",
    question: "Qual faixa de valores inteiros a função analogRead(A0) retorna ao converter uma tensão de 0V a 5V no Arduino Uno?",
    options: ["0 a 255", "0 a 500", "0 a 1023", "0 a 4095"],
    correct_option_index: 2,
    explanation: "O conversor analógico-digital (ADC) do Arduino Uno tem 10 bits de resolução, mapeando 0V–5V para valores de 0 a 1023.",
    category: "sensores",
    difficulty: "avancado",
  },
];
