/**
 * Conteúdo inicial da trilha da LARP.
 *
 * Isto é conteúdo real de partida, não preenchimento: serve para a equipe
 * conseguir rodar o bootcamp no dia seguinte e ir ajustando pelo painel.
 */

export type SeedMaterial = {
  type: "TEXT" | "CODE" | "IMAGE" | "VIDEO" | "PDF" | "LINK" | "DOC" | "FILE";
  title: string;
  description?: string;
  url?: string;
  content?: string;
  language?: string;
};

export type SeedQuestion = {
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER";
  prompt: string;
  explanation?: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  xpReward: number;
  options?: { text: string; correct?: boolean }[];
  correctBoolean?: boolean;
  acceptedAnswers?: string[];
};

export type SeedLesson = {
  title: string;
  summary: string;
  content: string;
  estimatedMinutes: number;
  xpReward: number;
  materials?: SeedMaterial[];
};

export type SeedChallenge = {
  title: string;
  description: string;
  objective: string;
  instructions: string;
  materialsNeeded: string;
  scope: "INDIVIDUAL" | "TEAM";
  difficulty: "EASY" | "MEDIUM" | "HARD" | "EXPERT";
  xpReward: number;
  /** Dias a partir do início do bootcamp. */
  dueInDays: number;
  criteria: string[];
};

export type SeedModule = {
  code: string;
  title: string;
  summary: string;
  objective: string;
  description: string;
  icon: string;
  color: string;
  estimatedMinutes: number;
  xpReward: number;
  lessons: SeedLesson[];
  questions: SeedQuestion[];
  challenges: SeedChallenge[];
  materials?: SeedMaterial[];
};

export const CURRICULUM: SeedModule[] = [
  {
    code: "01",
    title: "Pensamento Computacional",
    summary: "Como quebrar um problema grande em passos que uma máquina consegue executar.",
    objective:
      "Desenvolver a capacidade de decompor problemas, reconhecer padrões e escrever algoritmos claros antes de escrever código.",
    description:
      "Antes de programar ou montar um circuito, é preciso pensar. Este módulo trabalha as quatro bases do pensamento computacional e é a fundação de tudo que vem depois na trilha.",
    icon: "puzzle",
    color: "#F5B301",
    estimatedMinutes: 90,
    xpReward: 100,
    lessons: [
      {
        title: "Os quatro pilares",
        summary: "Decomposição, reconhecimento de padrões, abstração e algoritmos.",
        estimatedMinutes: 15,
        xpReward: 20,
        content: `## O que é pensamento computacional

Pensamento computacional não é "pensar como um computador". É organizar um problema de um jeito que permita resolvê-lo com passos claros — por uma pessoa, por um robô ou por um programa.

Ele se apoia em quatro pilares.

## Decomposição

Quebrar um problema grande em partes menores e tratáveis.

Um robô seguidor de linha parece complicado. Decomposto, vira:

- ler os sensores;
- decidir para onde ir;
- acionar os motores;
- repetir.

Cada parte pode ser resolvida e testada isoladamente.

## Reconhecimento de padrões

Perceber o que se repete. Se "ler sensor → decidir → agir" aparece no seguidor de linha, no braço robótico e no sistema de estacionamento, então esse é um padrão — e você já sabe metade da solução do próximo problema.

## Abstração

Ignorar o que não importa agora. Ao planejar a lógica do robô, você não precisa saber a corrente exata do motor. Precisa saber que "o motor gira para frente".

## Algoritmos

A sequência de passos, sem ambiguidade.

> Um algoritmo é uma receita: qualquer pessoa seguindo os mesmos passos deve chegar ao mesmo resultado.

**Exemplo — acender um LED com botão:**

1. Ler o estado do botão.
2. Se o botão estiver pressionado, ligar o LED.
3. Senão, desligar o LED.
4. Voltar ao passo 1.

Simples assim. E é exatamente essa estrutura que você vai escrever em código no módulo 3.`,
        materials: [
          {
            type: "TEXT",
            title: "Exercício mental",
            description: "Faça antes de seguir para o próximo conteúdo.",
            content: `Descreva, em passos numerados, como você explicaria para um robô a tarefa de **fazer um café**.

Seja implacável: o robô não sabe nada. "Pegar a xícara" já assume que ele sabe o que é uma xícara e onde ela está.

Isso é decomposição na prática.`,
          },
        ],
      },
      {
        title: "Lógica e condições",
        summary: "Verdadeiro, falso e as decisões que um sistema toma.",
        estimatedMinutes: 15,
        xpReward: 20,
        content: `## Tudo se resume a verdadeiro ou falso

Um circuito digital e um programa compartilham a mesma base: valores booleanos. Ligado ou desligado. 1 ou 0. Verdadeiro ou falso.

## Operadores lógicos

- **E (AND)** — verdadeiro apenas se **ambos** forem verdadeiros.
- **OU (OR)** — verdadeiro se **pelo menos um** for verdadeiro.
- **NÃO (NOT)** — inverte o valor.

**Na prática:**

\`\`\`
se (sensor_detectou E porta_fechada) entao
    acionar_alarme
fim
\`\`\`

O alarme só dispara se as duas condições forem verdadeiras ao mesmo tempo.

## Tabela verdade do E

| A | B | A E B |
|---|---|-------|
| 0 | 0 | 0 |
| 0 | 1 | 0 |
| 1 | 0 | 0 |
| 1 | 1 | 1 |

## Por que isso importa na robótica

Um robô que decide "virar à esquerda se o sensor da direita detectar obstáculo **e** o da esquerda estiver livre" está executando lógica booleana. Você vai escrever exatamente isso no módulo 7.`,
      },
      {
        title: "Repetição e o laço principal",
        summary: "Por que todo robô vive dentro de um loop infinito.",
        estimatedMinutes: 12,
        xpReward: 20,
        content: `## O laço que nunca termina

Um robô não executa uma tarefa e morre. Ele fica lendo o ambiente e reagindo, indefinidamente.

Esse é o **laço principal** — e é a estrutura mais importante da robótica embarcada.

\`\`\`
repetir para sempre:
    ler sensores
    decidir
    agir
\`\`\`

No Arduino, isso tem nome: a função \`loop()\`. Tudo que está lá dentro roda milhares de vezes por segundo.

## Repetição contada

Quando você sabe quantas vezes precisa repetir:

\`\`\`
para i de 1 ate 5:
    piscar_led
\`\`\`

## Repetição condicional

Quando você repete enquanto algo for verdade:

\`\`\`
enquanto (distancia > 20):
    andar_para_frente
\`\`\`

## O erro clássico

Colocar dentro do laço principal algo que trava tudo — como uma espera longa. Enquanto o robô "dorme", ele está cego. Um robô que espera 2 segundos não vê o obstáculo que apareceu no meio desse tempo.

Guarde isso: **no laço principal, nada pode bloquear.**`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Você precisa construir um robô que desvia de obstáculos. Qual atividade representa melhor a DECOMPOSIÇÃO do problema?",
        explanation:
          "Decompor é quebrar o problema em partes menores que podem ser resolvidas e testadas separadamente.",
        difficulty: "EASY",
        xpReward: 10,
        options: [
          {
            text: "Separar em: ler distância, decidir direção, acionar motores e repetir",
            correct: true,
          },
          { text: "Comprar todos os componentes de uma vez" },
          { text: "Escrever todo o código em uma única função" },
          { text: "Desenhar o robô em perspectiva" },
        ],
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "Na operação lógica E (AND), o resultado é verdadeiro quando pelo menos uma das entradas for verdadeira.",
        explanation:
          "Isso descreve o OU (OR). O E só resulta verdadeiro quando TODAS as entradas forem verdadeiras.",
        difficulty: "EASY",
        xpReward: 10,
        correctBoolean: false,
      },
      {
        type: "SHORT_ANSWER",
        prompt:
          "Qual é o nome da estrutura que faz um robô ficar repetindo 'ler sensores, decidir, agir' indefinidamente?",
        explanation:
          "É o laço principal (loop). No Arduino ele é literalmente a função loop().",
        difficulty: "EASY",
        xpReward: 10,
        acceptedAnswers: ["laco principal", "loop", "laco", "loop principal", "laço principal"],
      },
    ],
    challenges: [
      {
        title: "Algoritmo do dia a dia",
        description:
          "Escolha uma tarefa cotidiana e descreva o algoritmo completo para que um robô a execute, sem deixar nenhum passo implícito.",
        objective:
          "Exercitar decomposição e clareza algorítmica antes de encostar em qualquer código.",
        instructions: `Escolha uma tarefa: escovar os dentes, atravessar a rua, organizar a mochila, fazer um sanduíche.

Escreva o algoritmo em passos numerados, considerando que o robô:

- não sabe o que é nenhum objeto até você descrever;
- não improvisa;
- precisa de condições explícitas ("se… então…").

Inclua ao menos uma **condição** e uma **repetição**.

Envie o algoritmo como texto na descrição da entrega.`,
        materialsNeeded: "Nenhum material físico — apenas raciocínio e texto.",
        scope: "INDIVIDUAL",
        difficulty: "EASY",
        xpReward: 40,
        dueInDays: 3,
        criteria: [
          "Clareza e ausência de ambiguidade nos passos",
          "Uso correto de condição",
          "Uso correto de repetição",
          "Decomposição adequada da tarefa",
        ],
      },
    ],
  },

  {
    code: "02",
    title: "Eletrônica",
    summary: "Tensão, corrente, resistência e os primeiros circuitos na protoboard.",
    objective:
      "Montar circuitos básicos com segurança, entendendo o que acontece fisicamente em cada componente.",
    description:
      "Robótica é software encontrando o mundo físico. Este módulo cobre o mínimo de eletrônica para você montar circuitos sem queimar componentes — nem o Arduino.",
    icon: "microchip",
    color: "#4EA8DE",
    estimatedMinutes: 120,
    xpReward: 120,
    lessons: [
      {
        title: "Tensão, corrente e resistência",
        summary: "A Lei de Ohm explicada sem decoreba.",
        estimatedMinutes: 18,
        xpReward: 25,
        content: `## A analogia da água

É imperfeita, mas funciona para começar:

- **Tensão (V)** — a pressão da água no cano. Medida em volts.
- **Corrente (I)** — o volume de água passando. Medida em ampères.
- **Resistência (R)** — o quanto o cano é estreito. Medida em ohms (Ω).

## Lei de Ohm

\`\`\`
V = R × I
\`\`\`

Reorganizando, o que você mais vai usar na prática:

\`\`\`
I = V / R
\`\`\`

## Por que o LED precisa de resistor

Um LED comum funciona com cerca de **2 V** e suporta cerca de **20 mA** (0,02 A). O Arduino entrega **5 V**.

Ligar o LED direto nos 5 V faz passar corrente demais — e ele queima, às vezes na hora, às vezes depois de alguns minutos.

O resistor absorve a diferença:

\`\`\`
V_resistor = 5 V − 2 V = 3 V
R = 3 V / 0,02 A = 150 Ω
\`\`\`

Na prática usamos **220 Ω**, que é o valor comercial mais próximo e ainda deixa o LED com brilho adequado.

> Regra prática: LED no Arduino, resistor de 220 Ω. Sempre.

## Curto-circuito

Ligar o positivo direto no negativo sem carga nenhuma no caminho. A resistência tende a zero, a corrente dispara, algo esquenta e queima.

Antes de energizar qualquer circuito: **confira se existe um caminho direto entre 5 V e GND sem componente no meio.**`,
        materials: [
          {
            type: "TEXT",
            title: "Código de cores dos resistores",
            content: `As faixas indicam o valor. Para um resistor de 4 faixas:

- 1ª faixa — primeiro dígito
- 2ª faixa — segundo dígito
- 3ª faixa — multiplicador
- 4ª faixa — tolerância

**220 Ω** = vermelho, vermelho, marrom
**1 kΩ** = marrom, preto, vermelho
**10 kΩ** = marrom, preto, laranja

Na dúvida, use o multímetro. Ele nunca erra a leitura das cores.`,
          },
        ],
      },
      {
        title: "Protoboard sem mistério",
        summary: "Como as trilhas internas conectam seus componentes.",
        estimatedMinutes: 15,
        xpReward: 25,
        content: `## O que existe dentro da protoboard

A protoboard tem trilhas metálicas internas. Entender o desenho delas resolve 90% dos circuitos que "não funcionam".

## As duas regiões

**Barramentos de alimentação** — as linhas nas bordas, marcadas com **+** e **−**. São contínuas ao longo de toda a horizontal. É onde você distribui 5 V e GND.

**Área central** — as colunas numeradas. Aqui a conexão é **vertical**, em grupos de 5 furos, e há uma canaleta no meio que separa os dois lados.

## A canaleta central

Ela existe para acomodar circuitos integrados: cada perna do CI fica de um lado, sem curto entre elas.

## Os três erros mais comuns

1. **Componente na horizontal na área central** — as duas pernas caem na mesma trilha e ficam em curto. O componente simplesmente não faz nada.
2. **Esquecer de conectar o GND** do Arduino ao barramento negativo. Sem referência comum, nada funciona.
3. **Achar que os barramentos das duas bordas estão ligados entre si.** Não estão. Se precisar dos dois lados, faça a ponte com um jumper.

## Checklist antes de energizar

- Todos os componentes atravessam a canaleta ou estão em trilhas diferentes?
- GND do Arduino está no barramento negativo?
- Existe algum jumper ligando + direto no − sem carga?`,
      },
      {
        title: "LED, botão e resistor de pull-down",
        summary: "O primeiro circuito de entrada e saída.",
        estimatedMinutes: 18,
        xpReward: 25,
        content: `## LED: o polo importa

O LED só conduz em um sentido.

- **Anodo (+)** — perna mais longa.
- **Catodo (−)** — perna mais curta, e o lado do corpo tem um chanfro reto.

Invertido, ele simplesmente não acende. Não queima — mas também não funciona.

## Circuito do LED

\`\`\`
Pino 13 → resistor 220 Ω → anodo do LED → catodo → GND
\`\`\`

## Botão: o problema do pino flutuante

Um botão comum só fecha o contato enquanto pressionado. Quando solto, o pino do Arduino fica **flutuando** — sem ligação com 5 V nem com GND.

Um pino flutuante lê ruído: ora 0, ora 1, aleatoriamente. Seu botão vai parecer "possuído".

## Solução: resistor de pull-down

Um resistor de **10 kΩ** ligando o pino ao GND garante que, com o botão solto, o pino leia 0 de forma estável.

\`\`\`
5 V → botão → pino 2
pino 2 → resistor 10 kΩ → GND
\`\`\`

- Botão solto: o pino "enxerga" o GND através do resistor → lê **0**.
- Botão pressionado: os 5 V dominam (caminho de resistência muito menor) → lê **1**.

## Alternativa: pull-up interno

O Arduino tem resistores de pull-up embutidos. Usando \`INPUT_PULLUP\`, você liga o botão entre o pino e o GND e dispensa o resistor externo — mas a lógica inverte: solto lê **1**, pressionado lê **0**.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt: "Por que um LED comum precisa de resistor em série ao ser ligado no Arduino?",
        explanation:
          "O LED opera com cerca de 2 V e 20 mA. O Arduino entrega 5 V — o resistor limita a corrente para não queimar o componente.",
        difficulty: "EASY",
        xpReward: 10,
        options: [
          { text: "Para limitar a corrente e não queimar o LED", correct: true },
          { text: "Para aumentar o brilho do LED" },
          { text: "Para o LED acender na cor certa" },
          { text: "Para proteger contra inversão de polaridade" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Um botão ligado ao pino digital sem resistor de pull-down faz o pino apresentar leituras aleatórias. Qual é o nome desse problema?",
        explanation:
          "Sem referência a 5 V ou GND, o pino fica flutuante e capta ruído eletromagnético do ambiente.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          { text: "Pino flutuante", correct: true },
          { text: "Curto-circuito" },
          { text: "Sobretensão" },
          { text: "Queda de tensão" },
        ],
      },
      {
        type: "SHORT_ANSWER",
        prompt:
          "Na área central da protoboard, os furos de uma mesma coluna (grupo de 5) estão conectados em qual sentido: horizontal ou vertical?",
        explanation:
          "Na área central a conexão é vertical, em grupos de 5 furos. Os barramentos das bordas é que são horizontais.",
        difficulty: "EASY",
        xpReward: 10,
        acceptedAnswers: ["vertical", "verticalmente", "no sentido vertical"],
      },
    ],
    challenges: [
      {
        title: "Primeiro Circuito — LED com botão",
        description:
          "Monte um circuito em que o LED acende enquanto o botão estiver pressionado e apaga ao soltar. Sem código ainda: apenas eletrônica.",
        objective:
          "Montar um circuito de entrada e saída corretamente, com resistores adequados e sem curtos.",
        instructions: `1. Monte o LED com resistor de 220 Ω.
2. Monte o botão com resistor de pull-down de 10 kΩ.
3. Ligue o circuito de forma que o botão controle o LED diretamente.
4. Teste: o LED deve acender apenas com o botão pressionado.

**Envie:**

- uma foto nítida da protoboard montada;
- uma descrição de como você ligou cada componente;
- o que deu errado na primeira tentativa (se deu — e normalmente dá).`,
        materialsNeeded: `1x Protoboard
1x LED
1x Resistor 220 Ω
1x Resistor 10 kΩ
1x Botão (push button)
Jumpers
1x Arduino Uno (usado apenas como fonte de 5 V)`,
        scope: "INDIVIDUAL",
        difficulty: "EASY",
        xpReward: 60,
        dueInDays: 5,
        criteria: [
          "Circuito funcional",
          "Uso correto dos resistores",
          "Organização da montagem",
          "Clareza na explicação do que foi feito",
        ],
      },
    ],
  },

  {
    code: "03",
    title: "Programação",
    summary: "Variáveis, condições, laços e funções na linguagem do Arduino.",
    objective:
      "Escrever, ler e depurar programas simples, entendendo o fluxo de execução.",
    description:
      "Aqui o algoritmo do módulo 1 vira código de verdade. A linguagem do Arduino é baseada em C++, mas você só precisa de uma fração dela para começar.",
    icon: "code",
    color: "#34C98A",
    estimatedMinutes: 150,
    xpReward: 140,
    lessons: [
      {
        title: "setup(), loop() e variáveis",
        summary: "A estrutura de todo programa Arduino.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## As duas funções obrigatórias

Todo sketch de Arduino tem exatamente duas funções obrigatórias.

\`\`\`cpp
void setup() {
  // roda UMA vez, quando a placa liga
}

void loop() {
  // roda para sempre, milhares de vezes por segundo
}
\`\`\`

No \`setup()\` você configura: quais pinos são entrada, quais são saída, iniciar a comunicação serial. No \`loop()\` mora o comportamento do robô.

## Variáveis

Uma variável é um espaço nomeado na memória. No Arduino você declara o tipo.

\`\`\`cpp
int pinoLed = 13;        // números inteiros
float temperatura = 23.5; // números com decimais
bool ligado = true;       // verdadeiro ou falso
\`\`\`

\`int\` é o que você mais vai usar. \`float\` só quando precisar de casas decimais — ele é mais lento.

## Constantes

Se o valor nunca muda, deixe isso explícito:

\`\`\`cpp
const int PINO_BOTAO = 2;
\`\`\`

Além de evitar alterações acidentais, economiza memória.

## Programa completo: piscar um LED

\`\`\`cpp
const int PINO_LED = 13;

void setup() {
  pinMode(PINO_LED, OUTPUT);
}

void loop() {
  digitalWrite(PINO_LED, HIGH);
  delay(500);
  digitalWrite(PINO_LED, LOW);
  delay(500);
}
\`\`\`

Repare: nada de número solto no meio do código. O nome \`PINO_LED\` diz o que aquilo é — e se você mudar o LED de pino, altera em um lugar só.`,
      },
      {
        title: "Condições e entrada digital",
        summary: "Fazer o programa decidir com base no mundo real.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## if / else

\`\`\`cpp
if (condicao) {
  // executa se verdadeiro
} else {
  // executa se falso
}
\`\`\`

## Comparações

| Operador | Significado |
|---|---|
| \`==\` | igual a |
| \`!=\` | diferente de |
| \`>\` \`<\` | maior / menor |
| \`>=\` \`<=\` | maior ou igual / menor ou igual |

> Atenção ao erro clássico: \`=\` **atribui** um valor, \`==\` **compara**. Escrever \`if (x = 5)\` compila e faz coisa errada.

## Operadores lógicos

\`\`\`cpp
if (botao == HIGH && distancia < 20) { }  // E
if (botao == HIGH || sensor == HIGH) { }  // OU
if (!ligado) { }                          // NÃO
\`\`\`

## LED controlado por botão

Este é o módulo 2 virando código:

\`\`\`cpp
const int PINO_BOTAO = 2;
const int PINO_LED = 13;

void setup() {
  pinMode(PINO_BOTAO, INPUT);
  pinMode(PINO_LED, OUTPUT);
}

void loop() {
  int estado = digitalRead(PINO_BOTAO);

  if (estado == HIGH) {
    digitalWrite(PINO_LED, HIGH);
  } else {
    digitalWrite(PINO_LED, LOW);
  }
}
\`\`\`

## Depurar com Serial

Quando o programa não faz o que você espera, olhe para dentro dele:

\`\`\`cpp
void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.print("Botao: ");
  Serial.println(digitalRead(2));
  delay(200);
}
\`\`\`

Abra o Monitor Serial na IDE. Programar sem \`Serial.println\` é depurar no escuro.`,
      },
      {
        title: "Laços e funções",
        summary: "Repetir sem repetir código.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## for

Quando você sabe o número de repetições:

\`\`\`cpp
for (int i = 0; i < 5; i++) {
  digitalWrite(PINO_LED, HIGH);
  delay(200);
  digitalWrite(PINO_LED, LOW);
  delay(200);
}
\`\`\`

Três partes: inicialização, condição de continuação e incremento.

## while

Quando você repete enquanto algo for verdade:

\`\`\`cpp
while (digitalRead(PINO_BOTAO) == LOW) {
  // espera o botão ser pressionado
}
\`\`\`

Cuidado: se a condição nunca mudar, o programa trava aqui para sempre.

## Funções

Um bloco de código com nome. Serve para não repetir e para deixar o \`loop()\` legível.

\`\`\`cpp
void piscar(int pino, int vezes, int intervalo) {
  for (int i = 0; i < vezes; i++) {
    digitalWrite(pino, HIGH);
    delay(intervalo);
    digitalWrite(pino, LOW);
    delay(intervalo);
  }
}

void loop() {
  piscar(13, 3, 200);
  delay(1000);
}
\`\`\`

## Funções que devolvem valor

\`\`\`cpp
int somar(int a, int b) {
  return a + b;
}
\`\`\`

\`void\` significa "não devolve nada". Qualquer outro tipo exige um \`return\`.

## O sinal de que está na hora de criar uma função

Se você copiou e colou um trecho de código, ele deveria ser uma função. Sempre.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt: "Qual é a diferença entre setup() e loop() em um sketch do Arduino?",
        explanation:
          "setup() roda uma única vez na inicialização; loop() roda continuamente enquanto a placa estiver ligada.",
        difficulty: "EASY",
        xpReward: 10,
        options: [
          {
            text: "setup() executa uma vez ao ligar; loop() repete indefinidamente",
            correct: true,
          },
          { text: "setup() é opcional e loop() é obrigatória" },
          { text: "setup() controla entradas e loop() controla saídas" },
          { text: "Não há diferença, são intercambiáveis" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt: "O que há de errado com o trecho `if (estado = HIGH) { ... }`?",
        explanation:
          "`=` atribui, `==` compara. O código atribui HIGH a `estado` e a condição sempre será verdadeira.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          { text: "Usa atribuição (=) em vez de comparação (==)", correct: true },
          { text: "HIGH precisa estar entre aspas" },
          { text: "Falta ponto e vírgula dentro do if" },
          { text: "Nada — o código está correto" },
        ],
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "A função `Serial.println()` é útil para depurar um programa, mostrando valores no Monitor Serial.",
        explanation:
          "Exatamente. É a forma mais direta de enxergar o que está acontecendo dentro do programa.",
        difficulty: "EASY",
        xpReward: 10,
        correctBoolean: true,
      },
    ],
    challenges: [
      {
        title: "Primeiro Código — semáforo com pedestre",
        description:
          "Programe um semáforo de três LEDs com botão de pedestre: ao ser pressionado, o semáforo fecha para os carros e abre para o pedestre.",
        objective:
          "Aplicar variáveis, condições, laços e funções em um problema com comportamento sequencial.",
        instructions: `**Comportamento esperado:**

1. Ciclo normal: verde (5 s) → amarelo (2 s) → vermelho (5 s).
2. Quando o botão for pressionado, o ciclo deve ir para amarelo e depois vermelho, dando passagem ao pedestre.
3. Após o tempo de travessia, volta ao ciclo normal.

**Requisitos de código:**

- use \`const int\` para os pinos;
- crie ao menos **uma função própria** (ex.: \`acender(int pino)\`);
- comente as partes não óbvias.

**Envie:** o código completo como anexo do tipo Código e um vídeo curto do circuito funcionando.`,
        materialsNeeded: `1x Arduino Uno
1x Protoboard
3x LEDs (vermelho, amarelo, verde)
3x Resistores 220 Ω
1x Botão + resistor 10 kΩ
Jumpers`,
        scope: "INDIVIDUAL",
        difficulty: "MEDIUM",
        xpReward: 80,
        dueInDays: 7,
        criteria: [
          "Funcionamento do ciclo do semáforo",
          "Resposta correta ao botão do pedestre",
          "Organização e legibilidade do código",
          "Uso de funções e constantes",
        ],
      },
    ],
  },

  {
    code: "04",
    title: "Microcontroladores",
    summary: "O Arduino por dentro: pinos, portas, PWM e comunicação serial.",
    objective:
      "Compreender as capacidades e os limites da placa antes de conectar qualquer coisa nela.",
    description:
      "O microcontrolador é o cérebro do robô. Saber o que ele aguenta — e o que não aguenta — evita a maior parte dos componentes queimados de um bootcamp.",
    icon: "cpu",
    color: "#A78BFA",
    estimatedMinutes: 100,
    xpReward: 120,
    lessons: [
      {
        title: "Anatomia do Arduino Uno",
        summary: "O que cada grupo de pinos faz.",
        estimatedMinutes: 18,
        xpReward: 25,
        content: `## O chip

O Arduino Uno é uma placa em torno do microcontrolador **ATmega328P**: 32 KB de memória de programa, 2 KB de RAM, clock de 16 MHz.

Parece pouco — e é. Mas é mais do que suficiente para controlar sensores e motores. Restrição de recursos é parte do jogo em sistemas embarcados.

## Pinos digitais (0 a 13)

Trabalham com dois estados: \`HIGH\` (5 V) ou \`LOW\` (0 V).

- Pinos **0 e 1** são usados pela comunicação serial (USB). Evite usá-los para outra coisa.
- Pinos marcados com **~** (3, 5, 6, 9, 10, 11) suportam PWM.

## Pinos analógicos (A0 a A5)

Leem tensões variáveis entre 0 V e 5 V e convertem para um número de **0 a 1023** (conversor de 10 bits).

\`\`\`cpp
int leitura = analogRead(A0);  // 0 a 1023
float tensao = leitura * (5.0 / 1023.0);
\`\`\`

## Alimentação

- **5 V** e **3.3 V** — saídas reguladas para alimentar sensores.
- **VIN** — entrada para fonte externa (7 a 12 V).
- **GND** — referência. Há vários, todos interligados.

## Os limites que você precisa respeitar

| Limite | Valor |
|---|---|
| Corrente por pino | 40 mA (recomendado: 20 mA) |
| Corrente total nos pinos | 200 mA |
| Saída de 5 V (via USB) | ~500 mA |

**Consequência prática:** um motor DC puxa entre 100 e 500 mA. Ligar motor direto no pino do Arduino queima o pino — às vezes a placa inteira. Motores exigem driver e alimentação externa. Sempre.`,
      },
      {
        title: "PWM: intensidade a partir de pinos digitais",
        summary: "Como um pino que só sabe 0 e 5 V controla brilho e velocidade.",
        estimatedMinutes: 16,
        xpReward: 25,
        content: `## O truque

Um pino digital só entrega 0 V ou 5 V. Mas se ele alternar entre os dois **muito rápido**, o efeito médio é uma tensão intermediária.

Isso é **PWM** — Pulse Width Modulation, modulação por largura de pulso.

## Duty cycle

É a fração do tempo em que o sinal fica em nível alto.

- 0% ligado → equivale a 0 V → LED apagado
- 50% ligado → equivale a ~2,5 V → LED em meio brilho
- 100% ligado → equivale a 5 V → LED no brilho máximo

## analogWrite()

\`\`\`cpp
analogWrite(9, 0);    // 0%   — desligado
analogWrite(9, 127);  // 50%  — meio brilho
analogWrite(9, 255);  // 100% — brilho total
\`\`\`

O valor vai de **0 a 255** (8 bits) e só funciona nos pinos com **~**: 3, 5, 6, 9, 10, 11.

## Efeito de respiração

\`\`\`cpp
void loop() {
  for (int brilho = 0; brilho <= 255; brilho++) {
    analogWrite(9, brilho);
    delay(5);
  }
  for (int brilho = 255; brilho >= 0; brilho--) {
    analogWrite(9, brilho);
    delay(5);
  }
}
\`\`\`

## Onde mais você vai usar

- Velocidade de motores DC (através do driver).
- Posição de servomotores (com temporização própria — a biblioteca Servo cuida disso).
- Cor em LEDs RGB (um PWM por canal).

> \`analogWrite\` não gera tensão analógica de verdade. Para um multímetro lento parece 2,5 V; para um osciloscópio é uma onda quadrada.`,
      },
      {
        title: "Comunicação serial",
        summary: "A janela para dentro do programa.",
        estimatedMinutes: 14,
        xpReward: 25,
        content: `## Por que serial importa

O Arduino não tem tela. Sem comunicação serial, você programa às cegas: o robô não faz o que deveria e você não tem como saber por quê.

## Iniciar

\`\`\`cpp
void setup() {
  Serial.begin(9600);  // taxa em bits por segundo
}
\`\`\`

O número precisa ser o mesmo selecionado no Monitor Serial da IDE. Se aparecerem caracteres estranhos, é quase sempre isso.

## Enviar dados

\`\`\`cpp
Serial.print("Distancia: ");   // sem quebra de linha
Serial.println(distancia);      // com quebra de linha
\`\`\`

## Padrão útil de depuração

\`\`\`cpp
void loop() {
  int leitura = analogRead(A0);

  Serial.print("Bruto: ");
  Serial.print(leitura);
  Serial.print(" | Tensao: ");
  Serial.println(leitura * (5.0 / 1023.0));

  delay(300);
}
\`\`\`

O \`delay(300)\` evita inundar o monitor com milhares de linhas por segundo.

## Receber dados

\`\`\`cpp
void loop() {
  if (Serial.available() > 0) {
    char comando = Serial.read();

    if (comando == 'L') digitalWrite(13, HIGH);
    if (comando == 'D') digitalWrite(13, LOW);
  }
}
\`\`\`

Dá para controlar o robô digitando comandos no computador — a base de qualquer controle remoto por Bluetooth mais adiante.

## Plotter Serial

A IDE tem também o **Plotter Serial**: use \`Serial.println(valor)\` com um número e ele desenha o gráfico em tempo real. Excelente para calibrar sensores.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Por que não se deve ligar um motor DC diretamente em um pino digital do Arduino?",
        explanation:
          "O pino suporta cerca de 40 mA; um motor DC puxa de 100 a 500 mA. Isso queima o pino ou a placa. Motores exigem driver e alimentação externa.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          {
            text: "O motor exige mais corrente do que o pino suporta, queimando a placa",
            correct: true,
          },
          { text: "O motor precisa de 3,3 V e o pino entrega 5 V" },
          { text: "O pino digital não consegue girar o motor em dois sentidos" },
          { text: "É possível, desde que o motor seja pequeno" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt: "Qual valor em analogWrite() corresponde a aproximadamente 50% de duty cycle?",
        explanation:
          "A escala do analogWrite vai de 0 a 255, então metade é aproximadamente 127.",
        difficulty: "EASY",
        xpReward: 10,
        options: [
          { text: "127", correct: true },
          { text: "50" },
          { text: "512" },
          { text: "1023" },
        ],
      },
      {
        type: "SHORT_ANSWER",
        prompt:
          "Qual é o valor máximo retornado por analogRead() em um Arduino Uno?",
        explanation:
          "O conversor analógico-digital é de 10 bits, então a faixa vai de 0 a 1023.",
        difficulty: "EASY",
        xpReward: 10,
        acceptedAnswers: ["1023", "1023 ", "mil e vinte e tres"],
      },
    ],
    challenges: [
      {
        title: "Painel de controle serial",
        description:
          "Crie um programa que controle o brilho de um LED por comandos enviados pelo Monitor Serial e informe o estado atual de volta.",
        objective:
          "Integrar PWM, comunicação serial bidirecional e tratamento de entrada.",
        instructions: `**Comportamento esperado:**

1. Ao digitar um número de 0 a 255 no Monitor Serial, o LED assume aquele brilho.
2. O Arduino responde confirmando o valor aplicado.
3. Comandos inválidos recebem uma mensagem de erro clara.

**Dica:** \`Serial.parseInt()\` lê um número inteiro da entrada serial.

**Envie:** o código como anexo e um vídeo mostrando o Monitor Serial junto com o LED mudando de brilho.`,
        materialsNeeded: `1x Arduino Uno
1x LED
1x Resistor 220 Ω
1x Protoboard
Jumpers`,
        scope: "INDIVIDUAL",
        difficulty: "MEDIUM",
        xpReward: 70,
        dueInDays: 9,
        criteria: [
          "PWM aplicado corretamente",
          "Leitura da entrada serial",
          "Tratamento de valores inválidos",
          "Clareza das mensagens de retorno",
        ],
      },
    ],
  },

  {
    code: "05",
    title: "Sensores",
    summary: "Como o robô percebe o mundo: ultrassônico, LDR, temperatura e leitura analógica.",
    objective:
      "Ler, interpretar e tratar sinais de sensores, lidando com ruído e calibração.",
    description:
      "Sensor não devolve verdade: devolve um número que precisa ser interpretado. Este módulo trata da parte que separa um protótipo instável de um sistema confiável.",
    icon: "radar",
    color: "#F97316",
    estimatedMinutes: 130,
    xpReward: 130,
    lessons: [
      {
        title: "Sensor ultrassônico HC-SR04",
        summary: "Medir distância com eco, como um morcego.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## Como funciona

O HC-SR04 emite um pulso ultrassônico (40 kHz, inaudível) e mede quanto tempo o eco demora para voltar.

Sabendo a velocidade do som (~340 m/s), a distância se calcula sozinha.

## Os quatro pinos

| Pino | Função |
|---|---|
| VCC | 5 V |
| GND | Terra |
| TRIG | Entrada — dispara o pulso |
| ECHO | Saída — fica em HIGH durante o tempo do eco |

## Sequência de leitura

1. TRIG em LOW por 2 µs (limpa o estado).
2. TRIG em HIGH por 10 µs (dispara).
3. TRIG em LOW.
4. Medir quanto tempo ECHO permanece em HIGH.

\`\`\`cpp
const int TRIG = 9;
const int ECHO = 10;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

long medirDistancia() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long duracao = pulseIn(ECHO, HIGH);
  return duracao * 0.034 / 2;   // cm
}

void loop() {
  Serial.println(medirDistancia());
  delay(100);
}
\`\`\`

## De onde vem o 0.034 / 2

A velocidade do som é ~0,034 cm/µs. Divide-se por 2 porque o pulso percorre o caminho de ida **e** de volta.

## Limitações reais

- Alcance útil: 2 cm a 400 cm.
- Superfícies macias (tecido, espuma) absorvem o som e não retornam eco.
- Objetos em ângulo agudo desviam o eco para longe do sensor.
- Leituras muito rápidas causam interferência entre pulsos — deixe ao menos 60 ms entre medições.`,
      },
      {
        title: "Sensores analógicos e calibração",
        summary: "LDR, potenciômetro e o que fazer com números crus.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## Divisor de tensão

Sensores resistivos (LDR, termistor) mudam de resistência conforme a grandeza física. Mas o Arduino lê **tensão**, não resistência.

A ponte entre os dois é o divisor de tensão:

\`\`\`
5 V → LDR → pino A0 → resistor 10 kΩ → GND
\`\`\`

Quando a resistência do LDR muda, a tensão em A0 muda junto.

## Lendo

\`\`\`cpp
int luz = analogRead(A0);   // 0 a 1023
\`\`\`

## Calibração: por que é obrigatória

O valor "bruto" não significa nada por si só. Ele depende do sensor específico, do resistor usado e da iluminação da sala.

O procedimento é sempre o mesmo:

1. Meça o valor na condição mínima (ambiente escuro).
2. Meça na condição máxima (lanterna apontada).
3. Use esses extremos como referência.

\`\`\`cpp
const int LUZ_MIN = 120;   // medido no escuro
const int LUZ_MAX = 890;   // medido na luz forte

int bruto = analogRead(A0);
int percentual = map(bruto, LUZ_MIN, LUZ_MAX, 0, 100);
percentual = constrain(percentual, 0, 100);
\`\`\`

\`map()\` converte de uma faixa para outra. \`constrain()\` impede que ruído gere valores fora do intervalo.

## Ruído e média móvel

Leituras analógicas oscilam. Uma média simples estabiliza:

\`\`\`cpp
int lerEstavel(int pino) {
  long soma = 0;
  for (int i = 0; i < 10; i++) {
    soma += analogRead(pino);
    delay(2);
  }
  return soma / 10;
}
\`\`\`

Custa 20 ms e resolve a maioria dos problemas de leitura instável.

> Regra: **sempre imprima o valor bruto antes de confiar nele.** Metade dos bugs de sensor é o sensor lendo certo e o código interpretando errado.`,
      },
      {
        title: "Do sensor à decisão",
        summary: "Transformar leitura em comportamento, com histerese.",
        estimatedMinutes: 16,
        xpReward: 30,
        content: `## O problema do limiar único

\`\`\`cpp
if (distancia < 20) {
  parar();
} else {
  andar();
}
\`\`\`

Parece correto. Mas com o obstáculo exatamente a 20 cm, o ruído faz a leitura oscilar entre 19 e 21 — e o robô fica parando e andando dezenas de vezes por segundo.

## Histerese: dois limiares

Use um valor para entrar no estado e outro para sair dele.

\`\`\`cpp
const int PARAR_ABAIXO_DE = 20;
const int VOLTAR_ACIMA_DE = 30;

bool parado = false;

void loop() {
  int distancia = medirDistancia();

  if (!parado && distancia < PARAR_ABAIXO_DE) {
    parado = true;
    parar();
  } else if (parado && distancia > VOLTAR_ACIMA_DE) {
    parado = false;
    andar();
  }
}
\`\`\`

A faixa morta entre 20 e 30 cm elimina a oscilação.

## Máquina de estados

Quando o comportamento cresce, controle o estado explicitamente:

\`\`\`cpp
enum Estado { PROCURANDO, APROXIMANDO, PEGANDO };
Estado estado = PROCURANDO;

void loop() {
  switch (estado) {
    case PROCURANDO:
      girar();
      if (objetoDetectado()) estado = APROXIMANDO;
      break;

    case APROXIMANDO:
      andarFrente();
      if (medirDistancia() < 10) estado = PEGANDO;
      break;

    case PEGANDO:
      fecharGarra();
      break;
  }
}
\`\`\`

Este padrão é a espinha dorsal do desafio final da trilha.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "No cálculo `duracao * 0.034 / 2` do sensor ultrassônico, por que se divide por 2?",
        explanation:
          "O pulso percorre o caminho até o objeto e volta. O tempo medido corresponde ao dobro da distância.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          { text: "Porque o som percorre ida e volta até o objeto", correct: true },
          { text: "Porque o sensor tem dois transdutores" },
          { text: "Para converter de milímetros para centímetros" },
          { text: "Para compensar o atraso do microcontrolador" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Um robô fica alternando entre parar e andar quando o obstáculo está exatamente no limiar. Qual técnica resolve isso?",
        explanation:
          "Histerese: usar limiares diferentes para entrar e sair do estado, criando uma faixa morta.",
        difficulty: "HARD",
        xpReward: 20,
        options: [
          { text: "Histerese — dois limiares diferentes", correct: true },
          { text: "Aumentar o delay do loop principal" },
          { text: "Trocar o sensor por um modelo mais caro" },
          { text: "Usar analogRead em vez de digitalRead" },
        ],
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "A função map() do Arduino serve para converter um valor de uma faixa numérica para outra.",
        explanation:
          "Sim — é o que permite transformar a leitura bruta de 0–1023 em uma escala útil, como 0–100%.",
        difficulty: "EASY",
        xpReward: 10,
        correctBoolean: true,
      },
    ],
    challenges: [
      {
        title: "Primeiro Sensor — alarme de proximidade",
        description:
          "Construa um alarme que reage à aproximação de um objeto, com resposta proporcional à distância.",
        objective:
          "Ler um sensor, tratar o valor e transformá-lo em comportamento estável.",
        instructions: `**Comportamento esperado:**

- Acima de 50 cm: LED verde aceso.
- Entre 20 e 50 cm: LED amarelo, piscando mais rápido conforme se aproxima.
- Abaixo de 20 cm: LED vermelho e buzzer contínuo.

**Requisitos:**

- aplique **histerese** para evitar oscilação nas faixas;
- imprima a distância no Monitor Serial;
- use funções para organizar o código.

**Envie:** vídeo demonstrando as três faixas e o código como anexo.`,
        materialsNeeded: `1x Arduino Uno
1x Sensor ultrassônico HC-SR04
3x LEDs (verde, amarelo, vermelho)
3x Resistores 220 Ω
1x Buzzer
Protoboard e jumpers`,
        scope: "INDIVIDUAL",
        difficulty: "MEDIUM",
        xpReward: 80,
        dueInDays: 12,
        criteria: [
          "Leitura correta do sensor",
          "Faixas de distância funcionando",
          "Estabilidade (uso de histerese)",
          "Organização do código",
        ],
      },
    ],
  },

  {
    code: "06",
    title: "Atuadores",
    summary: "Como o robô age: servomotores, motores DC, drivers e buzzers.",
    objective:
      "Acionar atuadores com segurança, dimensionando alimentação e usando drivers corretamente.",
    description:
      "Sensores percebem, atuadores agem. Aqui entram motores, servos e o cuidado essencial com corrente que separa um projeto que funciona de uma placa queimada.",
    icon: "move-3d",
    color: "#E5484D",
    estimatedMinutes: 120,
    xpReward: 130,
    lessons: [
      {
        title: "Servomotores",
        summary: "Controle preciso de posição angular.",
        estimatedMinutes: 18,
        xpReward: 30,
        content: `## O que é um servo

Um servomotor é um conjunto: motor DC + caixa de redução + sensor de posição + circuito de controle. Você não pede velocidade — pede **ângulo**, e ele se encarrega de chegar lá e ficar.

O SG90, comum em kits, vai de 0° a 180°.

## Ligação

| Fio | Função |
|---|---|
| Marrom ou preto | GND |
| Vermelho | 5 V |
| Laranja ou amarelo | Sinal (pino do Arduino) |

## Biblioteca Servo

\`\`\`cpp
#include <Servo.h>

Servo meuServo;

void setup() {
  meuServo.attach(9);   // pino de sinal
}

void loop() {
  meuServo.write(0);     // 0 grau
  delay(1000);
  meuServo.write(90);    // centro
  delay(1000);
  meuServo.write(180);   // extremo
  delay(1000);
}
\`\`\`

## Movimento suave

Ir direto de 0° a 180° faz o servo dar um tranco. Para movimento controlado, avance em passos:

\`\`\`cpp
for (int angulo = 0; angulo <= 180; angulo++) {
  meuServo.write(angulo);
  delay(15);
}
\`\`\`

## Alimentação — o ponto crítico

Um SG90 sem carga puxa cerca de 100 mA; com carga, ultrapassa 500 mA no pico.

- **Um** servo pequeno sem carga: tolerável na saída de 5 V do Arduino.
- **Dois ou mais servos**, ou qualquer carga real: **fonte externa obrigatória**.

E ao usar fonte externa: **o GND da fonte precisa ser conectado ao GND do Arduino.** Sem essa referência comum, o sinal não é interpretado e o servo treme sem obedecer.

> Servo tremendo ou reiniciando o Arduino? É alimentação. Praticamente sempre.`,
      },
      {
        title: "Motores DC e ponte H",
        summary: "Velocidade, sentido e por que o driver é obrigatório.",
        estimatedMinutes: 20,
        xpReward: 30,
        content: `## Motor DC

Gira continuamente enquanto houver tensão. Invertendo a polaridade, inverte o sentido.

Ele não sabe a própria posição — para isso existem encoders ou servos.

## Por que o Arduino não aciona motor direto

| | Corrente |
|---|---|
| Pino do Arduino | até 40 mA |
| Motor DC pequeno | 100–500 mA |
| Motor com carga | acima de 1 A |

Ligar direto queima o pino. Além disso, o pino não consegue inverter a polaridade.

## Ponte H

Um circuito de quatro chaves que permite inverter a polaridade aplicada ao motor — e assim inverter o sentido de rotação. O módulo **L298N** é o mais comum nos kits.

## Ligação do L298N

- **ENA / ENB** — habilitam cada motor e aceitam PWM (velocidade).
- **IN1 / IN2** — sentido do motor A.
- **IN3 / IN4** — sentido do motor B.
- **12V, GND, 5V** — alimentação.

\`\`\`cpp
const int ENA = 9;   // pino PWM
const int IN1 = 8;
const int IN2 = 7;

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void frente(int velocidade) {
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, velocidade);   // 0 a 255
}

void tras(int velocidade) {
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, velocidade);
}

void parar() {
  analogWrite(ENA, 0);
}
\`\`\`

## Tabela de controle

| IN1 | IN2 | Resultado |
|---|---|---|
| HIGH | LOW | Gira em um sentido |
| LOW | HIGH | Gira no sentido oposto |
| LOW | LOW | Livre (roda solta) |
| HIGH | HIGH | Freio |

## GND comum

Repetindo, porque é o erro que mais aparece: **o GND da bateria, o GND do driver e o GND do Arduino precisam estar todos conectados.**`,
      },
      {
        title: "Buzzer e sinalização",
        summary: "Som como retorno para o usuário.",
        estimatedMinutes: 12,
        xpReward: 25,
        content: `## Dois tipos de buzzer

**Ativo** — tem oscilador interno. Aplicou tensão, apita em uma frequência fixa.

\`\`\`cpp
digitalWrite(PINO_BUZZER, HIGH);
delay(200);
digitalWrite(PINO_BUZZER, LOW);
\`\`\`

**Passivo** — precisa receber a frequência. Dá para tocar notas diferentes.

\`\`\`cpp
tone(PINO_BUZZER, 440);   // lá, 440 Hz
delay(500);
noTone(PINO_BUZZER);
\`\`\`

## Notas musicais

\`\`\`cpp
const int DO = 262;
const int RE = 294;
const int MI = 330;
const int FA = 349;
const int SOL = 392;

void tocarNota(int frequencia, int duracao) {
  tone(PINO_BUZZER, frequencia, duracao);
  delay(duracao * 1.3);   // pequena pausa entre notas
}
\`\`\`

## Por que isso importa em robótica

Retorno sonoro é a forma mais barata de comunicar estado quando não há tela:

- um bipe curto ao ligar → sistema iniciado;
- dois bipes → sensor calibrado;
- bipe contínuo → erro ou obstáculo.

Em uma competição, isso ajuda a equipe a diagnosticar o robô à distância, sem cabo e sem monitor serial.

> Detalhe: \`tone()\` usa o mesmo temporizador do PWM nos pinos 3 e 11. Usar os dois ao mesmo tempo causa conflito.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt: "Qual é a principal função de uma ponte H (como o L298N) em um robô?",
        explanation:
          "A ponte H permite inverter a polaridade aplicada ao motor — controlando o sentido — e fornece corrente que o Arduino não consegue entregar.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          {
            text: "Permitir inverter o sentido do motor e fornecer a corrente necessária",
            correct: true,
          },
          { text: "Converter sinal analógico em digital" },
          { text: "Medir a velocidade de rotação do motor" },
          { text: "Reduzir a tensão de 12 V para 5 V" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Você alimenta dois servos com fonte externa e eles tremem sem obedecer aos comandos. Qual é a causa mais provável?",
        explanation:
          "Sem GND comum entre a fonte externa e o Arduino, o sinal de controle não tem referência válida.",
        difficulty: "HARD",
        xpReward: 20,
        options: [
          { text: "O GND da fonte externa não está ligado ao GND do Arduino", correct: true },
          { text: "Os servos precisam de biblioteca diferente" },
          { text: "O pino de sinal precisa ser analógico" },
          { text: "A frequência do PWM está muito alta" },
        ],
      },
      {
        type: "SHORT_ANSWER",
        prompt:
          "Qual função da biblioteca Servo define o ângulo desejado do servomotor?",
        explanation: "É `write()` — por exemplo, `meuServo.write(90)` posiciona no centro.",
        difficulty: "EASY",
        xpReward: 10,
        acceptedAnswers: ["write", "write()", "servo.write", "servo.write()"],
      },
    ],
    challenges: [
      {
        title: "Primeiro Servo — barreira automática",
        description:
          "Construa uma cancela automática que abre ao detectar aproximação e fecha depois de um tempo sem detecção.",
        objective:
          "Integrar sensor e atuador em um sistema com comportamento temporal.",
        instructions: `**Comportamento esperado:**

1. Em repouso, a cancela fica fechada (servo a 0°).
2. Ao detectar objeto a menos de 15 cm, abre suavemente (servo a 90°).
3. Permanece aberta enquanto houver detecção.
4. Após 3 segundos sem detecção, fecha suavemente.
5. Buzzer emite um bipe curto a cada abertura.

**Requisito importante:** o movimento do servo deve ser **suave**, em passos — não um salto direto.

**Envie:** vídeo do funcionamento completo, foto da montagem e o código.`,
        materialsNeeded: `1x Arduino Uno
1x Servomotor SG90
1x Sensor ultrassônico HC-SR04
1x Buzzer
Protoboard, jumpers
Papelão ou palito para a haste da cancela`,
        scope: "INDIVIDUAL",
        difficulty: "MEDIUM",
        xpReward: 90,
        dueInDays: 15,
        criteria: [
          "Integração sensor + atuador",
          "Suavidade do movimento do servo",
          "Lógica de tempo de fechamento",
          "Qualidade da montagem física",
        ],
      },
    ],
  },

  {
    code: "07",
    title: "Integração",
    summary: "Juntar sensores, atuadores e lógica em um sistema que não trava.",
    objective:
      "Estruturar um sistema completo com máquina de estados e temporização não bloqueante.",
    description:
      "Cada peça funciona isolada. Fazê-las trabalharem juntas, sem que uma trave a outra, é o salto que separa exercício de projeto.",
    icon: "workflow",
    color: "#4EA8DE",
    estimatedMinutes: 140,
    xpReward: 150,
    lessons: [
      {
        title: "millis(): tempo sem bloquear",
        summary: "Por que delay() é inimigo de um robô que precisa reagir.",
        estimatedMinutes: 22,
        xpReward: 35,
        content: `## O problema do delay()

\`\`\`cpp
void loop() {
  digitalWrite(LED, HIGH);
  delay(1000);
  digitalWrite(LED, LOW);
  delay(1000);
}
\`\`\`

Durante esses 2 segundos, o Arduino **não faz mais nada**. Não lê sensor, não responde a botão, não reage a obstáculo.

Para piscar um LED, tudo bem. Para um robô, é inaceitável.

## A alternativa: millis()

\`millis()\` devolve quantos milissegundos se passaram desde que a placa ligou. Em vez de esperar, você compara.

\`\`\`cpp
const int LED = 13;
const unsigned long INTERVALO = 1000;

unsigned long ultimaTroca = 0;
bool ledLigado = false;

void loop() {
  unsigned long agora = millis();

  if (agora - ultimaTroca >= INTERVALO) {
    ultimaTroca = agora;
    ledLigado = !ledLigado;
    digitalWrite(LED, ledLigado ? HIGH : LOW);
  }

  // o loop continua livre para tudo o mais
  lerSensores();
  verificarBotao();
}
\`\`\`

## Duas coisas ao mesmo tempo

\`\`\`cpp
unsigned long ultimoLed = 0;
unsigned long ultimoSensor = 0;

void loop() {
  unsigned long agora = millis();

  if (agora - ultimoLed >= 500) {
    ultimoLed = agora;
    alternarLed();
  }

  if (agora - ultimoSensor >= 100) {
    ultimoSensor = agora;
    lerDistancia();
  }
}
\`\`\`

O LED pisca a cada 500 ms e o sensor lê a cada 100 ms — de forma independente.

## Por que unsigned long

\`millis()\` estoura em aproximadamente 49 dias. Usando \`unsigned long\` e sempre comparando por **diferença** (\`agora - ultimo\`), a aritmética continua correta mesmo no estouro.

Nunca escreva \`if (millis() > alvo)\`. Escreva \`if (millis() - ultimo >= intervalo)\`.`,
      },
      {
        title: "Máquina de estados",
        summary: "Organizar comportamento complexo sem virar espaguete.",
        estimatedMinutes: 22,
        xpReward: 35,
        content: `## Quando os ifs saem do controle

Um robô com cinco comportamentos e condições aninhadas vira código impossível de depurar. A saída é tornar o **estado** explícito.

## Definindo estados

\`\`\`cpp
enum Estado {
  PARADO,
  PROCURANDO,
  APROXIMANDO,
  COLETANDO,
  RETORNANDO
};

Estado estadoAtual = PARADO;
\`\`\`

## O switch

\`\`\`cpp
void loop() {
  switch (estadoAtual) {

    case PARADO:
      pararMotores();
      if (botaoPressionado()) {
        estadoAtual = PROCURANDO;
      }
      break;

    case PROCURANDO:
      girarNoEixo();
      if (medirDistancia() < 40) {
        estadoAtual = APROXIMANDO;
      }
      break;

    case APROXIMANDO:
      andarFrente(150);
      if (medirDistancia() < 10) {
        estadoAtual = COLETANDO;
      }
      break;

    case COLETANDO:
      fecharGarra();
      estadoAtual = RETORNANDO;
      break;

    case RETORNANDO:
      andarTras(150);
      if (chegouNaBase()) {
        estadoAtual = PARADO;
      }
      break;
  }
}
\`\`\`

## Por que isso é melhor

- Cada estado tem uma responsabilidade só.
- As transições ficam visíveis e documentadas.
- Depurar vira imprimir o estado atual.
- Adicionar um comportamento novo é adicionar um \`case\`, sem mexer no resto.

## Dica de depuração

\`\`\`cpp
void mudarEstado(Estado novo) {
  Serial.print("Estado: ");
  Serial.print(estadoAtual);
  Serial.print(" -> ");
  Serial.println(novo);
  estadoAtual = novo;
}
\`\`\`

Trocando todas as atribuições diretas por essa função, você ganha um rastro completo do comportamento do robô.`,
      },
      {
        title: "Debounce e leitura confiável de botões",
        summary: "Um toque, um evento.",
        estimatedMinutes: 15,
        xpReward: 30,
        content: `## O que é bounce

Um botão mecânico não fecha o contato de forma limpa. Nos primeiros milissegundos ele oscila entre aberto e fechado várias vezes.

O Arduino, que lê milhares de vezes por segundo, enxerga essa oscilação como vários toques. Resultado: um clique alterna o LED três vezes.

## Debounce com millis()

\`\`\`cpp
const int BOTAO = 2;
const unsigned long DEBOUNCE = 50;

int leituraAnterior = LOW;
int estadoEstavel = LOW;
unsigned long ultimaMudanca = 0;

void loop() {
  int leitura = digitalRead(BOTAO);

  if (leitura != leituraAnterior) {
    ultimaMudanca = millis();
  }

  if (millis() - ultimaMudanca > DEBOUNCE) {
    if (leitura != estadoEstavel) {
      estadoEstavel = leitura;

      if (estadoEstavel == HIGH) {
        aoPressionar();   // dispara uma única vez
      }
    }
  }

  leituraAnterior = leitura;
}
\`\`\`

## Detectar a borda, não o nível

Repare que a ação acontece na **transição** para HIGH, não enquanto está HIGH. Isso é detecção de borda — sem ela, segurar o botão dispararia a ação continuamente.

## Regra prática

Todo botão em projeto real precisa de debounce. Sem exceção. É o tipo de detalhe que faz o projeto parecer bem-feito na apresentação.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt: "Por que delay() é problemático no laço principal de um robô?",
        explanation:
          "delay() bloqueia toda a execução. Durante a espera, o robô não lê sensores nem responde a eventos.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          {
            text: "Bloqueia o programa, impedindo leitura de sensores durante a espera",
            correct: true,
          },
          { text: "Consome muita memória RAM" },
          { text: "Não funciona com valores acima de 1000 ms" },
          { text: "Desliga a comunicação serial" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Qual é a forma correta de verificar se um intervalo passou usando millis()?",
        explanation:
          "Comparar a diferença mantém a aritmética correta mesmo quando millis() estoura, após ~49 dias.",
        difficulty: "HARD",
        xpReward: 20,
        options: [
          { text: "if (millis() - ultimoTempo >= INTERVALO)", correct: true },
          { text: "if (millis() > INTERVALO)" },
          { text: "if (millis() == ultimoTempo + INTERVALO)" },
          { text: "if (delay(INTERVALO))" },
        ],
      },
      {
        type: "SHORT_ANSWER",
        prompt:
          "Qual é o nome da técnica usada para evitar que um único clique de botão seja lido como vários toques?",
        explanation:
          "Debounce — filtra a oscilação mecânica do contato nos primeiros milissegundos.",
        difficulty: "MEDIUM",
        xpReward: 15,
        acceptedAnswers: ["debounce", "debouncing", "anti-bounce", "antibounce"],
      },
    ],
    challenges: [
      {
        title: "Sistema integrado — estacionamento inteligente",
        description:
          "Em equipe, construam um sistema de estacionamento que detecta vagas, controla a cancela e sinaliza o status — tudo sem travar.",
        objective:
          "Integrar múltiplos sensores e atuadores usando máquina de estados e temporização não bloqueante.",
        instructions: `**Requisitos funcionais:**

1. Dois sensores monitoram duas vagas.
2. LEDs indicam vaga livre (verde) ou ocupada (vermelho).
3. Um sensor na entrada detecta a chegada de um veículo.
4. A cancela (servo) abre apenas se houver vaga livre.
5. Se estiver lotado, LED vermelho pisca e o buzzer emite alerta — a cancela não abre.
6. A cancela fecha automaticamente após a passagem.

**Requisitos técnicos:**

- **nenhum \`delay()\` no laço principal** — use \`millis()\`;
- implemente uma **máquina de estados** explícita;
- divida o código em funções com nomes claros.

**Divisão sugerida na equipe:** montagem física, lógica dos sensores, controle da cancela, integração e testes.

**Envie:** vídeo do sistema completo, foto da montagem, o código e uma breve descrição de como a equipe se dividiu.`,
        materialsNeeded: `1x Arduino Uno
3x Sensores (ultrassônicos ou infravermelhos)
1x Servomotor
4x LEDs (2 verdes, 2 vermelhos)
4x Resistores 220 Ω
1x Buzzer
Protoboard, jumpers e material para a maquete`,
        scope: "TEAM",
        difficulty: "HARD",
        xpReward: 150,
        dueInDays: 20,
        criteria: [
          "Funcionamento completo do sistema",
          "Uso de millis() em vez de delay()",
          "Máquina de estados bem estruturada",
          "Organização e divisão do trabalho na equipe",
          "Qualidade da montagem e apresentação",
        ],
      },
    ],
  },

  {
    code: "08",
    title: "Robótica e Desafio Final",
    summary: "Autonomia, projeto completo e apresentação.",
    objective:
      "Projetar, construir, testar e apresentar um robô autônomo que resolve um problema real.",
    description:
      "O fechamento da trilha. Aqui não há passo a passo: existe um problema, um prazo e uma equipe. É o momento de mostrar não o que você já sabia, mas o quanto evoluiu.",
    icon: "bot",
    color: "#F5B301",
    estimatedMinutes: 240,
    xpReward: 200,
    lessons: [
      {
        title: "Anatomia de um robô autônomo",
        summary: "Percepção, decisão e ação em um sistema fechado.",
        estimatedMinutes: 20,
        xpReward: 35,
        content: `## O ciclo fundamental

Todo robô autônomo, do mais simples ao mais complexo, executa o mesmo ciclo:

\`\`\`
PERCEBER → DECIDIR → AGIR → (repetir)
\`\`\`

- **Perceber** — sensores traduzem o mundo em números.
- **Decidir** — a lógica interpreta esses números conforme o objetivo.
- **Agir** — atuadores modificam o mundo (ou a posição do robô nele).

E então o ciclo recomeça, porque o mundo mudou — inclusive por causa da ação anterior.

## Malha aberta × malha fechada

**Malha aberta:** "gire o motor por 2 segundos". O robô não verifica o resultado. Se a bateria estiver fraca ou o piso for diferente, o resultado muda.

**Malha fechada:** "gire até o sensor indicar que chegou". O robô verifica e corrige.

Robótica de verdade é malha fechada.

## Subsistemas

| Subsistema | Função |
|---|---|
| Estrutura | Chassi, suportes, fixação |
| Alimentação | Baterias, reguladores, distribuição |
| Percepção | Sensores |
| Processamento | Microcontrolador |
| Atuação | Motores, servos, drivers |

Uma falha em qualquer um derruba o conjunto. Em competição, o subsistema que mais falha é **alimentação** — quase nunca o código.

## Erros que aparecem em toda primeira montagem

1. Centro de massa alto demais — o robô tomba nas curvas.
2. Fios soltos que se desconectam com a vibração.
3. Bateria subdimensionada, que cai de tensão sob carga e reinicia o Arduino.
4. Sensor posicionado onde a própria estrutura do robô bloqueia a leitura.

Teste com a bateria que será usada na apresentação. Fonte USB engana.`,
      },
      {
        title: "Metodologia de projeto",
        summary: "Como não descobrir que nada funciona na véspera.",
        estimatedMinutes: 18,
        xpReward: 35,
        content: `## Construa em camadas testáveis

O maior erro de equipe iniciante é montar tudo e só então testar. Quando algo falha, não há como saber onde.

A ordem que funciona:

1. **Estrutura** — o chassi anda quando empurrado? As rodas giram livres?
2. **Alimentação** — as tensões estão corretas com tudo conectado?
3. **Atuadores isolados** — cada motor gira nos dois sentidos?
4. **Sensores isolados** — cada leitura faz sentido no Monitor Serial?
5. **Integração** — só agora junte tudo.

Cada camada só avança depois de validada.

## Teste com o que vai ser usado

- Teste com a **bateria**, não com o cabo USB.
- Teste no **piso da apresentação**, não na mesa.
- Teste com a **iluminação do local** — sensores ópticos mudam completamente de comportamento.

## Registre o que der errado

Anote cada problema e a solução. Isso serve para três coisas: não repetir o erro, alimentar a documentação e demonstrar processo na apresentação.

Uma equipe que apresenta "tentamos X, falhou por Y, mudamos para Z" demonstra muito mais domínio do que uma que apresenta só o resultado final.

## Gestão de tempo

Regra prática: **o projeto leva o dobro do tempo estimado.** Reserve os últimos 30% do prazo para ajustes e imprevistos.

## Documente enquanto faz

Fotos de cada etapa, esquema de ligação, decisões e seus porquês. Documentar no fim custa o triplo do esforço e sai pior.`,
      },
      {
        title: "Apresentação técnica",
        summary: "Comunicar o que foi construído.",
        estimatedMinutes: 15,
        xpReward: 30,
        content: `## Por que a apresentação conta

Na LARP, saber construir e saber explicar têm o mesmo peso. Um projeto excelente mal comunicado perde para um projeto bom bem apresentado — e isso não é injustiça: comunicação faz parte do trabalho técnico.

## Estrutura sugerida (5 a 8 minutos)

**1. Problema (1 min)** — o que vocês resolveram e por que isso importa.

**2. Solução (2 min)** — como o robô funciona. Uma visão geral antes dos detalhes.

**3. Decisões técnicas (2 min)** — o que escolheram e por quê. Alternativas descartadas contam muito.

**4. Demonstração (2 min)** — o robô funcionando. Tenha um vídeo de backup: hardware falha em apresentação com frequência estatisticamente notável.

**5. Aprendizados (1 min)** — o que deu errado e o que a equipe faria diferente.

## O que valorizamos

- Honestidade sobre limitações. "Não funciona com objetos pretos porque o sensor IR não reflete neles" mostra domínio.
- Todos os integrantes falando.
- Saber responder "por que vocês fizeram assim?".

## O que não impressiona

- Ler slides.
- Esconder que algo não funciona — sempre aparece na demonstração.
- Atribuir tudo a uma pessoa da equipe.

> Um robô simples, bem executado e bem explicado vale mais do que um projeto ambicioso pela metade.`,
      },
    ],
    questions: [
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Qual é a diferença entre controle em malha aberta e malha fechada em robótica?",
        explanation:
          "Malha fechada usa sensores para verificar o resultado da ação e corrigir; malha aberta apenas executa e presume o resultado.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          {
            text: "Malha fechada verifica o resultado por sensores e corrige; malha aberta não",
            correct: true,
          },
          { text: "Malha fechada usa mais motores que a malha aberta" },
          { text: "Malha aberta é sempre mais precisa" },
          { text: "A diferença é apenas o tipo de bateria usada" },
        ],
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Qual é a ordem mais eficiente para montar e testar um robô em equipe?",
        explanation:
          "Testar em camadas isola falhas. Montar tudo e testar no fim torna impossível saber onde está o problema.",
        difficulty: "MEDIUM",
        xpReward: 15,
        options: [
          {
            text: "Estrutura → alimentação → atuadores isolados → sensores isolados → integração",
            correct: true,
          },
          { text: "Montar tudo de uma vez e testar no final" },
          { text: "Escrever todo o código antes de montar o hardware" },
          { text: "Integração primeiro, depois testar cada parte" },
        ],
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "Testar o robô alimentado por cabo USB é suficiente para garantir que ele funcionará com bateria na apresentação.",
        explanation:
          "Não. A bateria cai de tensão sob carga e pode reiniciar o Arduino — comportamento que o USB não revela.",
        difficulty: "MEDIUM",
        xpReward: 15,
        correctBoolean: false,
      },
    ],
    challenges: [
      {
        title: "Desafio Final — robô autônomo",
        description:
          "Projetem, construam e apresentem um robô autônomo capaz de detectar um objeto, deslocar-se até ele e executar uma ação definida pela equipe.",
        objective:
          "Aplicar tudo da trilha em um projeto autoral, do planejamento à apresentação.",
        instructions: `**Requisitos mínimos:**

1. Ao menos **dois sensores** de tipos diferentes.
2. Ao menos **dois atuadores**.
3. Comportamento **autônomo** — sem controle manual durante a execução.
4. **Máquina de estados** explícita no código.
5. Nenhum \`delay()\` bloqueante no laço principal.

**Escopo:** a equipe define o problema. Exemplos possíveis: robô coletor, seguidor de linha com desvio de obstáculos, braço classificador por cor, robô de inspeção.

**Entregáveis:**

- vídeo de até 3 minutos com o robô em funcionamento;
- fotos da montagem;
- código-fonte completo;
- documentação curta: problema, solução, decisões técnicas e aprendizados;
- apresentação presencial de 5 a 8 minutos, **com participação de todos os integrantes**.

**O que será avaliado além do funcionamento:** como a equipe se organizou, como lidou com os problemas e o quanto cada pessoa evoluiu ao longo do bootcamp.`,
        materialsNeeded: `Kit completo de robótica da LARP
Chassi, rodas e motores
Sensores diversos (ultrassônico, infravermelho, LDR)
Servomotores
Driver de motor (L298N)
Bateria adequada ao projeto
Material de estrutura (papelão, MDF, impressão 3D)`,
        scope: "TEAM",
        difficulty: "EXPERT",
        xpReward: 250,
        dueInDays: 28,
        criteria: [
          "Funcionamento autônomo do robô",
          "Qualidade técnica do código",
          "Integração de sensores e atuadores",
          "Documentação e registro do processo",
          "Apresentação e domínio do projeto",
          "Trabalho em equipe e divisão de responsabilidades",
        ],
      },
    ],
    materials: [
      {
        type: "TEXT",
        title: "Checklist do dia da apresentação",
        description: "Imprima e leve.",
        content: `**Antes de sair**

- Bateria carregada (e uma reserva)
- Cabo USB
- Notebook com a IDE instalada e o código aberto
- Vídeo de backup do robô funcionando
- Chave de fenda, fita isolante, jumpers extras

**Ao chegar**

- Testar no piso da apresentação
- Verificar a iluminação do local
- Recalibrar sensores ópticos no ambiente
- Rodar o ciclo completo ao menos uma vez

**Durante**

- Todos os integrantes falam
- Se algo falhar: mantenha a calma, explique o que deveria acontecer e use o vídeo
- Reserve tempo para perguntas`,
      },
    ],
  },
];

/** Conquistas iniciais da plataforma. */
export const ACHIEVEMENTS = [
  {
    key: "primeiro-acesso",
    name: "Bem-vindo à LARP",
    description: "Entrou na plataforma e começou a jornada.",
    icon: "sprout",
    rarity: "COMMON",
    xpReward: 10,
    conditionType: "LESSONS_COMPLETED",
    conditionValue: 1,
    order: 1,
  },
  {
    key: "primeiro-codigo",
    name: "Primeiro Código",
    description: "Acertou as primeiras 5 questões da trilha.",
    icon: "code",
    rarity: "COMMON",
    xpReward: 25,
    conditionType: "QUESTIONS_CORRECT",
    conditionValue: 5,
    order: 2,
  },
  {
    key: "primeiro-circuito",
    name: "Primeiro Circuito",
    description: "Concluiu o módulo de Eletrônica.",
    icon: "microchip",
    rarity: "COMMON",
    xpReward: 30,
    conditionType: "MODULES_COMPLETED",
    conditionValue: 2,
    order: 3,
  },
  {
    key: "trabalho-em-equipe",
    name: "Trabalho em Equipe",
    description: "Entrou em uma equipe do bootcamp.",
    icon: "users",
    rarity: "COMMON",
    xpReward: 20,
    conditionType: "TEAM_JOINED",
    conditionValue: 1,
    order: 4,
  },
  {
    key: "primeiro-desafio",
    name: "Primeiro Desafio",
    description: "Enviou a primeira entrega de um desafio prático.",
    icon: "flag",
    rarity: "COMMON",
    xpReward: 30,
    conditionType: "FIRST_SUBMISSION",
    conditionValue: 1,
    order: 5,
  },
  {
    key: "primeiro-sensor",
    name: "Primeiro Sensor",
    description: "Teve um desafio de sensores aprovado pela organização.",
    icon: "radar",
    rarity: "RARE",
    xpReward: 40,
    conditionType: "CHALLENGES_APPROVED",
    conditionValue: 2,
    order: 6,
  },
  {
    key: "resolvedor-de-problemas",
    name: "Resolvedor de Problemas",
    description: "Acertou 20 questões ao longo da trilha.",
    icon: "puzzle",
    rarity: "RARE",
    xpReward: 50,
    conditionType: "QUESTIONS_CORRECT",
    conditionValue: 20,
    order: 7,
  },
  {
    key: "persistencia",
    name: "Persistência",
    description: "Concluiu metade da trilha do bootcamp.",
    icon: "trending-up",
    rarity: "RARE",
    xpReward: 60,
    conditionType: "MODULES_COMPLETED",
    conditionValue: 4,
    order: 8,
  },
  {
    key: "primeiro-projeto",
    name: "Primeiro Projeto",
    description: "Teve 4 desafios práticos aprovados.",
    icon: "hammer",
    rarity: "EPIC",
    xpReward: 80,
    conditionType: "CHALLENGES_APPROVED",
    conditionValue: 4,
    order: 9,
  },
  {
    key: "roboticista",
    name: "Roboticista",
    description: "Concluiu todos os módulos da trilha da LARP.",
    icon: "bot",
    rarity: "LEGENDARY",
    xpReward: 150,
    conditionType: "MODULES_COMPLETED",
    conditionValue: 8,
    order: 10,
  },
];

/** Critérios de avaliação do processo seletivo. */
export const EVALUATION_CRITERIA = [
  { key: "conhecimento", label: "Conhecimento", description: "Domínio dos conteúdos trabalhados." },
  {
    key: "evolucao",
    label: "Evolução",
    description: "O quanto avançou em relação ao ponto de partida.",
  },
  {
    key: "proatividade",
    label: "Proatividade",
    description: "Busca soluções e se antecipa sem precisar ser cobrado.",
  },
  {
    key: "trabalho-em-equipe",
    label: "Trabalho em equipe",
    description: "Colabora, escuta e contribui com o grupo.",
  },
  {
    key: "resolucao-de-problemas",
    label: "Resolução de problemas",
    description: "Enfrenta situações novas com método e criatividade.",
  },
  {
    key: "comprometimento",
    label: "Comprometimento",
    description: "Presença, pontualidade e cumprimento de prazos.",
  },
  {
    key: "persistencia",
    label: "Persistência",
    description: "Continua tentando diante de dificuldade e erro.",
  },
  { key: "criatividade", label: "Criatividade", description: "Propõe soluções próprias." },
  {
    key: "comunicacao",
    label: "Comunicação",
    description: "Explica o que fez de forma clara.",
  },
];
