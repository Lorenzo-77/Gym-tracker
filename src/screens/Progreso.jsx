import { useMemo, useState } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { fmt, getWeekRangeLabel, useTraining } from "../lib/store.jsx";
import { Card, DarkSelect, Field, Label } from "../components/ui.jsx";

const W = 580;
const X0 = 46;
const X1 = 560;
const TOP = 20;
const BOTTOM = 180;

function WeightChart({ entries, targetKg }) {
  if (entries.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted">
        Sin registros de peso todavía.
      </div>
    );
  }

  const values = entries.map((e) => Number(e.weight_kg));
  const allVals = targetKg > 0 ? [...values, targetKg] : values;
  const minW = Math.floor(Math.min(...allVals) - 0.5);
  const maxW = Math.ceil(Math.max(...allVals) + 0.5);
  const span = Math.max(1, maxW - minW);
  const yFor = (w) => BOTTOM - ((w - minW) / span) * (BOTTOM - TOP);
  const ticks = [...new Set([maxW, Number((minW + span / 2).toFixed(1)), minW])];

  const pts = entries.map((e, i) => {
    const x =
      entries.length === 1
        ? (X0 + X1) / 2
        : X0 + 10 + (i * (X1 - X0 - 20)) / (entries.length - 1);
    return [x, yFor(Number(e.weight_kg)), e];
  });

  const line = pts.map(([x, y]) => `${x},${y}`).join(" ");
  const targetY = targetKg > 0 ? yFor(targetKg) : null;

  return (
    <svg viewBox={`0 0 ${W} 212`} role="img" aria-label="Curva de peso" className="w-full">
      {ticks.map((t) => {
        const y = yFor(t);
        return (
          <g key={t}>
            <line x1={X0} x2={X1} y1={y} y2={y} strokeDasharray="3 4" className="stroke-line" />
            <text x={6} y={y + 4} className="fill-muted text-[11px] tabular-nums">
              {fmt(t, 1)}
            </text>
          </g>
        );
      })}

      {targetY != null && (
        <g>
          <line x1={X0} x2={X1} y1={targetY} y2={targetY} strokeDasharray="6 4" className="stroke-ok/70" />
          <text x={X1 - 2} y={targetY - 5} textAnchor="end" className="fill-ok text-[10px] font-semibold">
            Meta {fmt(targetKg)} kg
          </text>
        </g>
      )}

      {pts.length > 1 && (
        <polyline
          fill="none"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="stroke-brand-soft"
          points={line}
        />
      )}

      {pts.map(([x, y, e]) => (
        <g key={e.id}>
          <circle cx={x} cy={y} r="4.5" className="fill-bg stroke-brand-soft" strokeWidth="2.5" />
          <text x={x} y={202} textAnchor="middle" className="fill-muted text-[10px] tabular-nums">
            {e.week_n != null ? `S${e.week_n}` : e.recorded_at.slice(5)}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Progreso() {
  const { weights, addWeight, deleteWeight, nutrition, cycle } = useTraining();
  const [weightKg, setWeightKg] = useState("");
  const [weekN, setWeekN] = useState(() =>
    cycle.status === "upcoming" ? 0 : cycle.currentWeek
  );
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");

  const last = weights.at(-1);
  const prev = weights.at(-2);
  const currentKg = last ? Number(last.weight_kg) : Number(nutrition.start_weight_kg || 88);
  const targetKg = Number(nutrition.target_weight_kg || 82);
  const remaining = currentKg - targetKg;
  const lastDelta = last && prev ? Number(last.weight_kg) - Number(prev.weight_kg) : null;

  // Alerta automática en Semanas 3 y 6 si el descenso fue menor a 0,5 kg
  const checkpointAlert = useMemo(() => {
    if (!last || !prev) return null;
    if (last.week_n !== 3 && last.week_n !== 6) return null;
    const drop = Number(prev.weight_kg) - Number(last.weight_kg);
    if (drop >= 0.5) return null;
    return { week: last.week_n, drop };
  }, [last, prev]);

  const weekOptions = useMemo(
    () => [
      { value: 0, label: "Semana 0 (Base)" },
      ...Array.from({ length: 8 }, (_, i) => {
        const n = i + 1;
        const range = getWeekRangeLabel(nutrition.cycle_start_date, n);
        const isCurrent = cycle.status === "active" && cycle.currentWeek === n;
        return {
          value: n,
          label: `Semana ${n}${isCurrent ? " (Actual)" : ""}`,
          sub: range || undefined,
        };
      }),
    ],
    [nutrition.cycle_start_date, cycle.status, cycle.currentWeek]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number(weightKg)) return;
    const ok = await addWeight({
      weight_kg: weightKg,
      week_n: weekN,
      recorded_at: date,
      notes,
    });
    if (ok) {
      setWeightKg("");
      setNotes("");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Label>
          Objetivo {fmt(nutrition.start_weight_kg)} → {fmt(targetKg)} kg
        </Label>
        <h1 className="mt-0.5 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
          Progreso
        </h1>
      </div>

      {checkpointAlert && (
        <div className="flex items-start gap-3 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong>Control Semana {checkpointAlert.week}:</strong> bajaste{" "}
            {fmt(Math.max(0, checkpointAlert.drop))} kg respecto al registro anterior (&lt; 0,5 kg).
            Recortá 150–200 kcal fuera del perientreno.
          </p>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <Label>Peso actual</Label>
          <p className="mt-1.5 font-display text-3xl font-extrabold leading-none tabular-nums sm:text-4xl">
            {last ? `${fmt(last.weight_kg)} kg` : "—"}
          </p>
        </Card>
        <Card className="p-4">
          <Label>Restante a {fmt(targetKg)} kg</Label>
          <p className="mt-1.5 font-display text-3xl font-extrabold leading-none tabular-nums text-brand-soft sm:text-4xl">
            {last ? `${remaining > 0 ? fmt(remaining) : "0"} kg` : "—"}
          </p>
        </Card>
        <Card className="p-4">
          <Label>Última variación</Label>
          <p
            className={`mt-1.5 font-display text-3xl font-extrabold leading-none tabular-nums sm:text-4xl ${
              lastDelta == null ? "text-muted" : lastDelta <= 0 ? "text-ok" : "text-warn"
            }`}
          >
            {lastDelta == null
              ? "—"
              : `${lastDelta > 0 ? "+" : "−"}${fmt(Math.abs(lastDelta))} kg`}
          </p>
        </Card>
        <Card className="p-4">
          <Label>Ritmo objetivo</Label>
          <p className="mt-1.5 font-display text-3xl font-extrabold leading-none tabular-nums sm:text-4xl">
            {fmt(nutrition.weekly_goal_kg)} kg/sem
          </p>
        </Card>
      </div>

      {/* Form */}
      <Card as="form" onSubmit={handleSubmit} className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[130px_190px_155px_1fr_auto] lg:items-end">
          <div>
            <Label>Peso</Label>
            <Field
              className="mt-1"
              type="number"
              step="0.1"
              inputMode="decimal"
              required
              placeholder="87.5"
              value={weightKg}
              onChange={setWeightKg}
              suffix="kg"
              inputClass="tabular-nums font-semibold"
            />
          </div>
          <div>
            <Label>Semana</Label>
            <DarkSelect
              className="mt-1"
              value={weekN}
              options={weekOptions}
              onChange={(v) => setWeekN(Number(v))}
            />
          </div>
          <div>
            <Label>Fecha</Label>
            <Field className="mt-1" type="date" value={date} onChange={setDate} />
          </div>
          <div>
            <Label>Nota</Label>
            <Field className="mt-1" value={notes} onChange={setNotes} placeholder="En ayunas" />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-5 text-sm font-semibold hover:bg-brand/90 sm:col-span-2 lg:col-span-1"
          >
            <Plus size={16} /> Registrar
          </button>
        </div>
      </Card>

      {/* Curva + Historial */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-4 sm:p-5 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
              Tendencia
            </h2>
            <Label>{weights.length} reg</Label>
          </div>
          <WeightChart entries={weights.slice(-12)} targetKg={targetKg} />
        </Card>

        <Card className="p-4 sm:p-5 lg:col-span-5">
          <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
            Historial
          </h2>
          {weights.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Sin registros.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {[...weights].reverse().map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <span className="font-display text-xl font-bold tabular-nums">
                      {fmt(e.weight_kg)} kg
                    </span>
                    <span className="ml-2 text-xs text-muted">
                      {e.week_n != null ? `S${e.week_n} · ` : ""}
                      {e.recorded_at}
                      {e.notes ? ` · ${e.notes}` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Eliminar"
                    onClick={() => deleteWeight(e.id)}
                    className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-bg text-muted hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}