# LARP — Plataforma de Formação

Aplicação web da **Liga Acadêmica de Robótica e Programação da UNDB**, usada durante
o bootcamp de acolhimento, imersão e seleção de novos membros — e preparada para
continuar sendo a plataforma oficial de formação depois dele.

---

## Sumário

- [Como rodar](#como-rodar)
- [Acessos do seed](#acessos-do-seed)
- [Arquitetura](#arquitetura)
- [Modelo de dados](#modelo-de-dados)
- [Decisões de projeto](#decisões-de-projeto)
- [Segurança](#segurança)
- [Scripts](#scripts)
- [Deploy](#deploy)
- [O que ainda não existe](#o-que-ainda-não-existe)

---

## Como rodar

Requisitos: **Node.js 20+** e **PostgreSQL** (local, o mais simples é via Docker):

```bash
docker run -d --name larp-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=larp -p 5432:5432 postgres:16-alpine
```

```bash
npm install
```

Copie o arquivo de exemplo e gere um segredo de sessão:

```bash
cp .env.example .env
```

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Cole o valor em `AUTH_SECRET` no `.env`. Depois, prepare o banco e popule os dados iniciais:

```bash
npm run setup
```

E suba a aplicação:

```bash
npm run dev
```

A aplicação fica em <http://localhost:3000>.

> O `DATABASE_URL` do `.env.example` já aponta para esse container.

---

## Acessos do seed

Senha para todas as contas: **`larp2026`**

| E-mail | Papel | Para quê |
|---|---|---|
| `admin@larp.undb.edu.br` | Administrador | Acesso total ao `/admin` |
| `mentor@larp.undb.edu.br` | Mentor | Avalia entregas, sem gerenciar conteúdo |
| `avaliador@larp.undb.edu.br` | Avaliador | Avalia candidatos e entregas |
| `daniel@undb.edu.br` | Participante | Trilha avançada (nível 5, equipe, conquistas, presenças) |
| `marina@undb.edu.br` | Participante | Progresso intermediário |
| `thiago@undb.edu.br` | Participante | Sem equipe — para testar entrada por PIN |
| `lucas@undb.edu.br` | Participante | Recém-inscrito, inscrição em rascunho |

O seed também cria **10 encontros** (alguns já realizados, com presenças) e a
**inscrição preenchida** de quase todos os participantes.

**PINs das equipes criadas pelo seed:**

| Equipe | Nome | PIN |
|---|---|---|
| 01 | Circuit Breakers | `482913` |
| 02 | Bit Bandits | `735024` |
| 03 | Servo Squad | `190467` |
| 04 | Ohm Raiders | `628351` |

O seed imprime esses PINs no terminal ao rodar. Depois disso eles **não podem ser
consultados** — apenas regerados pelo painel (ver [Segurança](#segurança)).

---

## Arquitetura

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, React 19, Server Components) |
| Linguagem | TypeScript (modo estrito) |
| Banco | Prisma 7 + PostgreSQL |
| Autenticação | JWT HS256 em cookie `httpOnly` (`jose`) + `bcryptjs` |
| Validação | Zod |
| Estilo | Tailwind CSS v4 + design system próprio |
| Gráficos | Recharts |

### Organização das pastas

```
prisma/
  schema.prisma            modelo de dados
  seed.ts                  dados iniciais
  seed-data/curriculum.ts  conteúdo da trilha (8 módulos)

src/
  app/
    (auth)/                login, cadastro, recuperação de senha
    (app)/                 área do participante
    admin/                 área administrativa
  components/
    brand/                 logo e marca
    ui/                    design system (botão, card, badge, formulários…)
    layout/                navegação (sidebar, bottom nav, menu mobile)
    content/               trilha, questões, entregas
    team/                  equipe
    admin/                 formulários e gráficos administrativos
  lib/
    auth/                  sessão, senha, PIN, JWT
    domain/                papéis, permissões e constantes de domínio
    validation/            schemas Zod
    db.ts, utils.ts        infraestrutura e helpers
  server/
    services/              regras de negócio
    actions/               server actions (validação + autorização)
  proxy.ts                 primeira barreira de rotas
```

### Fluxo de uma ação

```
Componente cliente
   ↓ formData
Server Action  ──→  autoriza (requirePermission) e valida (Zod)
   ↓
Service        ──→  regra de negócio, transação, XP, notificação, histórico
   ↓
Prisma         ──→  banco
```

Nenhuma página consulta o banco por conta própria para escrever: toda mutação passa
por uma action, e toda action delega a um serviço. Isso mantém as regras num lugar só
e permite reaproveitá-las (o seed usa os mesmos conceitos, a API futura usará os
mesmos serviços).

---

## Modelo de dados

Entidades principais e suas relações:

- **User** — papel (`role`), status no processo seletivo, XP e perfil.
- **Cohort** — turma/turno (Manhã, Tarde).
- **Team / TeamMember** — equipes criadas pela organização; `TeamMember.userId` é
  **único**, garantindo no banco que ninguém pertence a duas equipes.
- **Module → Lesson → Material** — a trilha e seus conteúdos.
- **Question / QuestionOption / QuestionAttempt** — questões e **todas** as tentativas.
- **Challenge / ChallengeCriterion** — desafios práticos e sua rubrica.
- **ChallengeSubmission / SubmissionAttachment / SubmissionScore** — entregas e correção.
- **Evaluation / EvaluationScore / EvaluationCriterion** — avaliação do processo seletivo.
- **Achievement / UserAchievement** — conquistas e desbloqueios.
- **XPTransaction** — livro-razão de XP (`User.xp` é a soma denormalizada).
- **LevelTier** — faixas de nível, editáveis sem alterar código.
- **Notification / Announcement / TeamPost / ActivityLog** — comunicação e histórico.
- **AppSetting** — configurações globais em chave/valor.
- **RateLimit** — contador de tentativas por escopo (login, PIN), para conter força bruta.
- **StoredFile** — arquivos enviados (foto de perfil, material, anexo de entrega).
- **Meeting / Attendance** — encontros presenciais e presença (por QR ou manual).
- **Application** — inscrição no processo seletivo, base do perfil e da filtragem.

---

## Encontros presenciais e presença por QR

A aba **Encontros** mostra a agenda do bootcamp e a frequência de cada participante.
A presença é registrada lendo um QR projetado na sala.

**Como funciona no dia:**

1. A organização abre `/admin/encontros/<id>` e clica em **Abrir check-in**.
2. O botão **Projetar** deixa o QR em tela cheia.
3. Os participantes apontam a câmera; o link abre já confirmando a presença.
4. A lista de presença da mesma página atualiza sozinha enquanto o check-in está aberto.
5. Quem chegou depois da tolerância (padrão: 15 min) entra como **atrasado**.

**Por que o QR muda a cada 30 segundos.** Um código fixo seria burlado na primeira
aula: bastaria fotografar e mandar no grupo para quem está em casa marcar presença.
O token é derivado do segredo do encontro e da janela de tempo atual — mesma ideia de
um app autenticador — então um print perde a validade em menos de um minuto. A
verificação aceita a janela anterior, o que cobre o tempo entre apontar a câmera e a
página abrir. A implementação está em `src/lib/auth/checkin-token.ts`.

**Lançamento manual.** Na lista de presença dá para marcar presente, atrasado ou falta
justificada — para quem esqueceu o celular ou avisou antes. Fica registrado quem
lançou.

## Inscrição no processo seletivo

Todo o processo acontece na plataforma. Depois de criar a conta, o candidato preenche
o formulário em **Minha inscrição**, dividido em cinco blocos: dados acadêmicos,
disponibilidade, conhecimento atual (autoavaliação de 1 a 5 em programação, eletrônica
e robótica), interesse e experiência prévia.

Ao enviar, os campos correspondentes do perfil são sincronizados — é essa a origem dos
dados que antes eram digitados à mão. A dashboard cobra quem ainda não enviou.

No painel, a inscrição aparece inteira na ficha do participante e alimenta a
filtragem em **Participantes**: situação da inscrição, nível de conhecimento
declarado, frequência mínima, com/sem equipe, turma, status e ordenação por
progresso, XP, frequência, conhecimento ou avaliação.

## Upload de arquivos

Funciona em três lugares: **foto de perfil**, **materiais de estudo** e **anexos de
entrega**. Não exige serviço externo nem configuração.

| Onde | Limite | Formatos |
|---|---|---|
| Foto de perfil | 2 MB | JPG, PNG, WEBP, GIF |
| Material de estudo | 10 MB | Imagem, PDF, documento, planilha, vídeo curto |
| Anexo de entrega | 10 MB | Idem (vários por entrega) |

**Onde os arquivos ficam.** No próprio banco (`StoredFile.data`). É o que permite o
upload funcionar tanto localmente quanto em hospedagem serverless, onde o disco é
efêmero. Para migrar a um object storage (S3, Vercel Blob), o único arquivo a mudar é
`src/server/services/file.service.ts` — grave a chave remota em `externalUrl` em vez do
binário em `data`; a rota de download já sabe redirecionar nesse caso.

**Quando migrar.** Vídeo pesado não deve ir para o banco. Se o bootcamp gerar muito
vídeo, oriente as equipes a mandarem link (YouTube/Drive) ou faça a troca por storage
externo acima.

**Como são protegidos:**

- o tipo é confirmado pela **assinatura binária** do conteúdo, não pelo `Content-Type`
  que o navegador declarou — renomear um `.exe` para `.png` não passa;
- o download exige sessão e passa por autorização: anexo de entrega só é liberado ao
  autor, aos integrantes da equipe (em desafio de equipe) e a quem corrige;
- resposta com `X-Content-Type-Options: nosniff`, e tudo que não é imagem ou PDF é
  entregue como download — nada enviado por usuário é interpretado como página no
  nosso domínio;
- trocar a foto ou remover um anexo apaga o arquivo anterior, sem deixar órfãos.

## Decisões de projeto

**Progresso de um módulo.** Conta três frentes com peso igual por item: conteúdos
concluídos, questões respondidas corretamente e desafios com entrega registrada.
Desafios entram pela **entrega**, não pela aprovação, para o avanço do participante
não ficar parado esperando a avaliação de um administrador.

**Um único número de progresso.** O percentual do bootcamp é calculado sobre o total
de itens da trilha (e não como média dos módulos), exatamente igual ao agregado do
painel administrativo. Participante e organização veem sempre o mesmo número.

**XP é gamificação, avaliação é seleção.** As duas coisas são deliberadamente
separadas: alguém pode ter XP alto e avaliação fraca, e vice-versa. O ranking traz
essa ressalva na própria tela, e pode ser desligado nas configurações.

**Todas as tentativas ficam registradas.** Inclusive as erradas. O processo valoriza
evolução, então errar e acertar depois é informação — não ruído.

**Papéis por mapa de permissões.** Adicionar coordenador, mentor ou avaliador é
editar `src/lib/domain/roles.ts` — sem migration e sem tocar nas telas, que já
filtram a navegação pelas permissões.

**Sem `enum` no Prisma.** SQLite não os suporta. Os campos são `String` com constantes
tipadas em `src/lib/domain/`, o que mantém o schema portável para PostgreSQL sem
reescrita.

**Ícones atravessam a fronteira como strings.** Componentes React não podem ser
serializados de Server para Client Components; a navegação passa a *chave* do ícone e
o cliente resolve pelo registro em `src/components/ui/icon.tsx`.

**Markdown próprio e reduzido.** O conteúdo cadastrado pelo painel é renderizado em
elementos React, nunca via HTML bruto — conteúdo de administrador não consegue
injetar script.

---

## Segurança

- Senhas com **bcrypt** (10 rounds). Nunca trafegam nem são armazenadas em texto.
- Sessão em **JWT HS256** dentro de cookie `httpOnly`, `sameSite=lax`, `secure` em
  produção, com validade de 7 dias.
- **Limite de tentativas** contra força bruta, persistido no banco (`RateLimit`) para
  continuar valendo com a aplicação em várias instâncias ou após reiniciar:

  | Escopo | Limite | Bloqueio |
  |---|---|---|
  | Login por conta | 8 falhas / 15 min | 15 min |
  | Login por origem (IP) | 30 falhas / 15 min | 15 min |
  | PIN de equipe por participante | 5 falhas / 10 min | 10 min |

  Durante o bloqueio nem a senha correta passa. Contas inexistentes e senhas erradas
  são contabilizadas do mesmo jeito, para o comportamento da resposta não denunciar
  quais contas existem. As políticas ficam em
  `src/server/services/rate-limit.service.ts`.
- **Invalidação de sessão na troca de senha.** O usuário tem um `sessionVersion` que o
  token carrega; qualquer troca ou redefinição incrementa o contador e derruba os
  tokens antigos. Quem troca a senha pela interface continua conectado naquela aba
  (o cookie é reemitido) — os outros dispositivos caem. Numa redefinição pelo
  "esqueci minha senha", **todas** as sessões caem, inclusive a de um invasor.
- **Autorização em duas camadas.** O `proxy.ts` filtra o tráfego óbvio, mas a barreira
  real é `requireAdmin()` / `requirePermission()`: cada página e cada action de
  `/admin` relê o usuário no banco e revalida o papel. Trocar a URL não dá acesso —
  e alterações de papel ou desativação de conta passam a valer no ato, sem esperar
  o token expirar.
- **PIN de equipe** guardado com bcrypt e um índice cego `HMAC-SHA256(PIN, AUTH_SECRET)`.
  O índice permite localizar a equipe em O(1) e impede PINs duplicados; o segredo não
  vive no banco, então um dump não revela nenhum PIN. Consequência prática: o PIN é
  exibido **uma única vez**, na criação ou na regeneração.
- Toda entrada validada com **Zod** antes de chegar ao banco.
- Login com mensagem genérica — não revela se um e-mail existe.
- Redirecionamento pós-login aceita apenas destinos internos (sem *open redirect*).

### Antes de subir para produção

Itens que continuam pendentes e dependem de decisão de vocês:

- [ ] **Gerar um `AUTH_SECRET` novo.** O do repositório serve só para desenvolvimento.
- [ ] **Trocar a senha do administrador e remover as contas de demonstração** — a senha
      do seed é pública neste README e igual para todos.
- [ ] **Cabeçalhos de segurança** (CSP, HSTS, `X-Frame-Options`) via `headers()` no
      `next.config.ts`.
- [ ] **Verificação de e-mail no cadastro**, se vocês quiserem restringir a inscrição a
      endereços institucionais. Hoje a organização controla isso pelo status do
      candidato, o que pode ser suficiente.
- [ ] Avaliar o campo **foto de perfil por URL externa**: carregar imagem de terceiro
      expõe o IP dos participantes ao servidor da imagem. Resolvido com upload próprio
      ou com um proxy de imagem.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção (gera o Prisma Client antes) |
| `npm start` | Servidor de produção |
| `npm run setup` | Migrations + client + seed (primeira execução) |
| `npm run db:migrate` | Cria e aplica uma migration |
| `npm run db:seed` | Popula o banco com os dados iniciais |
| `npm run db:reset` | Zera o banco e roda o seed |
| `npm run db:studio` | Interface visual do banco |
| `npm run typecheck` | Checagem de tipos |
| `npm run lint` | ESLint |

---

## Deploy

O projeto está pronto para a **Vercel** com PostgreSQL.

**1. Importar o repositório** em <https://vercel.com/new>. O framework (Next.js) é
detectado sozinho; não precisa mudar comando de build — a Vercel usa o script
`vercel-build`, que gera o Prisma Client, aplica as migrations e compila.

**2. Criar o banco**: no projeto da Vercel, *Storage → Create Database → Neon (Postgres)*
e conecte ao projeto. Isso cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED`
(a segunda é usada pelas migrations). Qualquer outro Postgres serve — basta definir
`DATABASE_URL`.

**3. Variáveis de ambiente** (*Settings → Environment Variables*):

```
AUTH_SECRET=<segredo novo, 48 bytes>
NEXT_PUBLIC_APP_URL=https://seu-dominio.vercel.app
```

**4. Deploy.** Depois do primeiro deploy, para popular dados de demonstração, rode
localmente apontando para o banco de produção:

```bash
DATABASE_URL="<url do neon>" AUTH_SECRET="<mesmo segredo da Vercel>" npm run db:seed
```

> O seed **apaga todo o conteúdo** existente antes de inserir. E o `AUTH_SECRET` precisa
> ser o mesmo da Vercel, senão os PINs das equipes não batem.

> **Limite de upload:** funções da Vercel aceitam no máximo ~4,5 MB por requisição,
> então envios maiores que isso falham mesmo com o limite de 10 MB do app.

---

## O que ainda não existe

Escolhas conscientes de escopo, listadas para não haver surpresa:

- **Envio de e-mail.** A recuperação de senha gera e valida o token corretamente, mas
  não há serviço de e-mail configurado: em desenvolvimento o link aparece na própria
  tela. Para produção, basta enviar `resetUrl` em
  `src/server/actions/auth.actions.ts` (função `forgotPasswordAction`).
- **Edição de faixas de nível pela interface.** Os níveis vivem em `LevelTier` e são
  ajustáveis pelo seed ou pelo Prisma Studio; a tela de configurações os exibe, mas
  ainda não os edita.
- **Notificações em tempo real.** São persistidas e exibidas a cada carregamento —
  sem WebSocket ou push.
