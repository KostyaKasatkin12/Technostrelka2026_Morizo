import { useGetMe, useListMySessions } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { Loader2, Play, MapPin, Trophy, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATUS_LABELS: Record<string, string> = {
  in_progress: "В процессе",
  completed: "Завершён",
  abandoned: "Брошен",
};

export default function Sessions() {
  const [, setLocation] = useLocation();
  const { data: me, isLoading: meLoading } = useGetMe();
  const { data, isLoading } = useListMySessions({
    query: { enabled: !!me?.user },
  });

  useEffect(() => {
    if (!meLoading && !me?.user) setLocation("/login");
  }, [me, meLoading, setLocation]);

  if (isLoading || !data) {
    return (
      <div className="container max-w-screen-xl mx-auto py-12 px-4 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container max-w-screen-xl mx-auto py-8 px-4">
      <h1 className="text-4xl font-black uppercase mb-6">Мои прохождения</h1>

      {data.length === 0 ? (
        <div className="border-2 border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground mb-4">
            Ты ещё не начинал ни одного квеста.
          </p>
          <Link href="/quests">
            <Button className="rounded-none">К каталогу</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.map((s: any) => (
            <div
              key={s.id}
              className="border-2 border-border bg-card p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/quests/${s.questId}`}>
                    <h3 className="font-black uppercase truncate hover:text-primary cursor-pointer">
                      {s.questTitle}
                    </h3>
                  </Link>
                  <p className="font-mono text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" /> {s.questCity}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold uppercase border px-2 py-0.5 ${
                    s.status === "in_progress"
                      ? "border-primary text-primary bg-primary/10"
                      : s.status === "completed"
                      ? "border-secondary text-secondary bg-secondary/10"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {STATUS_LABELS[s.status]}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm font-mono">
                <span className="flex items-center gap-1">
                  <Trophy className="h-4 w-4 text-primary" /> {s.score} очков
                </span>
                <span className="text-muted-foreground">
                  {s.mode === "team" ? "Команда" : "Соло"}
                </span>
              </div>

              {s.status === "in_progress" ? (
                <Link href={`/play/${s.id}`}>
                  <Button className="w-full rounded-none">
                    <Play className="h-4 w-4 mr-2" /> Продолжить
                  </Button>
                </Link>
              ) : (
                <Link href={`/quests/${s.questId}`}>
                  <Button variant="outline" className="w-full rounded-none">
                    К квесту
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
