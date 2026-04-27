const BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+$/, "");

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { credentials: "include" });
  if (!res.ok) throw new Error((await res.json()).error ?? `HTTP ${res.status}`);
  return res.json();
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export const AGE_GROUP_LABEL: Record<string, string> = {
  age_14_15: "14–15 лет",
  age_16_17: "16–17 лет",
};

export const QUEST_STATUS_LABEL: Record<string, string> = {
  draft: "Черновик",
  moderation: "На модерации",
  published: "Опубликован",
  archived: "В архиве",
  rejected: "Отклонён",
};

export const TASK_TYPE_LABEL: Record<string, string> = {
  code_word: "Кодовое слово",
  choice: "Выбор ответа",
};
