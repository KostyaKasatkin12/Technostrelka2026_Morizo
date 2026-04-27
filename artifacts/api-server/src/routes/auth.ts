import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import {
  createSession,
  destroySession,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
} from "../lib/auth.ts";
import { userDto } from "../lib/quest-formatters.ts";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Проверьте данные регистрации", details: parsed.error.message });
    return;
  }
  const { email, password, nickname, ageGroup } = parsed.data;
  const normEmail = email.toLowerCase().trim();

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, normEmail))
    .limit(1);
  if (existing.length > 0) {
    res
      .status(409)
      .json({ error: "Этот email уже зарегистрирован" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(usersTable)
    .values({ email: normEmail, passwordHash, nickname, ageGroup })
    .returning();

  const sid = await createSession(user.id);
  setSessionCookie(res, sid);
  req.log.info({ userId: user.id }, "User registered");
  res.json({ user: userDto(user) });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Введите email и пароль" });
    return;
  }
  const normEmail = parsed.data.email.toLowerCase().trim();
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, normEmail))
    .limit(1);
  if (!user) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }
  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }
  const sid = await createSession(user.id);
  setSessionCookie(res, sid);
  req.log.info({ userId: user.id }, "User logged in");
  res.json({ user: userDto(user) });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  if (req.sessionId) {
    await destroySession(req.sessionId);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  res.json({ user: req.user ? userDto(req.user) : null });
});

export default router;
