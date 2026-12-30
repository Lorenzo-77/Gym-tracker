import { useEffect, useState } from "react";
import { ChevronDown, Save } from "lucide-react";
import { calcTM, epley1RM, fmt, getWeekRangeLabel, roundTo, useTraining } from "../lib/store.jsx";
import { Card, Field, Label, Toggle, cx } from "../components/ui.jsx";

function BasicCard({ basic, onSave }) {
  const [weight, setWeight] = useState(basic.test_weight ? String(basic.test_weight) : "");
  const [reps, setReps] = useState(basic.test_reps ? String(basic.test_reps) : "");

  useEffect(() => {
    setWeight(basic.test_weight ? String(basic.test_weight) : "");
    setReps(basic.test_reps ? String(basic.test_reps) : "");
  }, [basic.test_weight, basic.test_reps]);

  const rm = epley1RM(weight, reps);
  const tm = calcTM(weight, reps);
  const changed =
    Number(weight || 0) !== Number(basic.test_weight || 0) ||
    Number(reps || 0) !== Number(basic.test_reps || 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(basic.id, { test_weight: weight, test_reps: reps });
  };

  return (
    <Card as="form" onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Label className="text-brand-soft">{basic.muscle_group}</Label>
          <h2 className="mt-0.5 text-base font-bold leading-snug">{basic.name}</h2>
          {basic.id === "row" && (
            <p className="mt-0.5 text-xs text-muted">Solo carga externa en discos</p>
          )}
        </div>
        <button
          type="submit"
          className={cx(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors",
            changed
              ? "bg-brand text-fg hover:bg-brand/90"
              : "border border-line bg-bg text-muted hover:text-fg"
          )}
        >
          <Save size={14} /> Guardar
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Peso test</Label>
          <Field
            className="mt-1"
            type="number"
            step="0.5"
            inputMode="decimal"
            placeholder="Ej: 80"
            value={weight}
            onChange={setWeight}
            suffix="kg"
            inputClass="tabular-nums font-semibold"
          />
        </div>
        <div>
          <Label>Reps limpias</Label>
          <Field
            className="mt-1"
            type="number"
            inputMode="numeric"
            placeholder="6-8"
            value={reps}
            onChange={setReps}
            inputClass="tabular-nums font-semibold"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-bg p-3">
        <div>
          <Label className="block text-[10px]">1RM (Epley)</Label>
          <p className="mt-0.5 font-display text-2xl font-bold leading-none tabular-nums">
            {rm > 0 ? `${fmt(rm)} kg` : "—"}
          </p>
        </div>
        <div>
          <Label className="block text-[10px]">TM (90%)</Label>
          <p className="mt-0.5 font-display text-2xl font-bold leading-none tabular-nums text-brand-soft">
            {tm > 0 ? `${fmt(tm)} kg` : "—"}
          </p>
        </div>
      </div>
    </Card>
  );
}

function WeekEditor({ week, onSave }) {
  const [draft, setDraft] = useState(week);
  useEffect(() => setDraft(week), [week]);

  return (
    <div className="space-y-3 border-t border-line bg-bg p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Fase</Label>
          <Field
            className="mt-1"
            value={draft.phase}
            onChange={(v) => setDraft({ ...draft, phase: v })}
          />
        </div>
        <div>
          <Label>% TM</Label>
          <Field
            className="mt-1"
            type="number"
            step="0.5"
            value={draft.tm_pct}
            onChange={(v) => setDraft({ ...draft, tm_pct: Number(v) || 0 })}
            suffix="%"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2.5">
          <Toggle
            checked={Boolean(draft.deload)}
            onChange={(deload) => setDraft({ ...draft, deload })}
            label="Semana de descarga"
          />
          <span className="text-xs font-medium text-muted">Semana de descarga</span>
        </div>
        <button
          type="button"
          onClick={() => onSave(draft)}
          className="h-9 rounded-xl bg-brand px-4 text-xs font-semibold hover:bg-brand/90"
        >
          Guardar Semana {draft.n}
        </button>
      </div>
    </div>
  );
}

export default function MisRM() {
  const { basics, saveBasic, weeks, saveWeek, nutrition, saveNutrition, cycle } = useTraining();
  const [sub, setSub] = useState("basics");
  const [openWeek, setOpenWeek] = useState(null);
  const step = Number(nutrition.plate_step || 2.5);
  const startDate = (nutrition.cycle_start_date || "2027-01-04").slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Label>
            Ciclo 8 semanas{cycle.startLabel ? ` · ${cycle.startLabel} al ${cycle.endLabel}` : ""}
          </Label>
          <h1 className="mt-0.5 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            4 Básicos · 8 Semanas
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5">
            <Label className="shrink-0">Inicio</Label>
            <input
              type="date"
              aria-label="Fecha de inicio del ciclo"
              value={startDate}
              onChange={(e) => {
                if (e.target.value) saveNutrition({ cycle_start_date: e.target.value });
              }}
              className="bg-transparent text-xs font-semibold tabular-nums text-fg outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1 text-xs font-semibold">
            <span className="px-2 text-muted">Disco:</span>
            {[0.5, 1, 2.5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => saveNutrition({ plate_step: s })}
                className={cx(
                  "rounded-lg px-2.5 py-1.5 tabular-nums",
                  step === s ? "bg-brand text-fg" : "text-muted hover:text-fg"
                )}
              >
                {fmt(s)} kg
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5 text-sm">
        {[
          { id: "basics", label: "4 Básicos y Planilla" },
          { id: "weeks", label: "Porcentajes (8 Sem)" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={cx(
              "rounded-xl py-2 font-semibold transition-colors",
              sub === t.id ? "bg-surface-2 text-brand-soft" : "text-muted hover:text-fg"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "basics" && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {basics.map((b) => (
              <BasicCard key={b.id} basic={b} onSave={saveBasic} />
            ))}
          </div>

          {/* Planilla proyectada de las 8 semanas */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3.5 sm:px-5">
              <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
                Cargas proyectadas (redondeo {fmt(step)} kg)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
                <thead className="border-b border-line bg-surface-2/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold uppercase text-muted">Sem</th>
                    <th className="px-3 py-3 font-semibold uppercase text-muted">Fase</th>
                    <th className="px-3 py-3 font-semibold uppercase text-muted">% TM</th>
                    {basics.map((b) => (
                      <th key={b.id} className="px-3 py-3 font-semibold uppercase text-muted">
                        {b.muscle_group}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line tabular-nums">
                  {weeks.map((w) => {
                    const isCurrent = cycle.status === "active" && cycle.currentWeek === w.n;
                    const range = getWeekRangeLabel(startDate, w.n);
                    return (
                      <tr
                        key={w.n}
                        className={cx(
                          isCurrent && "bg-brand/[0.08]",
                          !isCurrent && w.deload && "bg-warn/[0.05]"
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-bold">
                            <span>S{w.n}</span>
                            {w.deload && <span className="text-[10px] text-warn">DESC</span>}
                            {isCurrent && (
                              <span className="rounded bg-brand/25 px-1.5 py-0.5 text-[10px] font-semibold text-brand-soft">
                                Actual
                              </span>
                            )}
                          </div>
                          {range && (
                            <span className="block text-[11px] font-normal text-muted">
                              {range}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-muted">{w.phase}</td>
                        <td className="px-3 py-3 font-bold text-brand-soft">{fmt(w.tm_pct)}%</td>
                        {basics.map((b) => {
                          const kg = b.training_max
                            ? roundTo(Number(b.training_max) * (Number(w.tm_pct) / 100), step)
                            : 0;
                          return (
                            <td key={b.id} className="px-3 py-3 font-semibold">
                              {kg > 0 ? `${fmt(kg)} kg` : "—"}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {sub === "weeks" && (
        <div className="space-y-2.5">
          {weeks.map((w) => {
            const isOpen = openWeek === w.n;
            const isCurrent = cycle.status === "active" && cycle.currentWeek === w.n;
            const range = getWeekRangeLabel(startDate, w.n);
            return (
              <Card key={w.n} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenWeek(isOpen ? null : w.n)}
                  className={cx(
                    "relative flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface-2/50 sm:px-5",
                    w.deload && "bg-warn/[0.04]"
                  )}
                >
                  {w.deload && <span className="absolute inset-y-0 left-0 w-1 bg-warn" />}
                  {!w.deload && isCurrent && (
                    <span className="absolute inset-y-0 left-0 w-1 bg-brand" />
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
                      Sem 0{w.n} ·{" "}
                      <span className={w.deload ? "text-warn" : "text-fg"}>{w.phase}</span>
                    </p>
                    {range && (
                      <p className="mt-1 text-xs tabular-nums text-muted">
                        {range}
                        {isCurrent ? " · Semana actual" : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={cx(
                        "font-display text-2xl font-bold tabular-nums",
                        w.deload ? "text-warn" : "text-brand-soft"
                      )}
                    >
                      {fmt(w.tm_pct)}%
                    </span>
                    <ChevronDown
                      size={17}
                      className={cx("text-muted transition-transform", isOpen && "rotate-180")}
                    />
                  </div>
                </button>
                {isOpen && (
                  <WeekEditor
                    week={w}
                    onSave={async (updated) => {
                      const ok = await saveWeek(updated);
                      if (ok) setOpenWeek(null);
                    }}
                  />
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}