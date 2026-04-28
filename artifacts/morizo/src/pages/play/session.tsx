import { useParams, Link, useLocation } from "wouter";
import {
  useGetSession,
  useSubmitAnswer,
  useAbandonSession,
  getGetSessionQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Lightbulb, Trophy, MapPin, Flag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QuestMap } from "@/components/quest-map";

export default function PlaySession() {
  const params = useParams();
  const sessionId = Number(params.sessionId);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { data, isLoading } = useGetSession(sessionId, {
    query: { refetchInterval: 6000 },
  });
  const submit = useSubmitAnswer();
  const abandon = useAbandonSession();

  const [code, setCode] = useState("");
  const [choice, setChoice] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [completionBreakdown, setCompletionBreakdown] = useState<{
    checkpointPoints: number;
    completionBonus: number;
    speedBonus: number;
    elapsedSeconds: number;
    difficultyMultiplier: number;
    travelMultiplier: number;
    subtotal: number;
  } | null>(null);

  if (isLoading || !data) {
    return (
      <div className="container max-w-screen-xl mx-auto py-12 px-4 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const { session, quest, checkpoints, answers } = data as any;
  const correctAnswers: any[] = (answers ?? []).filter((a: any) => a.correct);
  const completedSet = new Set<number>(
    correctAnswers.map((a) => a.checkpointId),
  );
  const currentCheckpoint =
    session.status === "in_progress" || session.status === "started"
      ? checkpoints[session.currentIndex]
      : null;
  const total = checkpoints.length;
  const doneCount = Math.min(session.currentIndex, total);

  const TRAVEL_MODE_LABEL: Record<string, string> = {
    foot: "Пешком ×1.2",
    public_transport: "Общ. транспорт ×1.0",
    transport: "Транспорт ×0.8",
    dirt_road: "Грунтовки ×1.3",
    off_road: "Без дорог ×1.5",
  };

  if (session.status === "completed") {
    const bd = completionBreakdown;
    const formatElapsed = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return m > 0 ? `${m} мин ${s} сек` : `${s} сек`;
    };

    return (
      <div className="container max-w-2xl mx-auto py-16 px-4 text-center space-y-6">
        <Trophy className="h-24 w-24 text-primary mx-auto" />
        <h1 className="text-5xl font-black uppercase">Квест пройден!</h1>
        <p className="text-xl text-muted-foreground">
          Итоговый счёт:{" "}
          <span className="text-primary font-mono font-black text-2xl">
            {session.score}
          </span>
        </p>

        {bd && (
          <div className="border-2 border-primary bg-card text-left p-5 space-y-3">
            <h2 className="text-xs font-black uppercase text-primary tracking-widest mb-3">
              Детализация очков
            </h2>
            <div className="space-y-2 font-mono text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Очки за точки</span>
                <span className="font-black">+{bd.checkpointPoints}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Бонус завершения</span>
                <span className="font-black">+{bd.completionBonus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Бонус скорости
                  <span className="text-xs text-muted-foreground/70 ml-2">
                    ({formatElapsed(bd.elapsedSeconds)})
                  </span>
                </span>
                <span className="font-black">+{bd.speedBonus}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between text-muted-foreground">
                <span>Промежуточная сумма</span>
                <span>{bd.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Множитель сложности</span>
                <span className="font-black">×{bd.difficultyMultiplier}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Множитель передвижения
                  {session.travelMode && (
                    <span className="text-xs text-muted-foreground/70 ml-2">
                      ({TRAVEL_MODE_LABEL[session.travelMode]?.split(" ")[0] ?? session.travelMode})
                    </span>
                  )}
                </span>
                <span className="font-black">×{bd.travelMultiplier}</span>
              </div>
              <div className="border-t-2 border-primary pt-2 flex justify-between text-primary text-base">
                <span className="font-black uppercase">Итого</span>
                <span className="font-black">{session.score}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/quests">
            <Button className="rounded-none h-12">К каталогу</Button>
          </Link>
          <Link href="/leaderboard">
            <Button variant="outline" className="rounded-none h-12">
              Рейтинг
            </Button>
          </Link>
          <Link href="/achievements">
            <Button variant="outline" className="rounded-none h-12">
              Мои ачивки
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (session.status === "abandoned") {
    return (
      <div className="container max-w-2xl mx-auto py-16 px-4 text-center space-y-4">
        <h1 className="text-3xl font-black uppercase">Сессия завершена</h1>
        <p className="text-muted-foreground">Вы отказались от прохождения.</p>
        <Link href="/quests">
          <Button className="rounded-none h-12">К каталогу</Button>
        </Link>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCheckpoint) return;
    const payload: any = { checkpointId: currentCheckpoint.id };
    if (currentCheckpoint.taskType === "code_word") {
      if (!code.trim()) return;
      payload.codeAnswer = code.trim();
    } else {
      if (choice === null) return;
      payload.choiceIndex = choice;
    }
    submit.mutate(
      { id: sessionId, data: payload },
      {
        onSuccess: (res: any) => {
          if (res.correct) {
            toast.success(res.message ?? "Точка взята!");
            setCode("");
            setChoice(null);
            setShowHint(false);
            if (res.completed && res.scoreBreakdown) {
              setCompletionBreakdown(res.scoreBreakdown);
            }
          } else {
            toast.error(res.message ?? "Не верно, попробуй ещё раз");
          }
          qc.invalidateQueries({
            queryKey: getGetSessionQueryKey(sessionId),
          });
        },
        onError: (err: Error) => toast.error(err.message),
      },
    );
  };

  const handleAbandon = () => {
    if (!confirm("Точно отказаться от прохождения?")) return;
    abandon.mutate(
      { id: sessionId },
      {
        onSuccess: () => {
          toast("Сессия завершена");
          qc.invalidateQueries({ queryKey: getGetSessionQueryKey(sessionId) });
        },
      },
    );
  };

  return (
    <div className="container max-w-screen-xl mx-auto py-6 px-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Link href={`/quests/${quest?.id}`}>
          <Button variant="ghost" className="-ml-3">
            <MapPin className="h-4 w-4 mr-2" /> {quest?.title}
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          {session.travelMode && (
            <span className="hidden sm:inline text-xs font-mono text-muted-foreground border border-border px-2 py-0.5">
              {TRAVEL_MODE_LABEL[session.travelMode] ?? session.travelMode}
            </span>
          )}
          <span className="text-sm font-mono text-muted-foreground">
            Очков:{" "}
            <span className="text-primary font-black">{session.score}</span>
          </span>
          <Button
            onClick={handleAbandon}
            variant="ghost"
            size="sm"
            className="text-destructive"
          >
            <Flag className="h-4 w-4 mr-2" /> Сдаться
          </Button>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex justify-between text-xs font-mono mb-1">
          <span>
            Точка {Math.min(doneCount + 1, total)} / {total}
          </span>
          <span>{total > 0 ? Math.round((doneCount / total) * 100) : 0}%</span>
        </div>
        <div className="h-2 border border-border bg-card">
          <div
            className="h-full bg-primary transition-all"
            style={{
              width: `${total > 0 ? (doneCount / total) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <QuestMap
            points={checkpoints.map((c: any, i: number) => ({
              lat: c.lat,
              lng: c.lng,
              name: c.name,
              index: i,
              done: completedSet.has(c.id),
              active: currentCheckpoint?.id === c.id,
            }))}
            height={420}
            travelMode={session.travelMode}
          />
        </div>

        <div className="space-y-4">
          {currentCheckpoint && (
            <div className="border-2 border-primary bg-card p-5 space-y-4">
              <div className="text-xs font-mono uppercase text-primary">
                Текущая точка
              </div>
              <h2 className="text-2xl font-black uppercase">
                {currentCheckpoint.name}
              </h2>
              <p className="font-mono text-xs text-muted-foreground">
                {currentCheckpoint.lat.toFixed(4)},{" "}
                {currentCheckpoint.lng.toFixed(4)}
              </p>
              <p className="text-foreground/90 whitespace-pre-line">
                {currentCheckpoint.task}
              </p>

              {currentCheckpoint.rules && (
                <div className="border border-secondary/40 bg-secondary/5 p-3 text-xs">
                  <span className="font-bold uppercase text-secondary">
                    Безопасность:{" "}
                  </span>
                  {currentCheckpoint.rules}
                </div>
              )}

              {currentCheckpoint.hint && (
                <div>
                  {showHint ? (
                    <div className="border border-accent/40 bg-accent/5 p-3 text-sm">
                      <span className="font-bold uppercase text-accent">
                        Подсказка:{" "}
                      </span>
                      {currentCheckpoint.hint}
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowHint(true)}
                      className="rounded-none"
                    >
                      <Lightbulb className="h-4 w-4 mr-2" /> Показать подсказку
                    </Button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3 pt-2">
                {currentCheckpoint.taskType === "code_word" ? (
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Введи кодовое слово"
                    className="rounded-none border-2 h-12 font-mono"
                    autoFocus
                  />
                ) : (
                  <div className="space-y-2">
                    {currentCheckpoint.choiceOptions?.map(
                      (opt: string, i: number) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setChoice(i)}
                          className={`w-full text-left p-3 border-2 transition-colors ${
                            choice === i
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-card hover:border-primary/40"
                          }`}
                        >
                          <span className="font-mono font-black mr-3">
                            {String.fromCharCode(65 + i)}
                          </span>
                          {opt}
                        </button>
                      ),
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submit.isPending}
                  className="w-full h-12 rounded-none font-black uppercase"
                >
                  {submit.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Ответить"
                  )}
                </Button>
              </form>
            </div>
          )}

          {correctAnswers.length > 0 && (
            <div className="border-2 border-border bg-card p-4">
              <h3 className="text-sm font-black uppercase text-muted-foreground mb-2">
                Пройдено
              </h3>
              <ul className="space-y-1">
                {correctAnswers.map((a: any) => {
                  const cp = checkpoints.find(
                    (c: any) => c.id === a.checkpointId,
                  );
                  return (
                    <li
                      key={a.checkpointId}
                      className="flex items-center gap-2 font-mono text-sm"
                    >
                      <span className="w-6 h-6 border-2 border-primary text-primary text-xs flex items-center justify-center">
                        ✓
                      </span>
                      <span className="truncate">{cp?.name}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
