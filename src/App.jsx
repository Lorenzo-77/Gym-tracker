import { useCallback, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CalendarDays,
  CheckCircle2,
  LineChart,
  Loader2,
  SlidersHorizontal,
  Utensils,
  X,
} from "lucide-react";
import logo from "./assets/Logo.svg";
import { useTraining } from "./lib/store.jsx";
import { RestTimerBar, cx } from "./components/ui.jsx";
import Rutina from "./screens/Rutina.jsx";
import Constructor from "./screens/Constructor.jsx";
import Progreso from "./screens/Progreso.jsx";
import Nutricion from "./screens/Nutricion.jsx";
import MisRM from "./screens/MisRM.jsx";

const NAV_ITEMS = [
  { id: "rutina", label: "Rutina", Icon: CalendarDays },
  { id: "progreso", label: "Progreso", Icon: LineChart },
  { id: "nutricion", label: "Nutrición", Icon: Utensils },
  { id: "constructor", label: "Plantilla", Icon: SlidersHorizontal },
];

export default function App() {
  const { loading, syncError, clearSyncError, toast, isSupabaseConfigured } = useTraining();
  const [tab, setTab] = useState("rutina");
  const [timer, setTimer] = useState(null);

  const startTimer = useCallback((seconds, label) => {
    if (!seconds || seconds <= 0) return;
    setTimer({ duration: seconds, label, endsAt: Date.now() + seconds * 1000 });
  }, []);

  const addTimerSec = useCallback((delta) => {
    setTimer((t) => (t ? { ...t, endsAt: Math.max(Date.now(), t.endsAt) + delta * 1000 } : null));
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((t) => (t ? { ...t, endsAt: Date.now() + t.duration * 1000 } : null));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center gap-2.5 bg-bg text-sm text-muted">
        <Loader2 size={18} className="animate-spin text-brand-soft" />
        Cargando…
      </div>
    );
  }

  const rmActive = tab === "rm";

  return (
    <div className="flex min-h-[100dvh] bg-bg text-fg">
      {/* Sidebar escritorio (>= 1024px) */}
      <aside className="sticky top-0 hidden h-[100dvh] w-56 shrink-0 flex-col border-r border-line bg-surface px-3.5 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <img src={logo} alt="Gym Tracker" className="size-8 rounded-lg object-contain" />
          <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
            Gym Tracker
          </span>
        </div>

        <nav aria-label="Navegación principal" className="mt-8 flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setTab(id)}
                className={cx(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                  active
                    ? "bg-brand/15 font-semibold text-fg"
                    : "font-medium text-muted hover:bg-surface-2 hover:text-fg"
                )}
              >
                <Icon
                  size={18}
                  strokeWidth={active ? 2.2 : 1.75}
                  className={active ? "text-brand-soft" : ""}
                />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-line pt-4">
          <button
            type="button"
            aria-current={rmActive ? "page" : undefined}
            onClick={() => setTab("rm")}
            className={cx(
              "flex h-11 w-full items-center gap-3 rounded-xl border px-3 text-sm transition-colors",
              rmActive
                ? "border-brand bg-brand/15 font-semibold text-fg"
                : "border-line bg-bg font-medium text-muted hover:border-brand-soft/60 hover:text-fg"
            )}
          >
            <Calculator size={17} className={rmActive ? "text-brand-soft" : ""} />
            4 RM · 8 Sem
          </button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header móvil (< 768px) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg px-4 py-3 md:hidden">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="Gym Tracker" className="size-7 rounded-lg object-contain" />
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
              Gym Tracker
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab("rm")}
            className={cx(
              "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors",
              rmActive ? "border-brand bg-brand text-fg" : "border-line bg-surface text-muted"
            )}
          >
            <Calculator size={14} />
            4 RM
          </button>
        </header>

        {/* Header tablet (768px - 1023px) */}
        <header className="sticky top-0 z-20 hidden items-center justify-between gap-4 border-b border-line bg-bg px-6 py-3 md:flex lg:hidden">
          <div className="flex shrink-0 items-center gap-2.5">
            <img src={logo} alt="Gym Tracker" className="size-8 rounded-lg object-contain" />
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
              Gym Tracker
            </span>
          </div>

          <nav className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cx(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                    active ? "bg-brand text-fg" : "text-muted hover:text-fg"
                  )}
                >
                  <Icon size={15} />
                  {label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setTab("rm")}
            className={cx(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors",
              rmActive ? "border-brand bg-brand text-fg" : "border-line bg-surface text-muted"
            )}
          >
            <Calculator size={14} />
            4 RM
          </button>
        </header>

        {(syncError || !isSupabaseConfigured) && (
          <div className="flex items-center justify-between gap-3 border-b border-warn/40 bg-warn/10 px-4 py-2 text-xs font-medium text-warn">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{syncError ? `Supabase: ${syncError}` : "Modo local (sin .env.local)"}</span>
            </div>
            {syncError && (
              <button type="button" aria-label="Cerrar" onClick={clearSyncError}>
                <X size={14} />
              </button>
            )}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-7 lg:px-8">
          {tab === "rutina" && (
            <Rutina
              onGoTemplate={() => setTab("constructor")}
              onStartTimer={startTimer}
            />
          )}
          {tab === "progreso" && <Progreso />}
          {tab === "nutricion" && <Nutricion />}
          {tab === "constructor" && <Constructor />}
          {tab === "rm" && <MisRM />}
        </main>
      </div>

      {/* Bottom Nav móvil (< 768px) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid h-16 grid-cols-4 px-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <li key={id} className="flex items-center justify-center">
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(id)}
                  className={cx(
                    "flex h-12 w-full max-w-[80px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition-colors",
                    active ? "bg-brand/15 font-semibold text-brand-soft" : "font-medium text-muted"
                  )}
                >
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.75} />
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Temporizador flotante */}
      <RestTimerBar
        timer={timer}
        onAdd={addTimerSec}
        onReset={resetTimer}
        onClose={() => setTimer(null)}
      />

      {/* Aviso breve de guardado */}
      {toast && (
        <div className="pointer-events-none fixed right-4 top-16 z-50 flex items-center gap-2 rounded-xl border border-ok/40 bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ok shadow-xl md:top-5">
          <CheckCircle2 size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}