import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Trophy, Loader2, Users, User as UserIcon, MapPin } from "lucide-react";
import {
  useLeaderboardUsers,
  useLeaderboardTeams,
} from "@workspace/api-client-react";
import { UserAvatar } from "@/components/avatar";

export default function Leaderboard() {
  const [tab, setTab] = useState<"users" | "teams">("users");
  const [period, setPeriod] = useState<"all" | "month" | "week">("all");

  const usersQ = useLeaderboardUsers({ period });
  const teamsQ = useLeaderboardTeams();

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4 page-fade">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 mb-6"
      >
        <Trophy className="h-10 w-10 text-primary" />
        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
          Рейтинг
        </h1>
      </motion.div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex border-2 border-border bg-card flex-1 min-w-[260px]">
          <button
            onClick={() => setTab("users")}
            className={`flex-1 p-3 font-black uppercase text-sm flex items-center justify-center gap-2 transition-colors ${
              tab === "users"
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted/40"
            }`}
          >
            <UserIcon className="h-4 w-4" /> Игроки
          </button>
          <button
            onClick={() => setTab("teams")}
            className={`flex-1 p-3 font-black uppercase text-sm flex items-center justify-center gap-2 transition-colors ${
              tab === "teams"
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted/40"
            }`}
          >
            <Users className="h-4 w-4" /> Команды
          </button>
        </div>
        {tab === "users" && (
          <div className="flex border-2 border-border bg-card">
            {(["all", "month", "week"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-3 text-xs font-bold uppercase font-mono ${
                  period === p
                    ? "bg-secondary text-secondary-foreground"
                    : "hover:bg-muted/40"
                }`}
              >
                {p === "all" ? "Всё" : p === "month" ? "Месяц" : "Неделя"}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "users" ? (
        usersQ.isLoading ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mt-12" />
        ) : (
          <ol className="space-y-2">
            {(usersQ.data ?? []).map((u, i) => (
              <motion.li
                key={u.userId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <Link
                  href={`/u/${u.userId}`}
                  className="border-2 border-border bg-card p-3 flex items-center gap-4 hover-lift hover:border-primary transition-colors"
                >
                  <RankBadge rank={u.rank} />
                  <UserAvatar
                    slots={u.avatarSlots}
                    active={u.activeAvatarSlot ?? 0}
                    nickname={u.nickname}
                    size={44}
                    className="border-2 border-border"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-black truncate uppercase">
                      @{u.nickname}
                    </div>
                    <div className="font-mono text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                      <span>{u.completedCount} квестов</span>
                      {u.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {u.city}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="font-black font-mono text-primary text-lg">
                    {u.points}
                  </div>
                </Link>
              </motion.li>
            ))}
            {(usersQ.data ?? []).length === 0 && (
              <p className="text-center text-muted-foreground p-8 font-mono">
                Пока нет данных
              </p>
            )}
          </ol>
        )
      ) : teamsQ.isLoading ? (
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mt-12" />
      ) : (
        <ol className="space-y-2">
          {(teamsQ.data ?? []).map((t, i) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <Link
                href={`/teams/${t.id}`}
                className="border-2 border-border bg-card p-3 flex items-center gap-4 hover-lift hover:border-primary transition-colors"
              >
                <RankBadge rank={i + 1} />
                <div className="flex-1 min-w-0">
                  <div className="font-black truncate uppercase">{t.name}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {t.completedCount} квестов · {t.memberCount ?? 0} участников
                  </div>
                </div>
                <div className="font-black font-mono text-primary text-lg">
                  {t.points}
                </div>
              </Link>
            </motion.li>
          ))}
          {(teamsQ.data ?? []).length === 0 && (
            <p className="text-center text-muted-foreground p-8 font-mono">
              Пока нет данных
            </p>
          )}
        </ol>
      )}
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const colors: Record<number, string> = {
    1: "bg-primary text-primary-foreground border-primary",
    2: "bg-secondary text-secondary-foreground border-secondary",
    3: "bg-accent text-accent-foreground border-accent",
  };
  const cls = colors[rank] ?? "bg-card border-border text-muted-foreground";
  return (
    <div
      className={`shrink-0 w-12 h-12 border-2 font-black font-mono flex items-center justify-center text-lg ${cls}`}
    >
      {rank}
    </div>
  );
}
