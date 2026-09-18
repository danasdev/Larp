import "dotenv/config";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import { createHmac, randomBytes, randomInt } from "node:crypto";

import { PrismaClient } from "../src/generated/prisma/client";

import { ACHIEVEMENTS, CURRICULUM, EVALUATION_CRITERIA } from "./seed-data/curriculum";

/**
 * Seed da plataforma da LARP.
 *
 * Cria a organização, a trilha completa, equipes com PIN e um conjunto de
 * participantes com progresso variado — suficiente para testar todas as
 * telas sem depender de dados fictícios em produção.
 *
 * Execute com: npm run db:seed
 */

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter });

const SEED_PASSWORD = "larp2026";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function pinLookupHash(pin: string): string {
  return createHmac("sha256", process.env.AUTH_SECRET!).update(pin).digest("hex");
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Mesma geração de `src/lib/auth/checkin-token.ts`, repetida aqui porque
 * aquele módulo é `server-only` e não pode ser importado por um script Node.
 */
function generateCheckInSecret(): string {
  return randomBytes(32).toString("base64url");
}

function pick<T>(items: T[]): T {
  return items[randomInt(items.length)];
}

async function main() {
  if (!process.env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET é obrigatório. Copie .env.example para .env antes de rodar o seed.");
  }

  console.log("→ Limpando dados anteriores…");

  // Ordem importa: filhos antes dos pais onde não há cascade garantido.
  await db.$transaction([
    db.activityLog.deleteMany(),
    db.notification.deleteMany(),
    db.xPTransaction.deleteMany(),
    db.userAchievement.deleteMany(),
    db.evaluationScore.deleteMany(),
    db.evaluation.deleteMany(),
    db.participantNote.deleteMany(),
    db.submissionScore.deleteMany(),
    db.submissionAttachment.deleteMany(),
    db.challengeSubmission.deleteMany(),
    db.challengeCriterion.deleteMany(),
    db.challenge.deleteMany(),
    db.questionAttempt.deleteMany(),
    db.questionOption.deleteMany(),
    db.question.deleteMany(),
    db.lessonProgress.deleteMany(),
    db.moduleProgress.deleteMany(),
    db.material.deleteMany(),
    db.lesson.deleteMany(),
    db.module.deleteMany(),
    db.teamPost.deleteMany(),
    db.announcement.deleteMany(),
    db.teamMember.deleteMany(),
    db.team.deleteMany(),
    db.passwordResetToken.deleteMany(),
    db.user.deleteMany(),
    db.cohort.deleteMany(),
    db.achievement.deleteMany(),
    db.evaluationCriterion.deleteMany(),
    db.levelTier.deleteMany(),
    db.appSetting.deleteMany(),
    db.rateLimit.deleteMany(),
    db.storedFile.deleteMany(),
    db.attendance.deleteMany(),
    db.meeting.deleteMany(),
    db.application.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  // ----------------------------------------------------------- configuração

  console.log("→ Níveis, critérios e configurações…");

  await db.levelTier.createMany({
    data: [
      { level: 1, name: "Iniciante", minXp: 0, icon: "sprout", color: "#9C9CA6" },
      { level: 2, name: "Explorador", minXp: 150, icon: "compass", color: "#4EA8DE" },
      { level: 3, name: "Maker", minXp: 400, icon: "wrench", color: "#34C98A" },
      { level: 4, name: "Desenvolvedor", minXp: 800, icon: "code", color: "#A78BFA" },
      { level: 5, name: "Integrador", minXp: 1300, icon: "workflow", color: "#F97316" },
      { level: 6, name: "Roboticista", minXp: 2000, icon: "bot", color: "#F5B301" },
    ],
  });

  await db.evaluationCriterion.createMany({
    data: EVALUATION_CRITERIA.map((criterion, index) => ({ ...criterion, order: index })),
  });

  await db.achievement.createMany({ data: ACHIEVEMENTS });

  await db.appSetting.createMany({
    data: [
      { key: "bootcampName", value: "Bootcamp LARP 2026" },
      { key: "rankingEnabled", value: "true" },
      { key: "rankingVisibleToParticipants", value: "true" },
      { key: "rankingShowPositions", value: "true" },
      { key: "registrationOpen", value: "true" },
    ],
  });

  // ----------------------------------------------------------------- turmas

  console.log("→ Turmas…");

  const cohortA = await db.cohort.create({
    data: {
      code: "A",
      name: "Turma A — Manhã",
      shift: "MANHA",
      startTime: "09:00",
      endTime: "12:00",
      description: "Encontros presenciais no laboratório de robótica.",
      active: true,
    },
  });

  const cohortB = await db.cohort.create({
    data: {
      code: "B",
      name: "Turma B — Tarde",
      shift: "TARDE",
      startTime: "14:00",
      endTime: "17:00",
      description: "Encontros presenciais no laboratório de robótica.",
      active: true,
    },
  });

  // ------------------------------------------------------------ organização

  console.log("→ Organização…");

  const admin = await db.user.create({
    data: {
      email: "admin@larp.undb.edu.br",
      username: "admin",
      passwordHash,
      fullName: "Coordenação LARP",
      role: "ADMIN",
      status: "APROVADO",
      course: "Engenharia de Computação",
      active: true,
    },
  });

  const mentor = await db.user.create({
    data: {
      email: "mentor@larp.undb.edu.br",
      username: "mentor",
      passwordHash,
      fullName: "Rafael Nogueira",
      role: "MENTOR",
      status: "APROVADO",
      course: "Engenharia Elétrica",
      active: true,
    },
  });

  const evaluator = await db.user.create({
    data: {
      email: "avaliador@larp.undb.edu.br",
      username: "avaliador",
      passwordHash,
      fullName: "Beatriz Sales",
      role: "EVALUATOR",
      status: "APROVADO",
      course: "Ciência da Computação",
      active: true,
    },
  });

  // ---------------------------------------------------------------- trilha

  console.log("→ Trilha, conteúdos, questões e desafios…");

  const moduleIds: string[] = [];

  for (const [index, moduleSeed] of CURRICULUM.entries()) {
    const created = await db.module.create({
      data: {
        code: moduleSeed.code,
        slug: slugify(moduleSeed.title),
        title: moduleSeed.title,
        summary: moduleSeed.summary,
        objective: moduleSeed.objective,
        description: moduleSeed.description,
        icon: moduleSeed.icon,
        color: moduleSeed.color,
        order: index + 1,
        xpReward: moduleSeed.xpReward,
        estimatedMinutes: moduleSeed.estimatedMinutes,
        published: true,
        unlockRule: index === 0 ? "OPEN" : "SEQUENTIAL",
      },
    });

    moduleIds.push(created.id);

    for (const [materialIndex, material] of (moduleSeed.materials ?? []).entries()) {
      await db.material.create({
        data: { ...material, moduleId: created.id, order: materialIndex },
      });
    }

    for (const [lessonIndex, lessonSeed] of moduleSeed.lessons.entries()) {
      const lesson = await db.lesson.create({
        data: {
          moduleId: created.id,
          slug: slugify(lessonSeed.title),
          title: lessonSeed.title,
          summary: lessonSeed.summary,
          content: lessonSeed.content,
          order: lessonIndex,
          xpReward: lessonSeed.xpReward,
          estimatedMinutes: lessonSeed.estimatedMinutes,
          published: true,
        },
      });

      for (const [materialIndex, material] of (lessonSeed.materials ?? []).entries()) {
        await db.material.create({
          data: { ...material, lessonId: lesson.id, order: materialIndex },
        });
      }
    }

    for (const [questionIndex, questionSeed] of moduleSeed.questions.entries()) {
      const question = await db.question.create({
        data: {
          moduleId: created.id,
          type: questionSeed.type,
          prompt: questionSeed.prompt,
          explanation: questionSeed.explanation,
          difficulty: questionSeed.difficulty,
          xpReward: questionSeed.xpReward,
          order: questionIndex,
          published: true,
          correctBoolean: questionSeed.correctBoolean ?? null,
          acceptedAnswers: questionSeed.acceptedAnswers
            ? JSON.stringify(questionSeed.acceptedAnswers)
            : null,
        },
      });

      if (questionSeed.options) {
        await db.questionOption.createMany({
          data: questionSeed.options.map((option, optionIndex) => ({
            questionId: question.id,
            text: option.text,
            isCorrect: option.correct ?? false,
            order: optionIndex,
          })),
        });
      }
    }

    for (const challengeSeed of moduleSeed.challenges) {
      const challenge = await db.challenge.create({
        data: {
          moduleId: created.id,
          slug: slugify(challengeSeed.title),
          title: challengeSeed.title,
          description: challengeSeed.description,
          objective: challengeSeed.objective,
          instructions: challengeSeed.instructions,
          materialsNeeded: challengeSeed.materialsNeeded,
          scope: challengeSeed.scope,
          difficulty: challengeSeed.difficulty,
          xpReward: challengeSeed.xpReward,
          dueAt: daysFromNow(challengeSeed.dueInDays),
          published: true,
          allowResubmission: true,
        },
      });

      await db.challengeCriterion.createMany({
        data: challengeSeed.criteria.map((label, criterionIndex) => ({
          challengeId: challenge.id,
          label,
          maxScore: 5,
          order: criterionIndex,
        })),
      });
    }
  }

  // ---------------------------------------------------------------- equipes

  console.log("→ Equipes…");

  const teamSeeds = [
    { code: "01", name: "Circuit Breakers", color: "#F5B301", emblem: "⚡", pin: "482913", cohortId: cohortA.id },
    { code: "02", name: "Bit Bandits", color: "#4EA8DE", emblem: "🛰", pin: "735024", cohortId: cohortA.id },
    { code: "03", name: "Servo Squad", color: "#34C98A", emblem: "⚙", pin: "190467", cohortId: cohortB.id },
    { code: "04", name: "Ohm Raiders", color: "#E5484D", emblem: "🔧", pin: "628351", cohortId: cohortB.id },
  ];

  const teams = [];
  for (const teamSeed of teamSeeds) {
    const team = await db.team.create({
      data: {
        code: teamSeed.code,
        name: teamSeed.name,
        description: `Equipe ${teamSeed.code} do bootcamp de imersão.`,
        color: teamSeed.color,
        emblem: teamSeed.emblem,
        maxMembers: 6,
        cohortId: teamSeed.cohortId,
        pinHash: await bcrypt.hash(teamSeed.pin, 10),
        pinLookup: pinLookupHash(teamSeed.pin),
        status: "OPEN",
      },
    });
    teams.push({ ...team, plainPin: teamSeed.pin });
  }

  // ---------------------------------------------------------- participantes

  console.log("→ Participantes…");

  const participantSeeds = [
    { fullName: "Daniel Moreira", username: "daniel", course: "Engenharia de Computação", period: "3º período", status: "EM_IMERSAO", team: 0, cohort: cohortA.id, depth: 6 },
    { fullName: "Larissa Cunha", username: "larissa", course: "Ciência da Computação", period: "2º período", status: "EM_IMERSAO", team: 0, cohort: cohortA.id, depth: 5 },
    { fullName: "Pedro Alencar", username: "pedro", course: "Engenharia Elétrica", period: "4º período", status: "EM_IMERSAO", team: 0, cohort: cohortA.id, depth: 4 },
    { fullName: "Camila Furtado", username: "camila", course: "Engenharia de Computação", period: "1º período", status: "EM_IMERSAO", team: 1, cohort: cohortA.id, depth: 5 },
    { fullName: "Vinícius Rocha", username: "vinicius", course: "Sistemas de Informação", period: "3º período", status: "EM_IMERSAO", team: 1, cohort: cohortA.id, depth: 3 },
    { fullName: "Ana Beatriz Lima", username: "anabeatriz", course: "Engenharia de Produção", period: "2º período", status: "EM_IMERSAO", team: 1, cohort: cohortA.id, depth: 4 },
    { fullName: "Gustavo Teixeira", username: "gustavo", course: "Ciência da Computação", period: "5º período", status: "EM_IMERSAO", team: 2, cohort: cohortB.id, depth: 6 },
    { fullName: "Marina Braga", username: "marina", course: "Engenharia de Computação", period: "2º período", status: "EM_IMERSAO", team: 2, cohort: cohortB.id, depth: 3 },
    { fullName: "Rafael Duarte", username: "rafaeld", course: "Engenharia Mecânica", period: "4º período", status: "EM_IMERSAO", team: 3, cohort: cohortB.id, depth: 2 },
    { fullName: "Juliana Prado", username: "juliana", course: "Ciência da Computação", period: "1º período", status: "EM_IMERSAO", team: 3, cohort: cohortB.id, depth: 4 },
    { fullName: "Thiago Menezes", username: "thiago", course: "Engenharia Elétrica", period: "3º período", status: "APROVADO_PENEIRA", team: null, cohort: cohortB.id, depth: 1 },
    { fullName: "Sofia Bandeira", username: "sofia", course: "Sistemas de Informação", period: "1º período", status: "APROVADO_PENEIRA", team: null, cohort: cohortA.id, depth: 1 },
    { fullName: "Lucas Andrade", username: "lucas", course: "Engenharia de Computação", period: "2º período", status: "INSCRITO", team: null, cohort: null, depth: 0 },
    { fullName: "Helena Vasconcelos", username: "helena", course: "Ciência da Computação", period: "4º período", status: "INSCRITO", team: null, cohort: null, depth: 0 },
  ];

  const INTERESTS = [
    "Programação",
    "Eletrônica",
    "Robótica",
    "Inteligência Artificial",
    "Automação",
    "Competições",
    "Impressão 3D",
    "Design",
  ];

  const allModules = await db.module.findMany({
    orderBy: { order: "asc" },
    include: {
      lessons: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" }, include: { options: true } },
      challenges: true,
    },
  });

  const participants = [];

  for (const seed of participantSeeds) {
    const user = await db.user.create({
      data: {
        email: `${seed.username}@undb.edu.br`,
        username: seed.username,
        passwordHash,
        fullName: seed.fullName,
        role: "PARTICIPANT",
        status: seed.status,
        course: seed.course,
        period: seed.period,
        availability: pick(["Manhã", "Tarde", "Integral"]),
        priorExperience: pick([
          "Nunca mexi com eletrônica, mas tenho muita vontade de aprender.",
          "Já usei Arduino em uma feira de ciências no ensino médio.",
          "Sei um pouco de Python, nada de hardware.",
          "Participei de uma equipe de robótica na escola.",
        ]),
        interests: JSON.stringify([pick(INTERESTS), pick(INTERESTS)]),
        cohortId: seed.cohort,
        active: true,
        lastLoginAt: seed.depth > 0 ? daysFromNow(-randomInt(1, 4)) : null,
      },
    });

    participants.push({ user, seed });

    await db.activityLog.create({
      data: {
        userId: user.id,
        type: "ACCOUNT_CREATED",
        message: "Conta criada na plataforma da LARP",
      },
    });

    if (seed.team !== null) {
      await db.teamMember.create({
        data: { teamId: teams[seed.team].id, userId: user.id, role: "MEMBER" },
      });

      await db.activityLog.create({
        data: {
          userId: user.id,
          type: "TEAM_JOINED",
          message: `Entrou na equipe ${teams[seed.team].name}`,
        },
      });
    }
  }

  // Líder de cada equipe: o primeiro integrante cadastrado.
  for (const team of teams) {
    const first = await db.teamMember.findFirst({
      where: { teamId: team.id },
      orderBy: { joinedAt: "asc" },
    });
    if (first) {
      await db.teamMember.update({ where: { id: first.id }, data: { role: "LEADER" } });
    }
  }

  // ------------------------------------------------------------- inscrições

  console.log("→ Inscrições…");

  const MOTIVATIONS = [
    "Sempre gostei de desmontar as coisas para entender como funcionam, mas nunca tive a chance de construir algo do zero. Quero aprender a fazer um robô de verdade e trabalhar em equipe num projeto que preste.",
    "Entrei no curso querendo trabalhar com automação e percebi que só a sala de aula não ia me dar prática. A LARP parece o lugar onde eu consigo colocar a mão na massa e errar aprendendo.",
    "Vi a apresentação da liga na semana de calouros e não saiu da minha cabeça. Programo um pouco por conta, mas nunca juntei isso com hardware — é exatamente o que quero aprender aqui.",
    "Quero participar de competição de robótica e sei que não chego lá sozinha. Procuro um grupo que me cobre, me ensine e me faça evoluir de verdade.",
  ];

  const EXPERIENCES = [
    "Fiz um projeto de feira de ciências com Arduino no ensino médio — um sensor de umidade para vaso de planta. Funcionou meio na sorte.",
    "Nunca mexi com eletrônica. Já programei em Python em um curso online, mas parei na metade.",
    "Participei de uma equipe de robótica na escola por um ano, montando a parte mecânica.",
    "Sei o básico de lógica de programação pela faculdade. De hardware, nada ainda.",
  ];

  for (const { user, seed } of participants) {
    // Quem acabou de se inscrever ainda não enviou o formulário.
    const isDraft = seed.depth === 0;

    const base = Math.min(5, Math.max(1, Math.round(seed.depth / 1.6) + 1));

    await db.application.create({
      data: {
        userId: user.id,
        course: seed.course,
        period: seed.period,
        preferredShift: seed.cohort === cohortA.id ? "Manhã" : "Tarde",
        availableDays: JSON.stringify(
          ["Segunda", "Quarta", "Sexta"].slice(0, 2 + randomInt(2)),
        ),
        weeklyHours: 4 + randomInt(9),
        programmingLevel: Math.max(1, Math.min(5, base + randomInt(-1, 2))),
        electronicsLevel: Math.max(1, Math.min(5, base + randomInt(-1, 2))),
        roboticsLevel: Math.max(1, Math.min(5, base + randomInt(-1, 1))),
        knownLanguages: JSON.stringify(
          base <= 2 ? ["Nenhuma ainda"] : ["Python", "Arduino (C++)"].slice(0, 1 + randomInt(2)),
        ),
        knownTools: JSON.stringify(
          base <= 2 ? [] : ["Arduino", "Protoboard"].slice(0, 1 + randomInt(2)),
        ),
        motivation: pick(MOTIVATIONS),
        interests: JSON.stringify([pick(INTERESTS), pick(INTERESTS)]),
        expectations: "Sair daqui conseguindo montar e programar um robô simples sozinho.",
        previousExperience: pick(EXPERIENCES),
        hasCompeted: seed.depth >= 4 && randomInt(2) === 0,
        status: isDraft ? "DRAFT" : "SUBMITTED",
        submittedAt: isDraft ? null : daysFromNow(-randomInt(20, 30)),
      },
    });

    if (!isDraft) {
      await db.activityLog.create({
        data: {
          userId: user.id,
          type: "APPLICATION_SUBMITTED",
          message: "Enviou a inscrição do processo seletivo",
        },
      });
    }
  }

  // -------------------------------------------------- encontros presenciais

  console.log("→ Encontros presenciais…");

  /** Encontro num dia/hora específico, relativo a hoje. */
  const meetingAt = (daysOffset: number, hour: number) => {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    date.setHours(hour, 0, 0, 0);
    return date;
  };

  const meetingSeeds = [
    { title: "Abertura do Bootcamp", days: -14, hour: 9, cohortId: cohortA.id, moduleIndex: 0 },
    { title: "Abertura do Bootcamp", days: -14, hour: 14, cohortId: cohortB.id, moduleIndex: 0 },
    { title: "Oficina de Eletrônica", days: -9, hour: 9, cohortId: cohortA.id, moduleIndex: 1 },
    { title: "Oficina de Eletrônica", days: -9, hour: 14, cohortId: cohortB.id, moduleIndex: 1 },
    { title: "Laboratório de Programação", days: -4, hour: 9, cohortId: cohortA.id, moduleIndex: 2 },
    { title: "Laboratório de Programação", days: -4, hour: 14, cohortId: cohortB.id, moduleIndex: 2 },
    { title: "Oficina de Sensores", days: 2, hour: 9, cohortId: cohortA.id, moduleIndex: 4 },
    { title: "Oficina de Sensores", days: 2, hour: 14, cohortId: cohortB.id, moduleIndex: 4 },
    { title: "Mentoria dos projetos finais", days: 9, hour: 14, cohortId: null, moduleIndex: 7 },
    { title: "Apresentação dos Projetos", days: 16, hour: 14, cohortId: null, moduleIndex: 7 },
  ];

  const meetings = [];

  for (const seed of meetingSeeds) {
    const startsAt = meetingAt(seed.days, seed.hour);

    const meeting = await db.meeting.create({
      data: {
        title: seed.title,
        description:
          seed.days < 0
            ? "Encontro já realizado — presença registrada pelo QR na sala."
            : "Traga o notebook e o kit distribuído no primeiro dia.",
        location: "Laboratório de Robótica — Bloco B",
        startsAt,
        endsAt: new Date(startsAt.getTime() + 3 * 60 * 60 * 1000),
        status: seed.days < 0 ? "CLOSED" : "SCHEDULED",
        lateAfterMinutes: 15,
        xpReward: 20,
        checkInSecret: generateCheckInSecret(),
        cohortId: seed.cohortId,
        moduleId: allModules[seed.moduleIndex]?.id ?? null,
      },
    });

    meetings.push({ ...meeting, isPast: seed.days < 0 });
  }

  // Presenças dos encontros que já aconteceram.
  for (const meeting of meetings.filter((entry) => entry.isPast)) {
    const expected = participants.filter(
      ({ user, seed }) =>
        seed.depth > 0 && (!meeting.cohortId || user.cohortId === meeting.cohortId),
    );

    for (const { user } of expected) {
      // Nem todo mundo comparece: ~15% de falta, e alguns chegam atrasados.
      const roll = randomInt(100);
      if (roll < 15) continue;

      await db.attendance.create({
        data: {
          meetingId: meeting.id,
          userId: user.id,
          status: roll < 30 ? "LATE" : "PRESENT",
          method: "QR",
          checkedInAt: new Date(meeting.startsAt.getTime() + randomInt(5, 40) * 60_000),
        },
      });

      await db.xPTransaction.create({
        data: {
          userId: user.id,
          amount: meeting.xpReward,
          reason: "MEETING",
          description: `Presença: ${meeting.title}`,
        },
      });

      await db.user.update({
        where: { id: user.id },
        data: { xp: { increment: meeting.xpReward } },
      });
    }
  }

  // ------------------------------------------------------ progresso simulado

  console.log("→ Progresso, XP e conquistas…");

  for (const { user, seed } of participants) {
    let totalXp = 0;

    const grantXp = async (amount: number, reason: string, description: string) => {
      if (amount <= 0) return;
      totalXp += amount;
      await db.xPTransaction.create({
        data: { userId: user.id, amount, reason, description },
      });
    };

    // Avança pelos módulos até a profundidade definida para este participante.
    for (let index = 0; index < Math.min(seed.depth, allModules.length); index += 1) {
      const mod = allModules[index];
      // O último módulo alcançado fica parcialmente concluído.
      const isPartial = index === seed.depth - 1;

      const lessons = isPartial
        ? mod.lessons.slice(0, Math.max(1, Math.ceil(mod.lessons.length / 2)))
        : mod.lessons;

      for (const lesson of lessons) {
        await db.lessonProgress.create({
          data: {
            userId: user.id,
            lessonId: lesson.id,
            status: "COMPLETED",
            completedAt: daysFromNow(-randomInt(1, 20)),
            lastAccessAt: daysFromNow(-randomInt(1, 5)),
          },
        });

        await grantXp(lesson.xpReward, "LESSON", `Conteúdo concluído: ${lesson.title}`);

        await db.activityLog.create({
          data: {
            userId: user.id,
            type: "LESSON_COMPLETED",
            message: `Concluiu o conteúdo "${lesson.title}"`,
          },
        });
      }

      const questions = isPartial
        ? mod.questions.slice(0, 1)
        : mod.questions;

      for (const question of questions) {
        // Alguns erram antes de acertar — o histórico registra as duas coisas.
        const missedFirst = randomInt(4) === 0;

        if (missedFirst) {
          await db.questionAttempt.create({
            data: {
              questionId: question.id,
              userId: user.id,
              isCorrect: false,
              xpAwarded: 0,
              attemptNumber: 1,
              selectedOptionId:
                question.options.find((option) => !option.isCorrect)?.id ?? null,
              createdAt: daysFromNow(-randomInt(1, 18)),
            },
          });
        }

        await db.questionAttempt.create({
          data: {
            questionId: question.id,
            userId: user.id,
            isCorrect: true,
            xpAwarded: question.xpReward,
            attemptNumber: missedFirst ? 2 : 1,
            selectedOptionId: question.options.find((option) => option.isCorrect)?.id ?? null,
            answerBoolean: question.type === "TRUE_FALSE" ? question.correctBoolean : null,
            createdAt: daysFromNow(-randomInt(1, 15)),
          },
        });

        await grantXp(question.xpReward, "QUESTION", "Questão respondida corretamente");
      }

      if (!isPartial) {
        await db.moduleProgress.create({
          data: {
            userId: user.id,
            moduleId: mod.id,
            status: "COMPLETED",
            startedAt: daysFromNow(-randomInt(15, 25)),
            completedAt: daysFromNow(-randomInt(1, 14)),
          },
        });

        await grantXp(mod.xpReward, "MODULE", `Módulo concluído: ${mod.title}`);

        await db.activityLog.create({
          data: {
            userId: user.id,
            type: "MODULE_COMPLETED",
            message: `Concluiu o módulo ${mod.code} — ${mod.title}`,
          },
        });
      } else {
        await db.moduleProgress.create({
          data: {
            userId: user.id,
            moduleId: mod.id,
            status: "IN_PROGRESS",
            startedAt: daysFromNow(-randomInt(1, 8)),
          },
        });
      }
    }

    await db.user.update({ where: { id: user.id }, data: { xp: totalXp } });
  }

  // ---------------------------------------------------------------- entregas

  console.log("→ Entregas de desafios…");

  const individualChallenges = allModules
    .flatMap((mod) => mod.challenges)
    .filter((challenge) => challenge.scope === "INDIVIDUAL");

  const teamChallenges = allModules
    .flatMap((mod) => mod.challenges)
    .filter((challenge) => challenge.scope === "TEAM");

  for (const { user, seed } of participants) {
    if (seed.depth < 2) continue;

    // Uma entrega por módulo já percorrido, até o limite de desafios existentes.
    const count = Math.min(seed.depth - 1, individualChallenges.length);

    for (let index = 0; index < count; index += 1) {
      const challenge = individualChallenges[index];
      const isLast = index === count - 1;

      // A última entrega fica pendente de avaliação; as anteriores, aprovadas.
      const status = isLast ? "SUBMITTED" : "APPROVED";

      const submission = await db.challengeSubmission.create({
        data: {
          challengeId: challenge.id,
          userId: user.id,
          description: `Montei o circuito seguindo as instruções do módulo. O maior desafio foi ${pick(
            [
              "entender a ligação do resistor de pull-down",
              "acertar a lógica do laço principal",
              "calibrar o sensor no ambiente da sala",
              "descobrir que o GND precisava ser comum",
            ],
          )}. Depois de alguns testes, funcionou como esperado.`,
          status,
          submittedAt: daysFromNow(-randomInt(2, 12)),
          reviewedAt: isLast ? null : daysFromNow(-randomInt(1, 6)),
          reviewerId: isLast ? null : mentor.id,
          score: isLast ? null : 3 + randomInt(3) * 0.5,
          feedback: isLast
            ? null
            : "Circuito funcional e explicação clara. Na próxima, capriche na organização dos jumpers.",
          xpAwarded: isLast ? 0 : challenge.xpReward,
        },
      });

      await db.submissionAttachment.create({
        data: {
          submissionId: submission.id,
          type: "LINK",
          title: "Vídeo do funcionamento",
          url: "https://exemplo.larp.undb.edu.br/entregas/video",
        },
      });

      await db.activityLog.create({
        data: {
          userId: user.id,
          type: "CHALLENGE_SUBMITTED",
          message: `Enviou a entrega do desafio "${challenge.title}"`,
        },
      });

      if (!isLast) {
        await db.xPTransaction.create({
          data: {
            userId: user.id,
            amount: challenge.xpReward,
            reason: "CHALLENGE",
            description: `Desafio aprovado: ${challenge.title}`,
            createdById: mentor.id,
          },
        });

        await db.user.update({
          where: { id: user.id },
          data: { xp: { increment: challenge.xpReward } },
        });
      }
    }
  }

  // Uma entrega de equipe, em avaliação.
  if (teamChallenges.length > 0) {
    const leaderMembership = await db.teamMember.findFirst({
      where: { teamId: teams[0].id, role: "LEADER" },
    });

    if (leaderMembership) {
      const submission = await db.challengeSubmission.create({
        data: {
          challengeId: teamChallenges[0].id,
          userId: leaderMembership.userId,
          teamId: teams[0].id,
          description:
            "Dividimos o trabalho em três frentes: montagem da maquete, lógica dos sensores e controle da cancela. A máquina de estados ficou com cinco estados e o laço principal está totalmente sem delay.",
          status: "SUBMITTED",
          submittedAt: daysFromNow(-2),
        },
      });

      await db.submissionAttachment.createMany({
        data: [
          {
            submissionId: submission.id,
            type: "LINK",
            title: "Vídeo da maquete funcionando",
            url: "https://exemplo.larp.undb.edu.br/entregas/estacionamento",
          },
          {
            submissionId: submission.id,
            type: "CODE",
            title: "Código principal",
            content: `enum Estado { LIVRE, CHEGANDO, ABRINDO, PASSANDO, FECHANDO };\nEstado estado = LIVRE;\n\nvoid loop() {\n  unsigned long agora = millis();\n  atualizarSensores(agora);\n  executarEstado(agora);\n}`,
            language: "cpp",
          },
        ],
      });
    }
  }

  // -------------------------------------------------------------- conquistas

  console.log("→ Desbloqueando conquistas…");

  const achievements = await db.achievement.findMany();

  for (const { user, seed } of participants) {
    if (seed.depth === 0) continue;

    const unlockKeys = ["primeiro-acesso"];
    if (seed.depth >= 1) unlockKeys.push("primeiro-codigo");
    if (seed.depth >= 2) unlockKeys.push("primeiro-circuito", "primeiro-desafio");
    if (seed.team !== null) unlockKeys.push("trabalho-em-equipe");
    if (seed.depth >= 3) unlockKeys.push("primeiro-sensor");
    if (seed.depth >= 4) unlockKeys.push("persistencia", "resolvedor-de-problemas");
    if (seed.depth >= 5) unlockKeys.push("primeiro-projeto");

    for (const key of new Set(unlockKeys)) {
      const achievement = achievements.find((item) => item.key === key);
      if (!achievement) continue;

      await db.userAchievement.create({
        data: {
          userId: user.id,
          achievementId: achievement.id,
          unlockedAt: daysFromNow(-randomInt(1, 20)),
        },
      });

      if (achievement.xpReward > 0) {
        await db.xPTransaction.create({
          data: {
            userId: user.id,
            amount: achievement.xpReward,
            reason: "ACHIEVEMENT",
            description: `Conquista: ${achievement.name}`,
          },
        });

        await db.user.update({
          where: { id: user.id },
          data: { xp: { increment: achievement.xpReward } },
        });
      }
    }
  }

  // -------------------------------------------------------------- avaliações

  console.log("→ Avaliações…");

  const criteria = await db.evaluationCriterion.findMany({ orderBy: { order: "asc" } });

  const evaluationNotes = [
    "Evoluiu bastante durante a semana. Inicialmente demonstrava dificuldade com lógica, mas passou a resolver os problemas de forma mais independente.",
    "Chegou sabendo pouco de eletrônica e hoje monta os circuitos sozinho. A persistência chama atenção.",
    "Domina bem a parte de programação e ajuda os colegas da equipe sem ser solicitado.",
    "Participação constante e boa comunicação. Pode ganhar mais confiança na parte prática.",
  ];

  for (const { user, seed } of participants.slice(0, 8)) {
    if (seed.depth < 2) continue;

    const base = 2 + Math.min(3, Math.floor(seed.depth / 2));
    const scores = criteria.map((criterion) => ({
      criterionId: criterion.id,
      score: Math.max(1, Math.min(5, base + randomInt(-1, 2))),
    }));

    const average = scores.reduce((total, entry) => total + entry.score, 0) / scores.length;

    const evaluation = await db.evaluation.create({
      data: {
        userId: user.id,
        evaluatorId: evaluator.id,
        context: "BOOTCAMP",
        note: pick(evaluationNotes),
        average,
      },
    });

    await db.evaluationScore.createMany({
      data: scores.map((entry) => ({ evaluationId: evaluation.id, ...entry })),
    });

    await db.activityLog.create({
      data: {
        userId: user.id,
        type: "EVALUATION_RECEIVED",
        message: `Recebeu uma avaliação (média ${average.toFixed(1)})`,
      },
    });
  }

  // ------------------------------------------------------ avisos e mural

  console.log("→ Avisos, mural e notificações…");

  await db.announcement.createMany({
    data: [
      {
        title: "Bem-vindos ao Bootcamp da LARP",
        body: "A imersão começa nesta semana. Confira sua turma no perfil e fique atento aos horários.\n\nTraga notebook nos encontros presenciais. Os kits serão distribuídos no primeiro dia.",
        priority: "IMPORTANT",
        audience: "ALL",
        pinned: true,
        active: true,
        authorId: admin.id,
        publishedAt: daysFromNow(-14),
      },
      {
        title: "Entrega do desafio de eletrônica",
        body: "O desafio 'Primeiro Circuito — LED com botão' encerra no fim desta semana. Registre a entrega pela plataforma, com foto da montagem.",
        priority: "NORMAL",
        audience: "ALL",
        active: true,
        authorId: mentor.id,
        publishedAt: daysFromNow(-5),
      },
      {
        title: "Turma da tarde: mudança de sala",
        body: "Os encontros da Turma B passam a acontecer no Laboratório 2, mesmo horário.",
        priority: "URGENT",
        audience: "COHORT",
        cohortId: cohortB.id,
        active: true,
        authorId: admin.id,
        publishedAt: daysFromNow(-2),
      },
    ],
  });

  const firstTeamMembers = await db.teamMember.findMany({
    where: { teamId: teams[0].id },
    orderBy: { joinedAt: "asc" },
  });

  if (firstTeamMembers.length > 0) {
    await db.teamPost.createMany({
      data: [
        {
          teamId: teams[0].id,
          authorId: firstTeamMembers[0].userId,
          body: "Pessoal, combinei de a gente se encontrar quinta às 14h no laboratório para montar a maquete do estacionamento. Quem consegue?",
          pinned: true,
          createdAt: daysFromNow(-4),
        },
        {
          teamId: teams[0].id,
          authorId: firstTeamMembers[Math.min(1, firstTeamMembers.length - 1)].userId,
          body: "Consigo sim. Levo o ultrassônico extra que sobrou do desafio passado.",
          createdAt: daysFromNow(-4),
        },
      ],
    });
  }

  const activeParticipants = participants.filter(({ seed }) => seed.depth > 0);

  await db.notification.createMany({
    data: activeParticipants.flatMap(({ user }) => [
      {
        userId: user.id,
        title: "Novo desafio disponível",
        body: "Sistema integrado — estacionamento inteligente",
        kind: "CHALLENGE",
        link: "/desafios",
        createdAt: daysFromNow(-3),
      },
      {
        userId: user.id,
        title: "Novo aviso da LARP",
        body: "Entrega do desafio de eletrônica",
        kind: "INFO",
        link: "/avisos",
        createdAt: daysFromNow(-5),
        readAt: daysFromNow(-4),
      },
    ]),
  });

  // ------------------------------------------------------------------ resumo

  const counts = {
    usuarios: await db.user.count(),
    modulos: await db.module.count(),
    conteudos: await db.lesson.count(),
    questoes: await db.question.count(),
    desafios: await db.challenge.count(),
    equipes: await db.team.count(),
    conquistas: await db.achievement.count(),
    encontros: await db.meeting.count(),
    presencas: await db.attendance.count(),
    inscricoes: await db.application.count(),
  };

  console.log("\n✓ Seed concluído.\n");
  console.log("  Dados criados:");
  for (const [label, value] of Object.entries(counts)) {
    console.log(`    ${label.padEnd(12)} ${value}`);
  }

  console.log("\n  Acessos (senha para todos: " + SEED_PASSWORD + ")");
  console.log("    admin@larp.undb.edu.br       Administrador");
  console.log("    mentor@larp.undb.edu.br      Mentor (avalia entregas)");
  console.log("    avaliador@larp.undb.edu.br   Avaliador");
  console.log("    daniel@undb.edu.br           Participante avançado");
  console.log("    lucas@undb.edu.br            Participante recém-inscrito");

  console.log("\n  PINs das equipes (entregue aos participantes):");
  for (const team of teams) {
    console.log(`    ${team.code} ${team.name.padEnd(18)} ${team.plainPin}`);
  }
  console.log("");
}

main()
  .catch((error) => {
    console.error("\n✗ Falha no seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
