import { useParams, Link, useLocation } from "wouter";
import {
  useGetMe,
  useGetQuest,
  useStartSession,
  useSubmitQuest,
  useArchiveQuest,
  useListMyTeams,
  getGetQuestQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  Clock,
  Star,
  Loader2,
  ArrowLeft,
  Pencil,
  Send,
  Archive,
  Users,
  User as UserIcon,
  Play,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QuestMap } from "@/components/quest-map";
import { QuestStatusBadge } from "@/components/quest-status-badge";
import { TASK_TYPE_LABEL } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function QuestDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { data: me } = useGetMe();
  const { data, isLoading } = useGetQuest(id);
  const { data: myTeams } = useListMyTeams({ query: { enabled: !!me?.user } });
  const startSession = useStartSession();
  const submitQuest = useSubmitQuest();
  const archive = useArchiveQuest();

  const [mode, setMode] = useState<"solo" | "team">("solo");
  const [teamId, setTeamId] = useState<string>("");

  if (isLoading || !data) {
    return (
      <div className="container max-w-screen-xl mx-auto py-12 px-4 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const { quest, checkpoints } = data;
  const isOwner = me?.user?.id === quest.authorId;
  const isModerator = me?.user?.role === "moderator";
  const canPlay = quest.status === "published" && !!me?.user;

  const handleStart = () => {
    if (!me?.user) {
      setLocation("/login");
      return;
    }
    startSession.mutate(
      {
        data: {
          questId: quest.id,
          mode,
          teamId: mode === "team" ? Number(teamId) : undefined,
        },
      },
      {
        onSuccess: (s) => {
          setLocation(`/play/${s.id}`);
        },
        onError: (err: Error) => toast.error(err.message),
      },
    );
  };

  const handleSubmit = () => {
    submitQuest.mutate(
      { id: quest.id },
      {
        onSuccess: () => {
          toast.success("Квест отправлен на модерацию");
          qc.invalidateQueries({ queryKey: getGetQuestQueryKey(id) });
        },
        onError: (err: Error) => toast.error(err.message),
      },
    );
  };

  const handleArchive = () => {
    archive.mutate(
      { id: quest.id },
      {
        onSuccess: () => {
          toast.success("Квест перемещён в архив");
          qc.invalidateQueries({ queryKey: getGetQuestQueryKey(id) });
        },
        onError: (err: Error) => toast.error(err.message),
      },
    );
  };

  return (
    <div className="container max-w-screen-xl mx-auto py-8 px-4">
      <Link href="/quests">
        <Button variant="ghost" className="mb-4 -ml-3">
          <ArrowLeft className="h-4 w-4 mr-2" /> Назад к каталогу
        </Button>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {quest.coverUrl && (
            <div className="aspect-[16/9] border-2 border-border overflow-hidden">
              <img
                src={quest.coverUrl}
                alt={quest.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <QuestStatusBadge status={quest.status} />
            <span className="border border-border px-2 py-0.5 text-xs font-bold uppercase font-mono">
              {quest.city}, {quest.district}
            </span>
            <span className="border border-border px-2 py-0.5 text-xs font-bold uppercase flex items-center gap-1 font-mono">
              <Star className="h-3 w-3 fill-primary text-primary" />
              {quest.difficulty}/5
            </span>
            <span className="border border-border px-2 py-0.5 text-xs font-bold uppercase flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3" />
              {quest.durationMin} мин
            </span>
          </div>

          <div>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
              {quest.title}
            </h1>
            <p className="text-muted-foreground font-mono text-sm mt-2">
              Автор: @{quest.authorNickname ?? "—"}
            </p>
          </div>

          <p className="text-lg text-foreground/90 leading-relaxed whitespace-pre-line">
            {quest.description}
          </p>

          {quest.rules && (
            <div className="border-2 border-border bg-card p-4">
              <h3 className="text-sm font-black uppercase mb-2 text-secondary">
                Правила безопасности
              </h3>
              <p className="text-sm text-foreground/80 whitespace-pre-line">
                {quest.rules}
              </p>
            </div>
          )}

          {quest.status === "rejected" && quest.rejectionReason && (
            <div className="border-2 border-destructive bg-destructive/10 p-4">
              <h3 className="text-sm font-black uppercase mb-2 text-destructive">
                Причина отклонения
              </h3>
              <p className="text-sm">{quest.rejectionReason}</p>
            </div>
          )}

          <div>
            <h2 className="text-2xl font-black uppercase mb-4">Маршрут</h2>
            <QuestMap
              points={checkpoints.map((c, i) => ({
                lat: c.lat,
                lng: c.lng,
                name: c.name,
                index: i,
              }))}
              height={400}
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-black uppercase">Точки</h2>
            {checkpoints.length === 0 ? (
              <p className="text-muted-foreground font-mono text-sm">
                Точки маршрута пока не добавлены.
              </p>
            ) : (
              checkpoints.map((c, i) => (
                <div
                  key={c.id}
                  className="border-2 border-border bg-card p-4 flex gap-4"
                >
                  <div className="shrink-0 w-10 h-10 border-2 border-primary text-primary font-black font-mono flex items-center justify-center">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg uppercase">{c.name}</h3>
                    <p className="text-sm text-muted-foreground font-mono mb-2">
                      {TASK_TYPE_LABEL[c.taskType]}
                    </p>
                    <p className="text-sm text-foreground/90">{c.task}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          {canPlay && (
            <div className="border-2 border-primary bg-card p-5 space-y-4">
              <h3 className="text-xl font-black uppercase">Готов начать?</h3>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => setMode("solo")}
                    className={`flex-1 border-2 p-3 text-sm font-bold uppercase flex items-center justify-center gap-2 transition-colors ${
                      mode === "solo"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:border-primary/50"
                    }`}
                  >
                    <UserIcon className="h-4 w-4" /> Соло
                  </button>
                  <button
                    onClick={() => setMode("team")}
                    className={`flex-1 border-2 p-3 text-sm font-bold uppercase flex items-center justify-center gap-2 transition-colors ${
                      mode === "team"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:border-primary/50"
                    }`}
                  >
                    <Users className="h-4 w-4" /> Команда
                  </button>
                </div>

                {mode === "team" && (
                  <Select value={teamId} onValueChange={setTeamId}>
                    <SelectTrigger className="rounded-none border-2">
                      <SelectValue placeholder="Выбери команду" />
                    </SelectTrigger>
                    <SelectContent>
                      {(myTeams ?? []).map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.name}
                        </SelectItem>
                      ))}
                      {(myTeams?.length ?? 0) === 0 && (
                        <div className="p-2 text-sm text-muted-foreground">
                          Нет команд. Создай или вступи на странице «Команды».
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                )}

                <Button
                  onClick={handleStart}
                  disabled={
                    startSession.isPending ||
                    (mode === "team" && !teamId)
                  }
                  className="w-full h-12 rounded-none font-black uppercase text-base"
                >
                  {startSession.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Play className="h-5 w-5 mr-2" /> Начать прохождение
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {!me?.user && quest.status === "published" && (
            <div className="border-2 border-border bg-card p-5">
              <p className="text-sm text-muted-foreground mb-3">
                Чтобы начать прохождение, войдите в аккаунт.
              </p>
              <Link href="/login">
                <Button className="w-full rounded-none">Войти</Button>
              </Link>
            </div>
          )}

          {(isOwner || isModerator) && (
            <div className="border-2 border-border bg-card p-5 space-y-3">
              <h3 className="text-sm font-black uppercase text-muted-foreground">
                Действия автора
              </h3>
              <Link href={`/quests/${quest.id}/edit`}>
                <Button variant="outline" className="w-full rounded-none">
                  <Pencil className="h-4 w-4 mr-2" /> Редактировать
                </Button>
              </Link>
              {(quest.status === "draft" || quest.status === "rejected") && (
                <Button
                  onClick={handleSubmit}
                  disabled={submitQuest.isPending}
                  className="w-full rounded-none"
                >
                  <Send className="h-4 w-4 mr-2" /> Отправить на модерацию
                </Button>
              )}
              {quest.status !== "archived" && (
                <Button
                  onClick={handleArchive}
                  disabled={archive.isPending}
                  variant="outline"
                  className="w-full rounded-none"
                >
                  <Archive className="h-4 w-4 mr-2" /> В архив
                </Button>
              )}
            </div>
          )}

          <div className="border-2 border-border bg-card p-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Точек</span>
              <span className="font-bold font-mono">
                {quest.checkpointCount ?? checkpoints.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Прохождений</span>
              <span className="font-bold font-mono">
                {quest.completionCount ?? 0}
              </span>
            </div>
            {quest.avgRating != null && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Рейтинг</span>
                <span className="font-bold font-mono">
                  {quest.avgRating.toFixed(1)} / 5
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
