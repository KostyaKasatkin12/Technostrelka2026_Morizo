import { Link, useLocation } from "wouter";
import { Compass, Map, Trophy, User as UserIcon, Plus } from "lucide-react";
import { motion } from "framer-motion";

const NAV = [
  { href: "/quests", label: "Квесты", icon: Compass },
  { href: "/teams", label: "Команды", icon: Map },
  { href: "/quests/new", label: "Создать", icon: Plus, highlight: true },
  { href: "/leaderboard", label: "Топ", icon: Trophy },
  { href: "/profile", label: "Профиль", icon: UserIcon },
];

/**
 * Mobile-only bottom navigation bar (always visible on small screens).
 * Sticks to bottom, respects safe-area, never overlays on md+.
 */
export function BottomNav({ authed }: { authed: boolean }) {
  const [location] = useLocation();
  if (!authed) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-border bg-background/95 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label="Нижняя навигация"
    >
      <ul className="grid grid-cols-5">
        {NAV.map((item) => {
          const active =
            location === item.href ||
            (item.href !== "/" && location.startsWith(item.href));
          if (item.highlight) {
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href={item.href}
                  className="-mt-5 flex flex-col items-center justify-center"
                >
                  <motion.div
                    whileTap={{ scale: 0.92 }}
                    className="h-14 w-14 bg-primary text-primary-foreground border-2 border-background flex items-center justify-center shadow-[3px_3px_0px_0px_hsl(var(--secondary))]"
                  >
                    <item.icon className="h-7 w-7" />
                  </motion.div>
                  <span className="text-[9px] font-mono font-bold uppercase mt-0.5 text-primary">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 transition-colors ${
                  active ? "text-primary" : "text-foreground/60 active:text-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-mono font-bold uppercase">
                  {item.label}
                </span>
                {active && (
                  <motion.div
                    layoutId="bottomnav-indicator"
                    className="absolute top-0 h-0.5 w-10 bg-primary"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
