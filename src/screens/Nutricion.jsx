import { useEffect, useState } from "react";
import { Droplets, Flame, Target } from "lucide-react";
import { fmt, useTraining } from "../lib/store.jsx";
import { Card, CheckBox, Field, Label } from "../components/ui.jsx";

const HABITS = [
  { id: "prot", label: "Proteína diaria cumplida" },
  { id: "carbs", label: "Carbohidratos perientreno" },
  { id: "water", label: "Hidratación objetivo" },
  { id: "sleep", label: "Descanso 7–8 h" },
];

export default function Nutricion() {
  const { nutrition, saveNutrition, weights } = useTraining();
  const [draft, setDraft] = useState(nutrition);

  useEffect(() => {
    setDraft(nutrition);
  }, [nutrition]);

  const refWeight = Number(weights.at(-1)?.weight_kg ?? draft.start_weight_kg ?? 88);
  const protMin = Math.round(refWeight * Number(draft.protein_min_g_kg || 1.8));
  const protMax = Math.round(refWeight * Number(draft.protein_max_g_kg || 2.2));

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayChecks = nutrition.daily_checks?.[todayKey] ?? {};
  const doneCount = HABITS.filter((h) => Boolean(todayChecks[h.id])).length;

  const toggleHabit = (id) => {
    const nextDay = { ...todayChecks, [id]: !todayChecks[id] };
    saveNutrition(
      { daily_checks: { ...(nutrition.daily_checks ?? {}), [todayKey]: nextDay } },
      true
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Label>Base {fmt(refWeight)} kg</Label>
          <h1 className="mt-0.5 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Nutrición
          </h1>
        </div>
        <button
          type="button"
          onClick={() => saveNutrition(draft)}
          className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold hover:bg-brand/90"
        >
          Guardar metas
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <Label className="flex items-center gap-1.5">
            <Target size={13} className="text-brand-soft" /> Proteína
          </Label>
          <p className="mt-1.5 font-display text-4xl font-extrabold leading-none tabular-nums text-brand-soft">
            {protMin}–{protMax} g
          </p>
          <p className="mt-1 text-xs tabular-nums text-muted">
            {fmt(draft.protein_min_g_kg)}–{fmt(draft.protein_max_g_kg)} g/kg
          </p>
        </Card>
        <Card className="p-4">
          <Label className="flex items-center gap-1.5">
            <Flame size={13} className="text-warn" /> Calorías
          </Label>
          <p className="mt-1.5 font-display text-4xl font-extrabold leading-none tabular-nums">
            {draft.calories_target} kcal
          </p>
          <p className="mt-1 text-xs tabular-nums text-muted">
            Meta: {fmt(draft.target_weight_kg)} kg
          </p>
        </Card>
        <Card className="p-4">
          <Label className="flex items-center gap-1.5">
            <Droplets size={13} className="text-ok" /> Agua
          </Label>
          <p className="mt-1.5 font-display text-4xl font-extrabold leading-none tabular-nums text-ok">
            {fmt(draft.water_liters)} L
          </p>
          <p className="mt-1 text-xs text-muted">Por día</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Checklist */}
        <Card className="p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
              Hoy · {doneCount}/{HABITS.length}
            </h2>
            <Label>{todayKey}</Label>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {HABITS.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-3">
                <span className="text-sm font-medium">{h.label}</span>
                <CheckBox
                  label={h.label}
                  checked={Boolean(todayChecks[h.id])}
                  onChange={() => toggleHabit(h.id)}
                />
              </li>
            ))}
          </ul>
        </Card>

        {/* Configuración */}
        <Card className="space-y-4 p-4 sm:p-5 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
            Parámetros
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <Label>Peso inicial</Label>
              <Field
                className="mt-1"
                type="number"
                step="0.1"
                value={draft.start_weight_kg}
                onChange={(v) => setDraft({ ...draft, start_weight_kg: Number(v) || 0 })}
                suffix="kg"
              />
            </div>
            <div>
              <Label>Meta peso</Label>
              <Field
                className="mt-1"
                type="number"
                step="0.1"
                value={draft.target_weight_kg}
                onChange={(v) => setDraft({ ...draft, target_weight_kg: Number(v) || 0 })}
                suffix="kg"
              />
            </div>
            <div>
              <Label>Calorías</Label>
              <Field
                className="mt-1"
                type="number"
                value={draft.calories_target}
                onChange={(v) => setDraft({ ...draft, calories_target: Number(v) || 0 })}
                suffix="kcal"
              />
            </div>
            <div>
              <Label>Prot mín</Label>
              <Field
                className="mt-1"
                type="number"
                step="0.1"
                value={draft.protein_min_g_kg}
                onChange={(v) => setDraft({ ...draft, protein_min_g_kg: Number(v) || 0 })}
                suffix="g/kg"
              />
            </div>
            <div>
              <Label>Prot máx</Label>
              <Field
                className="mt-1"
                type="number"
                step="0.1"
                value={draft.protein_max_g_kg}
                onChange={(v) => setDraft({ ...draft, protein_max_g_kg: Number(v) || 0 })}
                suffix="g/kg"
              />
            </div>
            <div>
              <Label>Agua</Label>
              <Field
                className="mt-1"
                type="number"
                step="0.1"
                value={draft.water_liters}
                onChange={(v) => setDraft({ ...draft, water_liters: Number(v) || 0 })}
                suffix="L"
              />
            </div>
          </div>

          <div>
            <Label>Carbohidratos perientreno</Label>
            <textarea
              rows={2}
              value={draft.carbs_note}
              onChange={(e) => setDraft({ ...draft, carbs_note: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-sm text-fg outline-none focus:border-brand-soft"
            />
          </div>

          <div>
            <Label>Regla de ajuste</Label>
            <textarea
              rows={2}
              value={draft.deficit_note}
              onChange={(e) => setDraft({ ...draft, deficit_note: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-sm text-fg outline-none focus:border-brand-soft"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}