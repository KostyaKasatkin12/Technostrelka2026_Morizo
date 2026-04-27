import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import {
  db,
  playSessionsTable,
  sessionAnswersTable,
  questsTable,
  checkpointsTable,
  teamMembersTable,
  usersTable,
  teamsTable,
  achievementsTable,
} from "@workspace/db";
import {
  StartSessionBody,
  GetSessionParams,
  SubmitAnswerBody,
  SubmitAnswerParams,
  AbandonSessionParams,
} from "@workspace/api-zod";
import { questDto, checkpointDto } from "../lib/quest-formatters.ts";

const router: IRouter = Router();

function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/[\s.,!?-]+/g, "");
}

async function awardAchievement(
  userId: number,
  code: string,
  name: string,
  description: string,
  icon: string,
): Promise<void> {
  try {
    await db
      .insert(achievementsTable)
      .values({ userId, code, name, description, icon })
      .onConflictDoNothing();
  } catch {
    // ignore duplicates
  }
}

async function sessionSummary(s: typeof playSessionsTable.$inferSelect) {
  const [quest] = await db
    .select()
    .from(questsTable)
    .where(eq(questsTable.id, s.questId))
    .limit(1);
  let teamName: string | undefined;
  if (s.teamId) {
    const [t] = await db
      .select({ name: teamsTable.name })
      .from(teamsTable)
      .where(eq(teamsTable.id, s.teamId))
      .limit(1);
    teamName = t?.name;
  }
  return {
    id: s.id,
    questId: s.questId,
    questTitle: quest?.title,
    questCity: quest?.city,
    questDifficulty: quest?.difficulty,
    teamId: s.teamId ?? undefined,
    teamName,
    mode: s.mode,
    status: s.status,
    currentIndex: s.currentIndex,
    score: s.score,
    startedAt: s.startedAt,
    finishedAt: s.finishedAt ?? undefined,
  };
}

router.post("/sessions/start", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const parsed = StartSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { questId, mode, teamId } = parsed.data;

  const [quest] = await db
    .select()
    .from(questsTable)
    .where(eq(questsTable.id, questId))
    .limit(1);
  if (!quest || quest.status !== "published") {
    res.status(400).json({ error: "Квест недоступен для прохождения" });
    return;
  }
  const cps = await db
    .select()
    .from(checkpointsTable)
    .where(eq(checkpointsTable.questId, questId));
  if (cps.length === 0) {
    res.status(400).json({ error: "У квеста нет точек маршрута" });
    return;
  }

  if (mode === "team") {
    if (!teamId) {
      res.status(400).json({ error: "Выберите команду" });
      return;
    }
    const member = await db
      .select({ id: teamMembersTable.id })
      .from(teamMembersTable)
      .where(
        and(
          eq(teamMembersTable.teamId, teamId),
          eq(teamMembersTable.userId, req.user.id),
        ),
      )
      .limit(1);
    if (member.length === 0) {
      res.status(403).json({ error: "Вы не в этой команде" });
      return;
    }
  }

  const inProgress = await db
    .select()
    .from(playSessionsTable)
    .where(
      and(
        eq(playSessionsTable.userId, req.user.id),
        eq(playSessionsTable.questId, questId),
        eq(playSessionsTable.status, "in_progress"),
      ),
    )
    .limit(1);
  if (inProgress.length > 0) {
    res.json(await sessionSummary(inProgress[0]));
    return;
  }

  const [s] = await db
    .insert(playSessionsTable)
    .values({
      questId,
      userId: req.user.id,
      teamId: mode === "team" ? teamId : null,
      mode,
      status: "in_progress",
      currentIndex: 0,
      score: 0,
    })
    .returning();
  res.json(await sessionSummary(s));
});

router.get("/sessions/mine", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const rows = await db
    .select()
    .from(playSessionsTable)
    .where(eq(playSessionsTable.userId, req.user.id))
    .orderBy(desc(playSessionsTable.startedAt));
  const out = await Promise.all(rows.map((s) => sessionSummary(s)));
  res.json(out);
});

router.get("/sessions/:id", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const params = GetSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [s] = await db
    .select()
    .from(playSessionsTable)
    .where(eq(playSessionsTable.id, params.data.id))
    .limit(1);
  if (!s) {
    res.status(404).json({ error: "Сессия не найдена" });
    return;
  }
  if (s.userId !== req.user.id && req.user.role !== "moderator") {
    res.status(403).json({ error: "Нет прав на эту сессию" });
    return;
  }
  const [quest] = await db
    .select()
    .from(questsTable)
    .where(eq(questsTable.id, s.questId))
    .limit(1);
  const cps = await db
    .select()
    .from(checkpointsTable)
    .where(eq(checkpointsTable.questId, s.questId))
    .orderBy(checkpointsTable.orderIndex);
  const answers = await db
    .select()
    .from(sessionAnswersTable)
    .where(eq(sessionAnswersTable.sessionId, s.id));

  const summary = await sessionSummary(s);
  res.json({
    session: summary,
    quest: quest ? questDto(quest) : null,
    checkpoints: cps.map((c, i) => {
      const isReached = i < s.currentIndex || s.status === "completed";
      return checkpointDto(c, !isReached);
    }),
    answers: answers.map((a) => ({
      checkpointId: a.checkpointId,
      answer: a.answer ?? undefined,
      correct: a.correct,
      attemptedAt: a.attemptedAt,
    })),
  });
});

router.post("/sessions/:id/answer", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const params = SubmitAnswerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SubmitAnswerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [s] = await db
    .select()
    .from(playSessionsTable)
    .where(eq(playSessionsTable.id, params.data.id))
    .limit(1);
  if (!s) {
    res.status(404).json({ error: "Сессия не найдена" });
    return;
  }
  if (s.userId !== req.user.id) {
    res.status(403).json({ error: "Нет прав" });
    return;
  }
  if (s.status !== "in_progress") {
    res.status(400).json({ error: "Сессия уже завершена" });
    return;
  }
  const cps = await db
    .select()
    .from(checkpointsTable)
    .where(eq(checkpointsTable.questId, s.questId))
    .orderBy(checkpointsTable.orderIndex);
  const cur = cps[s.currentIndex];
  if (!cur) {
    res.status(400).json({ error: "Нет текущей точки маршрута" });
    return;
  }

  let correct = false;
  let answerStr = "";
  if (cur.taskType === "code_word") {
    answerStr = body.data.codeAnswer ?? "";
    correct =
      !!cur.codeAnswer &&
      normalize(answerStr) === normalize(cur.codeAnswer);
  } else {
    answerStr = body.data.choiceIndex?.toString() ?? "";
    correct =
      cur.choiceAnswerIndex !== null &&
      body.data.choiceIndex === cur.choiceAnswerIndex;
  }

  await db.insert(sessionAnswersTable).values({
    sessionId: s.id,
    checkpointId: cur.id,
    answer: answerStr,
    correct,
  });

  let nextIndex = s.currentIndex;
  let nextScore = s.score;
  let completed = false;
  let message: string | undefined;

  if (correct) {
    nextIndex = s.currentIndex + 1;
    nextScore = s.score + 100 + cur.orderIndex * 10;
    if (nextIndex >= cps.length) {
      completed = true;
      const finishedAt = new Date();
      const totalScore = nextScore + 200; // completion bonus
      await db
        .update(playSessionsTable)
        .set({
          currentIndex: nextIndex,
          score: totalScore,
          status: "completed",
          finishedAt,
        })
        .where(eq(playSessionsTable.id, s.id));

      // award user
      await db
        .update(usersTable)
        .set({
          points: (req.user.points ?? 0) + totalScore,
          completedCount: (req.user.completedCount ?? 0) + 1,
        })
        .where(eq(usersTable.id, req.user.id));
      // award team
      if (s.teamId) {
        const [t] = await db
          .select()
          .from(teamsTable)
          .where(eq(teamsTable.id, s.teamId))
          .limit(1);
        if (t) {
          await db
            .update(teamsTable)
            .set({
              points: t.points + totalScore,
              completedCount: t.completedCount + 1,
            })
            .where(eq(teamsTable.id, t.id));
        }
      }
      // bump quest completion
      const [q] = await db
        .select()
        .from(questsTable)
        .where(eq(questsTable.id, s.questId))
        .limit(1);
      if (q) {
        await db
          .update(questsTable)
          .set({ completionCount: q.completionCount + 1 })
          .where(eq(questsTable.id, q.id));
      }
      // achievements
      await awardAchievement(
        req.user.id,
        "first_quest",
        "Первый квест",
        "Прошёл первый городской квест на MORIZO",
        "trophy",
      );
      const [doneCount] = await db
        .select({ n: usersTable.completedCount })
        .from(usersTable)
        .where(eq(usersTable.id, req.user.id))
        .limit(1);
      if (doneCount && doneCount.n >= 5) {
        await awardAchievement(
          req.user.id,
          "explorer_5",
          "Городской исследователь",
          "Прошёл 5 квестов",
          "compass",
        );
      }
      if (doneCount && doneCount.n >= 10) {
        await awardAchievement(
          req.user.id,
          "explorer_10",
          "Знаток города",
          "Прошёл 10 квестов",
          "map",
        );
      }
      if (s.mode === "team") {
        await awardAchievement(
          req.user.id,
          "team_player",
          "Командный игрок",
          "Прошёл квест в команде",
          "users",
        );
      }
      message = "Квест пройден! Новые точки на карте уже ждут.";
      nextScore = totalScore;
    } else {
      await db
        .update(playSessionsTable)
        .set({ currentIndex: nextIndex, score: nextScore })
        .where(eq(playSessionsTable.id, s.id));
      message = "Верно! Двигаемся к следующей точке.";
    }
  } else {
    message = "Ответ неверный. Подсказка может помочь — попробуй ещё раз.";
  }

  res.json({
    correct,
    completed,
    currentIndex: nextIndex,
    score: nextScore,
    message,
  });
});

router.post("/sessions/:id/abandon", async (req, res): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Не авторизован" });
    return;
  }
  const params = AbandonSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [s] = await db
    .select()
    .from(playSessionsTable)
    .where(eq(playSessionsTable.id, params.data.id))
    .limit(1);
  if (!s) {
    res.status(404).json({ error: "Сессия не найдена" });
    return;
  }
  if (s.userId !== req.user.id) {
    res.status(403).json({ error: "Нет прав" });
    return;
  }
  if (s.status === "in_progress") {
    await db
      .update(playSessionsTable)
      .set({ status: "abandoned", finishedAt: new Date() })
      .where(eq(playSessionsTable.id, s.id));
  }
  const [updated] = await db
    .select()
    .from(playSessionsTable)
    .where(eq(playSessionsTable.id, s.id))
    .limit(1);
  res.json(await sessionSummary(updated));
});

export default router;
