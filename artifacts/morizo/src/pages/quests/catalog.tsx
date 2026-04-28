import { useListQuests } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { useState } from "react";
import { Search, MapPin, Clock, Star, Compass } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { QuestCatalogSkeleton } from "@/components/skeleton-cards";
import { motion } from "framer-motion";

export default function Catalog() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useListQuests({ search });

  return (
    <div className="container max-w-screen-xl mx-auto py-8 px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-black uppercase">Квесты</h1>
          <p className="text-muted-foreground font-mono mt-1 text-sm">Выбери маршрут и начинай игру.</p>
        </div>

        <div className="relative w-full md:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Найти квест..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 h-12 border-2 bg-card rounded-none font-mono focus-visible:ring-primary md:w-80"
          />
        </div>
      </div>

      {isLoading ? (
        <QuestCatalogSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.items?.length ? (
            data.items.map((quest, i) => (
              <Reveal key={quest.id} delay={i * 0.06} className="h-full">
                <Link href={`/quests/${quest.id}`} className="h-full block">
                  <motion.div
                    whileHover={{ y: -4, boxShadow: "0 12px 32px -8px hsl(var(--primary)/0.25)" }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="group border-2 border-border bg-card hover:border-primary transition-colors cursor-pointer flex flex-col h-full overflow-hidden"
                  >
                    <div className="h-48 bg-muted relative overflow-hidden">
                      {quest.coverUrl ? (
                        <img src={quest.coverUrl} alt={quest.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-secondary/10">
                          <MapPin className="h-12 w-12 text-secondary/40" />
                        </div>
                      )}
                      <div className="absolute top-4 right-4 bg-background border-2 border-border px-2 py-1 text-xs font-bold uppercase flex items-center gap-1">
                        <Star className="h-3 w-3 fill-primary text-primary" />
                        {quest.difficulty}/5
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-xl font-black uppercase mb-2 line-clamp-2">{quest.title}</h3>
                      <p className="text-muted-foreground text-sm mb-4 line-clamp-2 flex-1">{quest.description}</p>

                      <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground pt-4 border-t border-border">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          <span className="truncate">{quest.city}, {quest.district}</span>
                        </div>
                        <div className="flex items-center gap-1 ml-auto shrink-0">
                          <Clock className="h-4 w-4" />
                          <span>{quest.durationMin} мин</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              </Reveal>
            ))
          ) : (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-border bg-card/50">
              <Compass className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold uppercase mb-2">Ничего не найдено</h3>
              <p className="text-muted-foreground font-mono text-sm">Попробуйте изменить параметры поиска.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
