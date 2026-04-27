import { Router, type IRouter } from "express";
import { desc, sql } from "drizzle-orm";
import { db, usersTable, teamsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/leaderboard/users", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: usersTable.id,
      nickname: usersTable.nickname,
      ageGroup: usersTable.ageGroup,
      points: usersTable.points,
      completedCount: usersTable.completedCount,
      city: usersTable.city,
      avatarSlots: usersTable.avatarSlots,
      activeAvatarSlot: usersTable.activeAvatarSlot,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.points), desc(usersTable.completedCount))
    .limit(50);
  const enriched = rows.map((r, i) => ({
    rank: i + 1,
    userId: r.id,
    nickname: r.nickname,
    points: r.points,
    completedCount: r.completedCount,
    city: r.city ?? undefined,
    avatarSlots: r.avatarSlots ?? [],
    activeAvatarSlot: r.activeAvatarSlot ?? 0,
  }));
  res.json(enriched);
});

router.get("/leaderboard/teams", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: teamsTable.id,
      name: teamsTable.name,
      points: teamsTable.points,
      completedCount: teamsTable.completedCount,
    })
    .from(teamsTable)
    .orderBy(desc(teamsTable.points), desc(teamsTable.completedCount))
    .limit(50);
  res.json(rows);
});

export default router;
