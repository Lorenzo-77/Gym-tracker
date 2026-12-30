import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Clock, Footprints, Plus, Timer } from "lucide-react";
import { resolveAccessoryMeta } from "../lib/parser.js";
import {
  fmt,
  getWeekRangeLabel,
  isBasicExercise,
  roundTo,
  useTraining,
} from "../lib/store.jsx";
import { Card, CheckBox, DarkSelect, Dot, Field, Label, cx } from "../components/ui.jsx";

const hasBlocks = (d) => (d?.blocks ?? []).some((b) => (b.exercises ?? []).length > 0);

function getUpperRepBound(repsStr = "") {
  const nums = String(repsStr).match(/\d+/g)?.map(Number) ?? [];
  return nums.length ? nums[nums.length - 1] : 0;
}

function resolveAccessoryTarget(ex, week, baseTmPct, prevMark, estKg, plateStep) {
  const prevWeight = prevMark?.weight_kg != null ? Number(prevMark.weight_kg) : 0;

  if (prevWeight > 0) {
    if (week.deload) {
      const ratio = Number(week.tm_pct || 60) / (baseTmPct || 70);
      const deloadKg = roundTo(prevWeight * ratio, plateStep) || plateStep;
      return {
        mode: "deload",
        kg: deloadKg,
        label: `Descarga · S${prevMark.week}`,
      };
    }

    const maxRep = getUpperRepBound(ex.reps);
    const setsCount = Math.max(1, Number(ex.sets) || 1);
    const loggedReps = String(prevMark.reps_note || "").match(/\d+/g)?.map(Number) ?? [];

    const hitTop =
      maxRep > 0 &&
      ((loggedReps.length === 1 && loggedReps[0] >= maxRep) ||
        (loggedReps.length >= setsCount && loggedReps.every((n) => n >= maxRep)));

    if (hitTop) {
      const nextKg = Math.round((prevWeight + plateStep) * 10) / 10;
      return {
        mode: "progress",
        kg: nextKg,
        label: `+${fmt(plateStep)} kg · tope S${prevMark.week}`,
      };
    }

    return {
      mode: "history",
      kg: prevWeight,
      label: `Sem ${prevMark.week} · +1 rep`,
    };
  }

  if (estKg > 0) {
    const pulleyTag = ex.pulley_2_1 ? " · 2:1" : "";
    if (week.deload) {
      return {
        mode: "deload",
        kg: estKg,
        label: `Descarga · ×${fmt(ex.eq_factor, 2)}${pulleyTag}`,
      };
    }
    return {
      mode: "estimate",
      kg: estKg,
      label:
        week.n === 1
          ? `Est. ×${fmt(ex.eq_factor, 2)}${pulleyTag}`
          : `Proy. S${week.n} · ×${fmt(ex.eq_factor, 2)}${pulleyTag}`,
    };
  }

  return {
    mode: "rir",
    kg: 0,
    label: "Peso libre",
  };
}

const ExerciseRow = memo(function ExerciseRow({
  ex,
  week,
  baseTmPct,
  dayId,
  workKg,
  estKg,
  plateStep,
  basicName,
  log,
  prevMark,
  onSaveLog,
  onStartTimer,
}) {
  const isBasic = isBasicExercise(ex);
  const setsCount = Math.max(1, Number(ex.sets) || 1);
  const targetReps = ex.reps || "—";
  const targetRir = ex.rir || "—";
  const unitSuffix = ex.per_side ? " kg c/u" : " kg";

  const accTarget = useMemo(
    () => (isBasic ? null : resolveAccessoryTarget(ex, week, baseTmPct, prevMark, estKg, plateStep)),
    [isBasic, ex, week, baseTmPct, prevMark, estKg, plateStep]
  );

  const [weight, setWeight] = useState(log.weight_kg ?? "");
  const [repsNote, setRepsNote] = useState(log.reps_note ?? "");
  const timerRef = useRef(null);

  useEffect(() => {
    setWeight(log.weight_kg ?? "");
    setRepsNote(log.reps_note ?? "");
  }, [week.n, dayId, ex.id, log.weight_kg, log.reps_note]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const setsDone = Array.from({ length: setsCount }, (_, i) => Boolean(log.sets_done?.[i]));

  const toggleSet = (idx) => {
    const next = setsDone.map((v, i) => (i === idx ? !v : v));
    onSaveLog(week.n, dayId, ex.id, {
      sets_done: next,
      completed: next.every(Boolean),
    });
  };

  const commit = (nextWeight, nextReps) => {
    clearTimeout(timerRef.current);
    onSaveLog(week.n, dayId, ex.id, {
      weight_kg: nextWeight === "" ? null : Number(nextWeight),
      reps_note: nextReps,
    });
  };

  const scheduleCommit = (nextWeight, nextReps) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commit(nextWeight, nextReps), 550);
  };

  const placeholderKg = isBasic
    ? workKg > 0
      ? String(workKg)
      : "kg"
    : accTarget?.kg > 0
    ? String(accTarget.kg)
    : "kg";

  return (
    <li
      className={cx(
        "grid gap-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(220px,1.5fr)_105px_150px_94px_auto_172px] lg:items-center",
        isBasic && "bg-brand/[0.05]"
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {isBasic && (
            <span className="rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-fg">
              Básico
            </span>
          )}
          <p className="text-[15px] font-semibold leading-snug text-fg">{ex.name}</p>
          {ex.tag && (
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-soft">
              {ex.tag}
            </span>
          )}
        </div>

        {!isBasic && prevMark && (
          <p className="mt-1 text-xs tabular-nums text-muted">
            Sem {prevMark.week}:{" "}
            <span className="font-semibold text-fg/90">
              {prevMark.weight_kg != null ? `${fmt(prevMark.weight_kg)}${unitSuffix}` : "—"}
              {prevMark.reps_note ? ` · ${prevMark.reps_note}` : ""}
            </span>
          </p>
        )}
        {!isBasic && ex.note && !prevMark && (
          <p className="mt-1 text-xs text-muted">{ex.note}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 lg:contents">
        <div className="rounded-xl border border-line/70 bg-bg px-2.5 py-2 lg:border-0 lg:bg-transparent lg:p-0">
          <Label className="block text-[10px] lg:hidden">Sets × Reps</Label>
          <span className="font-display text-xl font-bold leading-none tabular-nums">
            {setsCount} × {targetReps}
          </span>
          <span className="mt-0.5 block text-[11px] text-muted">RIR {targetRir}</span>
        </div>

        <div className="rounded-xl border border-line/70 bg-bg px-2.5 py-2 lg:border-0 lg:bg-transparent lg:p-0">
          <Label className="block text-[10px] lg:hidden">Carga</Label>
          {isBasic ? (
            workKg > 0 ? (
              <div>
                <span
                  className={cx(
                    "font-display text-2xl font-extrabold leading-none tabular-nums",
                    week.deload ? "text-warn" : "text-brand-soft"
                  )}
                >
                  {fmt(workKg)} kg
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-muted">
                  {fmt(week.tm_pct)}% TM
                </span>
              </div>
            ) : (
              <span className="text-xs font-medium text-warn">
                Cargar {basicName ? "TM" : "4 RM"}
              </span>
            )
          ) : accTarget.mode === "deload" ? (
            <div>
              <span className="font-display text-2xl font-bold leading-none tabular-nums text-warn">
                {fmt(accTarget.kg)}
                {unitSuffix}
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-warn/90">
                {accTarget.label}
              </span>
            </div>
          ) : accTarget.mode === "progress" ? (
            <div>
              <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-ok">
                {fmt(accTarget.kg)}
                {unitSuffix}
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-ok/90">
                {accTarget.label}
              </span>
            </div>
          ) : accTarget.mode === "history" ? (
            <div>
              <span className="font-display text-2xl font-bold leading-none tabular-nums text-fg">
                {fmt(accTarget.kg)}
                {unitSuffix}
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-muted">
                {accTarget.label}
              </span>
            </div>
          ) : accTarget.mode === "estimate" ? (
            <div>
              <span className="font-display text-2xl font-bold leading-none tabular-nums text-fg/90">
                ~{fmt(accTarget.kg)}
                {unitSuffix}
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-muted">
                {accTarget.label}
              </span>
            </div>
          ) : (
            <span className="text-xs font-medium text-muted">{accTarget.label}</span>
          )}
        </div>

        <div className="flex items-center rounded-xl border border-line/70 bg-bg px-2.5 py-2 lg:border-0 lg:bg-transparent lg:p-0">
          {ex.rest_sec > 0 ? (
            <button
              type="button"
              onClick={() => onStartTimer(ex.rest_sec, ex.name)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-fg transition-colors hover:border-brand-soft hover:text-brand-soft"
            >
              <Timer size={13} />
              {ex.rest}
            </button>
          ) : (
            <span className="text-xs text-muted">{ex.rest || "—"}</span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {setsDone.map((checked, idx) => (
          <CheckBox
            key={idx}
            label={`${ex.name} serie ${idx + 1}`}
            checked={checked}
            onChange={() => toggleSet(idx)}
          />
        ))}
      </div>

      <div className="grid grid-cols-[88px_1fr] gap-2">
        <Field
          type="number"
          step="0.5"
          inputMode="decimal"
          placeholder={placeholderKg}
          value={weight}
          onChange={(v) => {
            setWeight(v);
            scheduleCommit(v, repsNote);
          }}
          onBlur={(e) => commit(e.target.value, repsNote)}
          suffix="kg"
          inputClass="tabular-nums font-semibold"
          className="h-10 px-2.5"
        />
        <Field
          placeholder="reps"
          value={repsNote}
          onChange={(v) => {
            setRepsNote(v);
            scheduleCommit(weight, v);
          }}
          onBlur={(e) => commit(weight, e.target.value)}
          inputClass="tabular-nums text-xs"
          className="h-10 px-2.5"
        />
      </div>
    </li>
  );
});

const Z2Strip = memo(function Z2Strip({ weekN, dayId, log, weekSummary, onSaveLog }) {
  const [minutes, setMinutes] = useState(log.weight_kg ?? "");
  const timerRef = useRef(null);

  useEffect(() => {
    setMinutes(log.weight_kg ?? "");
  }, [weekN, dayId, log.weight_kg]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const commitMin = (val) => {
    clearTimeout(timerRef.current);
    const num = val === "" ? null : Number(val);
    onSaveLog(weekN, dayId, "z2", {
      weight_kg: num,
      completed: num != null && num > 0 ? true : Boolean(log.completed),
    });
  };

  const scheduleMin = (val) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commitMin(val), 550);
  };

  return (
    <Card
      className={cx(
        "flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5",
        log.completed ? "border-ok/40 bg-ok/[0.05]" : "border-line"
      )}
    >
      <span
        className={cx(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          log.completed ? "bg-ok/15 text-ok" : "bg-surface-2 text-muted"
        )}
      >
        <Footprints size={19} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
          Trote Z2 · opcional
        </p>
        <p className="mt-1 text-xs tabular-nums text-muted">
          {weekSummary.sessions > 0
            ? `Semana ${weekN}: ${weekSummary.sessions} ${
                weekSummary.sessions === 1 ? "sesión" : "sesiones"
              }${weekSummary.minutes > 0 ? ` · ${weekSummary.minutes} min` : ""}`
            : "Marcá este día si sumás cardio"}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Field
          type="number"
          inputMode="numeric"
          placeholder="min"
          value={minutes}
          onChange={(v) => {
            setMinutes(v);
            scheduleMin(v);
          }}
          onBlur={(e) => commitMin(e.target.value)}
          suffix="min"
          inputClass="tabular-nums font-semibold"
          className="h-10 w-28"
        />
        <CheckBox
          label="Marcar trote Z2 completado"
          idle="ok"
          checked={Boolean(log.completed)}
          onChange={(val) => onSaveLog(weekN, dayId, "z2", { completed: val })}
        />
      </div>
    </Card>
  );
});

export default function Rutina({ onGoTemplate, onStartTimer }) {
  const {
    weeks,
    baseTmPct,
    days,
    basicsMap,
    logs,
    nutrition,
    cycle,
    getLog,
    saveLog,
    calcWorkLoad,
    calcEquivalentLoad,
  } = useTraining();

  const [weekN, setWeekN] = useState(() => cycle.currentWeek);
  const [dayId, setDayId] = useState(() => {
    const map = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
    return map[new Date().getDay()];
  });
  const [openPrio, setOpenPrio] = useState({});

  const week = weeks.find((w) => w.n === Number(weekN)) ?? weeks[0];
  const day = days.find((d) => d.day_id === dayId) ?? days[0];
  const dayHasBlocks = hasBlocks(day);
  const plateStep = Number(nutrition.plate_step || 2.5);
  const weekRange = getWeekRangeLabel(nutrition.cycle_start_date, week.n);

  const weekOptions = useMemo(
    () =>
      weeks.map((w) => {
        const range = getWeekRangeLabel(nutrition.cycle_start_date, w.n);
        const isCurrent = cycle.status === "active" && cycle.currentWeek === w.n;
        return {
          value: w.n,
          label: `Semana ${w.n} · ${w.phase}${isCurrent ? " (Actual)" : ""}`,
          sub: `${range ? `${range} · ` : ""}${fmt(w.tm_pct)}% TM`,
        };
      }),
    [weeks, nutrition.cycle_start_date, cycle.status, cycle.currentWeek]
  );

  const z2WeekSummary = useMemo(() => {
    let sessions = 0;
    let minutes = 0;
    for (const d of days) {
      const l = getLog(week.n, d.day_id, "z2");
      if (l.completed) {
        sessions++;
        minutes += Number(l.weight_kg || 0);
      }
    }
    return { sessions, minutes };
  }, [days, week.n, getLog]);

  const progress = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const blk of day?.blocks ?? []) {
      for (const ex of blk.exercises ?? []) {
        const count = Math.max(1, Number(ex.sets) || 1);
        const l = getLog(week.n, day.day_id, ex.id);
        total += count;
        for (let i = 0; i < count; i++) {
          if (l.sets_done?.[i]) done++;
        }
      }
    }
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [day, week.n, getLog]);

  const findPrevMark = (exId) => {
    for (let w = week.n - 1; w >= 1; w--) {
      const prevW = weeks.find((wk) => wk.n === w);
      if (!week.deload && prevW?.deload) continue;
      const entry = logs[`${w}|${day.day_id}|${exId}`];
      if (entry && (entry.weight_kg != null || entry.reps_note)) {
        return { week: w, weight_kg: entry.weight_kg, reps_note: entry.reps_note };
      }
    }
    return null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Label>
              Semana {week.n}
              {weekRange ? ` (${weekRange})` : ""} · {fmt(week.tm_pct)}% TM
            </Label>
            {cycle.status === "upcoming" && (
              <span className="rounded-md bg-brand/20 px-2 py-0.5 text-[11px] font-semibold text-brand-soft">
                Arranca en {cycle.daysUntil} {cycle.daysUntil === 1 ? "día" : "días"} ({cycle.startLabel})
              </span>
            )}
            {cycle.status === "finished" && (
              <span className="rounded-md bg-ok/15 px-2 py-0.5 text-[11px] font-semibold text-ok">
                Ciclo finalizado
              </span>
            )}
            {cycle.status === "active" && week.n !== cycle.currentWeek && (
              <button
                type="button"
                onClick={() => setWeekN(cycle.currentWeek)}
                className="rounded-md border border-brand/50 bg-brand/15 px-2 py-0.5 text-[11px] font-semibold text-brand-soft hover:bg-brand/25"
              >
                Ir a Sem {cycle.currentWeek}
              </button>
            )}
          </div>
          <h1 className="mt-0.5 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Entrenar
          </h1>
        </div>

        <DarkSelect
          label="Semana"
          value={week.n}
          options={weekOptions}
          onChange={(v) => setWeekN(Number(v))}
          className="w-full sm:w-80"
        />
      </div>

      {week.deload && (
        <div className="rounded-xl border border-warn/40 bg-warn/10 px-4 py-2.5 text-sm font-semibold text-warn">
          Semana {week.n} · Descarga ({fmt(week.tm_pct)}% TM)
        </div>
      )}

      {/* Barra L-D */}
      <div role="tablist" aria-label="Días" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((d) => {
          const on = d.day_id === day.day_id;
          const activeDay = hasBlocks(d);
          const ranToday = Boolean(getLog(week.n, d.day_id, "z2").completed);
          return (
            <button
              key={d.day_id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setDayId(d.day_id)}
              className={cx(
                "flex h-14 flex-col items-center justify-center gap-1.5 rounded-xl border transition-colors sm:h-16",
                on
                  ? "border-brand bg-brand text-fg"
                  : "border-line bg-surface text-muted hover:bg-surface-2 hover:text-fg"
              )}
            >
              <span className="font-display text-lg font-bold uppercase leading-none sm:hidden">
                {d.short_label}
              </span>
              <span className="hidden font-display text-xl font-bold uppercase leading-none sm:inline">
                {d.label}
              </span>
              {on ? (
                <span className="size-1.5 rounded-full bg-fg" />
              ) : (
                <Dot tone={activeDay ? "brand" : ranToday ? "ok" : "muted"} />
              )}
            </button>
          );
        })}
      </div>

      {/* Resumen */}
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            {day.name}
            {day.title ? ` · ${day.title}` : ""}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-medium text-muted">
            {day.duration_min > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock size={13} className="text-brand-soft" /> {day.duration_min} min
              </span>
            )}
            {z2WeekSummary.sessions > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums text-ok">
                <Footprints size={13} /> Z2 Sem: {z2WeekSummary.sessions}
                {z2WeekSummary.minutes > 0 ? ` (${z2WeekSummary.minutes} min)` : ""}
              </span>
            )}
          </div>
        </div>

        {progress.total > 0 && (
          <div className="flex min-w-[160px] flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="text-muted">Sesión</span>
              <span className={progress.pct === 100 ? "text-ok" : "text-brand-soft"}>
                {progress.done}/{progress.total} ({progress.pct}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bg">
              <div
                className={cx(
                  "h-full rounded-full transition-all",
                  progress.pct === 100 ? "bg-ok" : "bg-brand"
                )}
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {!dayHasBlocks && (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-muted">
            Sin bloques de gimnasio cargados para {day.name.toLowerCase()}.
          </p>
          <button
            type="button"
            onClick={onGoTemplate}
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold hover:bg-brand/90"
          >
            <Plus size={16} /> Cargar en Plantilla
          </button>
        </Card>
      )}

      <div className="space-y-4">
        {(day.blocks ?? []).map((blk, bIdx) => {
          const prioKey = `${day.day_id}-${blk.id ?? bIdx}`;
          const prioVisible = Boolean(openPrio[prioKey]);

          return (
            <Card key={blk.id ?? bIdx} className="overflow-hidden">
              <div className="border-b border-line bg-surface-2/70 px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <h3 className="truncate font-display text-2xl font-bold uppercase leading-none tracking-wide">
                      {bIdx + 1}. {blk.name}
                    </h3>
                    {blk.duration_min > 0 && (
                      <span className="shrink-0 rounded-md bg-bg px-2 py-0.5 text-xs font-semibold tabular-nums text-brand-soft">
                        {blk.duration_min} min
                      </span>
                    )}
                  </div>

                  {blk.priority && (
                    <button
                      type="button"
                      onClick={() => setOpenPrio((p) => ({ ...p, [prioKey]: !p[prioKey] }))}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted hover:text-fg"
                    >
                      Nota
                      <ChevronDown
                        size={14}
                        className={cx("transition-transform", prioVisible && "rotate-180")}
                      />
                    </button>
                  )}
                </div>

                {blk.priority && prioVisible && (
                  <p className="mt-2 text-xs leading-relaxed text-muted">{blk.priority}</p>
                )}
              </div>

              <div className="hidden grid-cols-[minmax(220px,1.5fr)_105px_150px_94px_auto_172px] gap-3 border-b border-line px-5 py-2.5 lg:grid">
                <Label>Ejercicio</Label>
                <Label>Sets × Reps</Label>
                <Label>Carga sugerida</Label>
                <Label>Descanso</Label>
                <Label>Series</Label>
                <Label>Registro (kg / reps)</Label>
              </div>

              <ul className="divide-y divide-line">
                {(blk.exercises ?? []).map((rawEx) => {
                  const ex = resolveAccessoryMeta(rawEx, blk.name);
                  const basic = isBasicExercise(ex);
                  const workKg = basic ? calcWorkLoad(ex.basic_id, week.tm_pct) : 0;
                  const estKg =
                    !basic && ex.ref_basic_id && ex.eq_factor
                      ? calcEquivalentLoad(
                          ex.ref_basic_id,
                          ex.eq_factor,
                          week.tm_pct,
                          Boolean(ex.pulley_2_1)
                        )
                      : 0;

                  return (
                    <ExerciseRow
                      key={ex.id}
                      ex={ex}
                      week={week}
                      baseTmPct={baseTmPct}
                      dayId={day.day_id}
                      workKg={workKg}
                      estKg={estKg}
                      plateStep={plateStep}
                      basicName={basic ? basicsMap[ex.basic_id]?.name : ""}
                      log={getLog(week.n, day.day_id, ex.id)}
                      prevMark={!basic ? findPrevMark(ex.id) : null}
                      onSaveLog={saveLog}
                      onStartTimer={onStartTimer}
                    />
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>

      <Z2Strip
        weekN={week.n}
        dayId={day.day_id}
        log={getLog(week.n, day.day_id, "z2")}
        weekSummary={z2WeekSummary}
        onSaveLog={saveLog}
      />
    </div>
  );
}