import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  DEFAULT_DUAL_2_TO_1,
  parseDayRoutine,
  parseRestSeconds,
  reapplyDayEquivalents,
  resolveAccessoryMeta,
} from "../lib/parser.js";
import { fmt, isBasicExercise, uid, useTraining } from "../lib/store.jsx";
import { Card, DarkSelect, Dot, Field, Label, Modal, Toggle, cx } from "../components/ui.jsx";

const hasBlocks = (d) => (d?.blocks ?? []).some((b) => (b.exercises ?? []).length > 0);

function ExerciseModal({ open, initial, basics, calcEquivalentLoad, onClose, onSave }) {
  const initialIsBasic = isBasicExercise(initial);
  const [form, setForm] = useState(
    initial
      ? {
          ...initial,
          type: initialIsBasic ? "basico_tm" : "accesorio_equivalente",
          basic_id: initialIsBasic ? initial.basic_id ?? basics[0]?.id ?? null : null,
          ref_basic_id: initialIsBasic ? null : initial.ref_basic_id ?? null,
          eq_factor: initialIsBasic ? "" : initial.eq_factor ?? "",
          per_side: Boolean(initial.per_side),
          pulley_2_1: Boolean(initial.pulley_2_1),
        }
      : {
          id: uid("ex"),
          name: "",
          type: "accesorio_equivalente",
          basic_id: null,
          ref_basic_id: null,
          eq_factor: "",
          per_side: false,
          pulley_2_1: false,
          sets: 3,
          reps: "10-12",
          rest: "90 s",
          rest_sec: 90,
          rir: "1-2",
          tag: "",
          note: "",
        }
  );

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isBasic = form.type === "basico_tm";

  const basicOptions = useMemo(
    () =>
      basics.map((b) => ({
        value: b.id,
        label: b.name,
        sub: `${b.muscle_group}${b.training_max > 0 ? ` · TM ${fmt(b.training_max)} kg` : ""}`,
      })),
    [basics]
  );

  const refOptions = useMemo(
    () => [{ value: "", label: "Sin estimación automática (solo RIR)" }, ...basicOptions],
    [basicOptions]
  );

  const previewEstKg =
    !isBasic && form.ref_basic_id && Number(form.eq_factor) > 0
      ? calcEquivalentLoad(form.ref_basic_id, Number(form.eq_factor), undefined, form.pulley_2_1)
      : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const factorNum = Number(String(form.eq_factor).replace(",", "."));
    const hasEstimate = !isBasic && Boolean(form.ref_basic_id) && factorNum > 0;

    onSave({
      id: form.id,
      name: form.name.trim(),
      type: form.type,
      basic_id: isBasic ? form.basic_id ?? basics[0]?.id ?? null : null,
      ref_basic_id: hasEstimate ? form.ref_basic_id : null,
      eq_factor: hasEstimate ? factorNum : null,
      manual_rir: !isBasic && !hasEstimate,
      per_side: !isBasic && Boolean(form.per_side),
      pulley_2_1: !isBasic && Boolean(form.pulley_2_1),
      sets: Math.max(1, Number(form.sets) || 1),
      reps: String(form.reps || "10-12").trim(),
      rest: String(form.rest || "—").trim(),
      rest_sec: parseRestSeconds(form.rest),
      rir: String(form.rir || "1-2").trim(),
      tag: String(form.tag || "").trim(),
      note: String(form.note || "").trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.name ? "Editar ejercicio" : "Nuevo ejercicio"}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line bg-bg px-4 text-sm font-medium text-muted hover:text-fg"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="ex-editor-form"
            className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold hover:bg-brand/90"
          >
            Aplicar
          </button>
        </>
      }
    >
      <form id="ex-editor-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex rounded-xl border border-line bg-bg p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() =>
              set({
                type: "basico_tm",
                basic_id: form.basic_id ?? basics[0]?.id ?? null,
              })
            }
            className={cx(
              "flex-1 rounded-lg py-2 transition-colors",
              isBasic ? "bg-brand text-fg" : "text-muted hover:text-fg"
            )}
          >
            Básico (% TM semanal)
          </button>
          <button
            type="button"
            onClick={() => set({ type: "accesorio_equivalente" })}
            className={cx(
              "flex-1 rounded-lg py-2 transition-colors",
              !isBasic ? "bg-brand text-fg" : "text-muted hover:text-fg"
            )}
          >
            Accesorio (Factor + Historial)
          </button>
        </div>

        <div>
          <Label>Nombre *</Label>
          <Field
            className="mt-1.5"
            required
            placeholder="Ej: Press inclinado en Smith (30°)"
            value={form.name}
            onChange={(v) => set({ name: v })}
          />
        </div>

        {isBasic ? (
          <div>
            <Label>Básico principal vinculado</Label>
            <DarkSelect
              className="mt-1.5"
              value={form.basic_id ?? basics[0]?.id ?? ""}
              options={basicOptions}
              onChange={(val) => {
                const basic = basics.find((b) => b.id === val);
                set({ basic_id: val, name: !form.name && basic ? basic.name : form.name });
              }}
            />
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-line bg-bg p-3.5">
            <div className="grid gap-3 sm:grid-cols-[1fr_115px]">
              <div>
                <Label>TM de referencia (Sem 1)</Label>
                <DarkSelect
                  className="mt-1.5"
                  value={form.ref_basic_id ?? ""}
                  options={refOptions}
                  onChange={(val) => set({ ref_basic_id: val || null })}
                />
              </div>
              <div>
                <Label>Factor</Label>
                <Field
                  className="mt-1.5"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.60"
                  value={form.eq_factor ?? ""}
                  onChange={(v) => set({ eq_factor: v })}
                  inputClass="tabular-nums font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <Toggle
                    checked={Boolean(form.per_side)}
                    onChange={(per_side) => set({ per_side })}
                    label="Peso por lado"
                  />
                  <span className="text-xs text-muted">Por lado (c/u)</span>
                </div>

                <div className="flex items-center gap-2">
                  <Toggle
                    checked={Boolean(form.pulley_2_1)}
                    onChange={(pulley_2_1) => set({ pulley_2_1 })}
                    label="Polea 2:1"
                  />
                  <span className="text-xs text-muted">Polea 2:1 (×2)</span>
                </div>
              </div>

              {previewEstKg > 0 && (
                <span className="text-xs font-semibold tabular-nums text-brand-soft">
                  Est. Sem 1: ~{fmt(previewEstKg)} kg{form.per_side ? " c/u" : ""}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <Label>Series</Label>
            <Field className="mt-1.5" type="number" value={form.sets} onChange={(v) => set({ sets: v })} />
          </div>
          <div>
            <Label>Reps</Label>
            <Field className="mt-1.5" value={form.reps} onChange={(v) => set({ reps: v })} placeholder="10-12" />
          </div>
          <div>
            <Label>Descanso</Label>
            <Field className="mt-1.5" value={form.rest} onChange={(v) => set({ rest: v })} placeholder="120 s" />
          </div>
          <div>
            <Label>RIR</Label>
            <Field className="mt-1.5" value={form.rir} onChange={(v) => set({ rir: v })} placeholder="1-2" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Etiqueta (opcional)</Label>
            <Field className="mt-1.5" value={form.tag} onChange={(v) => set({ tag: v })} placeholder="Superserie" />
          </div>
          <div>
            <Label>Nota breve (opcional)</Label>
            <Field className="mt-1.5" value={form.note} onChange={(v) => set({ note: v })} placeholder="Agarre neutro" />
          </div>
        </div>
      </form>
    </Modal>
  );
}

function PasteRoutineModal({
  open,
  dayName,
  hasExistingBlocks,
  dual2to1,
  onDual2to1Change,
  calcEquivalentLoad,
  onClose,
  onApply,
}) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState("replace");

  const parsed = useMemo(
    () => parseDayRoutine(text, { defaultDual2to1: dual2to1 }),
    [text, dual2to1]
  );
  const exCount = parsed.blocks.reduce((acc, b) => acc + b.exercises.length, 0);

  const handleConfirm = () => {
    if (parsed.blocks.length === 0) return;
    onApply(parsed, mode);
    setText("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Pegar rutina · ${dayName}`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line bg-bg px-4 text-sm font-medium text-muted hover:text-fg"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={parsed.blocks.length === 0}
            onClick={handleConfirm}
            className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold hover:bg-brand/90 disabled:opacity-40"
          >
            Importar ({parsed.blocks.length} blq · {exCount} ej)
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <textarea
          rows={9}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            "Lunes: Empuje A (80 min)\n1. Pectoral — 25 min\nPrioridad: ...\nPress de banca plano con barra | 4 × 8 | 70% TM | 150 s | 2\nPress inclinado en Smith (30°) | 3 × 8-10 | RIR 2 | 120 s | 2"
          }
          className="w-full rounded-xl border border-line bg-bg p-3 text-xs leading-relaxed text-fg outline-none focus:border-brand-soft"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <Toggle
              checked={dual2to1}
              onChange={onDual2to1Change}
              label="Activar poleas dobles 2:1"
            />
            <span className="text-xs font-medium text-fg">
              Torres / cruces dobles 2:1 (×2 en pila)
            </span>
          </div>
        </div>

        {hasExistingBlocks && (
          <div className="flex rounded-xl border border-line bg-bg p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("replace")}
              className={cx(
                "flex-1 rounded-lg py-1.5",
                mode === "replace" ? "bg-surface-2 text-brand-soft" : "text-muted"
              )}
            >
              Reemplazar bloques actuales
            </button>
            <button
              type="button"
              onClick={() => setMode("append")}
              className={cx(
                "flex-1 rounded-lg py-1.5",
                mode === "append" ? "bg-surface-2 text-brand-soft" : "text-muted"
              )}
            >
              Agregar al final
            </button>
          </div>
        )}

        {parsed.blocks.length > 0 && (
          <div className="space-y-2 rounded-xl border border-line bg-bg p-3 text-xs">
            <div className="flex items-center justify-between text-muted">
              <span className="font-semibold text-fg">
                Vista previa {parsed.title ? `· ${parsed.title}` : ""}
              </span>
              {parsed.duration_min > 0 && <span>{parsed.duration_min} min</span>}
            </div>
            {parsed.blocks.map((b, idx) => (
              <div key={b.id} className="border-t border-line pt-2">
                <p className="font-semibold text-brand-soft">
                  {idx + 1}. {b.name} {b.duration_min ? `(${b.duration_min} min)` : ""}
                </p>
                <ul className="mt-1 space-y-1 text-muted">
                  {b.exercises.map((ex) => {
                    const estKg =
                      ex.type === "accesorio_equivalente" && ex.ref_basic_id && ex.eq_factor
                        ? calcEquivalentLoad(ex.ref_basic_id, ex.eq_factor, undefined, ex.pulley_2_1)
                        : 0;
                    return (
                      <li key={ex.id} className="flex items-center justify-between gap-2">
                        <span className="truncate text-fg/90">
                          {ex.name}
                          {ex.type === "basico_tm" && (
                            <span className="ml-1.5 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold text-fg">
                              TM
                            </span>
                          )}
                          {ex.eq_factor && (
                            <span className="ml-1.5 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-brand-soft">
                              ×{fmt(ex.eq_factor, 2)}
                              {ex.pulley_2_1 ? " · 2:1" : ""}
                              {estKg > 0 ? ` (~${fmt(estKg)} kg${ex.per_side ? " c/u" : ""})` : ""}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {ex.sets}×{ex.reps} · {ex.rest}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function Constructor() {
  const { days, basics, calcEquivalentLoad, saveDay } = useTraining();
  const [dayId, setDayId] = useState("lun");
  const [draft, setDraft] = useState(() => days.find((d) => d.day_id === "lun") ?? days[0]);
  const [dirty, setDirty] = useState(false);
  const [dual2to1, setDual2to1] = useState(DEFAULT_DUAL_2_TO_1);

  const [editingEx, setEditingEx] = useState(null);
  const [pasteOpen, setPasteOpen] = useState(false);

  const storeDay = useMemo(
    () => days.find((d) => d.day_id === dayId) ?? days[0],
    [days, dayId]
  );

  useEffect(() => {
    setDraft(structuredClone(storeDay));
    setDirty(false);
  }, [storeDay]);

  const patchDraft = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const patchBlock = (blockId, patch) => {
    patchDraft({
      blocks: draft.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const addBlock = () => {
    patchDraft({
      blocks: [
        ...draft.blocks,
        { id: uid("blk"), name: "Nuevo bloque", duration_min: 20, priority: "", exercises: [] },
      ],
    });
  };

  const removeBlock = (blockId) => {
    patchDraft({ blocks: draft.blocks.filter((b) => b.id !== blockId) });
  };

  const upsertExercise = (blockId, ex, isNew) => {
    patchDraft({
      blocks: draft.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const exercises = isNew
          ? [...b.exercises, ex]
          : b.exercises.map((item) => (item.id === ex.id ? ex : item));
        return { ...b, exercises };
      }),
    });
  };

  const removeExercise = (blockId, exId) => {
    patchDraft({
      blocks: draft.blocks.map((b) =>
        b.id === blockId ? { ...b, exercises: b.exercises.filter((e) => e.id !== exId) } : b
      ),
    });
  };

  const moveExercise = (blockId, idx, dir) => {
    patchDraft({
      blocks: draft.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const nextIdx = idx + dir;
        if (nextIdx < 0 || nextIdx >= b.exercises.length) return b;
        const copy = [...b.exercises];
        [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
        return { ...b, exercises: copy };
      }),
    });
  };

  const handlePasteApply = (parsed, mode) => {
    const blocks = mode === "append" ? [...draft.blocks, ...parsed.blocks] : parsed.blocks;
    const totalMin =
      parsed.duration_min || blocks.reduce((acc, b) => acc + (Number(b.duration_min) || 0), 0);
    patchDraft({
      title: parsed.title || draft.title,
      duration_min: totalMin || draft.duration_min,
      blocks,
    });
  };

  const handleRecalculate = () => {
    if (!draft.blocks.length) return;
    patchDraft({
      blocks: reapplyDayEquivalents(draft.blocks, { defaultDual2to1: dual2to1 }),
    });
  };

  const handleSave = async () => {
    const ok = await saveDay(draft);
    if (ok) setDirty(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Label>Plantilla base · 8 semanas</Label>
          <h1 className="mt-0.5 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Plantilla semanal
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {draft.blocks.length > 0 && (
            <button
              type="button"
              onClick={handleRecalculate}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-muted hover:border-brand-soft hover:text-fg"
            >
              <RefreshCw size={15} />
              Recalcular factores
            </button>
          )}
          <button
            type="button"
            onClick={() => setPasteOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:border-brand-soft"
          >
            <ClipboardPaste size={16} className="text-brand-soft" />
            Pegar rutina
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={cx(
              "h-11 rounded-xl px-5 text-sm font-semibold transition-colors",
              dirty
                ? "bg-brand text-fg hover:bg-brand/90"
                : "border border-line bg-surface-2 text-muted hover:text-fg"
            )}
          >
            {dirty ? `Guardar ${draft.name}` : "Guardado"}
          </button>
        </div>
      </div>

      {/* Días */}
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
        {days.map((d) => {
          const on = d.day_id === dayId;
          const active = hasBlocks(d);
          return (
            <button
              key={d.day_id}
              type="button"
              onClick={() => setDayId(d.day_id)}
              className={cx(
                "flex h-14 flex-col justify-center gap-1 rounded-xl border px-2.5 text-left transition-colors",
                on
                  ? "border-brand bg-brand text-fg"
                  : "border-line bg-surface text-muted hover:bg-surface-2 hover:text-fg"
              )}
            >
              <span className="font-display text-lg font-bold uppercase leading-none">
                {d.label}
              </span>
              <span className="flex items-center gap-1 text-[11px]">
                {on ? <span className="size-1.5 rounded-full bg-fg" /> : <Dot tone={active ? "brand" : "muted"} />}
                <span className="truncate">
                  {d.blocks.length ? `${d.blocks.length} blq` : "Libre"}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Datos del día */}
      <Card className="grid gap-4 p-4 sm:grid-cols-[1fr_140px] sm:p-5">
        <div>
          <Label>Enfoque de {draft.name}</Label>
          <Field
            className="mt-1.5"
            value={draft.title}
            onChange={(v) => patchDraft({ title: v })}
            placeholder="Ej: Empuje A"
          />
        </div>
        <div>
          <Label>Duración</Label>
          <Field
            className="mt-1.5"
            type="number"
            value={draft.duration_min || ""}
            onChange={(v) => patchDraft({ duration_min: Number(v) || 0 })}
            suffix="min"
            inputClass="tabular-nums"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <Toggle
              checked={dual2to1}
              onChange={setDual2to1}
              label="Torres dobles 2:1"
            />
            <span className="text-xs font-medium text-muted">
              Torres / cruces dobles 2:1 (×2 al pegar o recalcular)
            </span>
          </div>
        </div>
      </Card>

      {/* Bloques */}
      <div className="space-y-4">
        {draft.blocks.map((blk, bIdx) => (
          <Card key={blk.id} className="space-y-4 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
              <div>
                <Label>Bloque {bIdx + 1}</Label>
                <Field
                  className="mt-1.5"
                  value={blk.name}
                  onChange={(v) => patchBlock(blk.id, { name: v })}
                  placeholder="Ej: Pectoral"
                />
              </div>
              <div>
                <Label>Minutos</Label>
                <Field
                  className="mt-1.5"
                  type="number"
                  value={blk.duration_min || ""}
                  onChange={(v) => patchBlock(blk.id, { duration_min: Number(v) || 0 })}
                  suffix="min"
                />
              </div>
              <button
                type="button"
                onClick={() => removeBlock(blk.id)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-3.5 text-sm text-muted hover:text-danger"
              >
                <Trash2 size={15} /> Quitar
              </button>
            </div>

            <div>
              <Label>Prioridad biomecánica (opcional)</Label>
              <Field
                className="mt-1.5"
                value={blk.priority || ""}
                onChange={(v) => patchBlock(blk.id, { priority: v })}
                placeholder="Criterio técnico o sector del gimnasio"
              />
            </div>

            <ul className="space-y-2">
              {blk.exercises.map((rawEx, idx) => {
                const ex = resolveAccessoryMeta(rawEx, blk.name);
                const basic = isBasicExercise(ex);
                const estKg =
                  !basic && ex.ref_basic_id && ex.eq_factor
                    ? calcEquivalentLoad(ex.ref_basic_id, ex.eq_factor, undefined, ex.pulley_2_1)
                    : 0;

                return (
                  <li
                    key={ex.id}
                    className="flex items-center gap-2.5 rounded-xl border border-line bg-bg px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {basic && (
                          <span className="rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold uppercase text-fg">
                            TM
                          </span>
                        )}
                        <span className="truncate text-sm font-semibold">{ex.name}</span>
                        {ex.pulley_2_1 && (
                          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-ok">
                            2:1
                          </span>
                        )}
                        {ex.tag && (
                          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-soft">
                            {ex.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        {ex.sets} × {ex.reps} · RIR {ex.rir} · Desc {ex.rest}
                        {!basic && ex.eq_factor && (
                          <span className="text-brand-soft">
                            {" "}
                            · ×{fmt(ex.eq_factor, 2)}
                            {estKg > 0 ? ` (~${fmt(estKg)} kg${ex.per_side ? " c/u" : ""})` : ""}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label="Subir"
                        disabled={idx === 0}
                        onClick={() => moveExercise(blk.id, idx, -1)}
                        className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-fg disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Bajar"
                        disabled={idx === blk.exercises.length - 1}
                        onClick={() => moveExercise(blk.id, idx, 1)}
                        className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-fg disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Editar"
                        onClick={() => setEditingEx({ blockId: blk.id, ex, isNew: false })}
                        className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-brand-soft"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Eliminar"
                        onClick={() => removeExercise(blk.id, ex.id)}
                        className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted hover:text-danger"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() =>
                setEditingEx({
                  blockId: blk.id,
                  isNew: true,
                  ex: {
                    id: uid("ex"),
                    name: "",
                    type: "accesorio_equivalente",
                    basic_id: null,
                    ref_basic_id: null,
                    eq_factor: "",
                    per_side: false,
                    pulley_2_1: false,
                    sets: 3,
                    reps: "10-12",
                    rest: "90 s",
                    rest_sec: 90,
                    rir: "1-2",
                    tag: "",
                    note: "",
                  },
                })
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-dashed border-brand/60 px-3.5 text-xs font-semibold text-brand-soft hover:border-brand-soft"
            >
              <Plus size={15} /> Agregar ejercicio
            </button>
          </Card>
        ))}

        <button
          type="button"
          onClick={addBlock}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface text-sm font-semibold text-brand-soft hover:border-brand-soft"
        >
          <Plus size={17} /> Nuevo bloque
        </button>
      </div>

      <ExerciseModal
        key={editingEx?.ex?.id ?? "closed"}
        open={Boolean(editingEx)}
        initial={editingEx?.ex}
        basics={basics}
        calcEquivalentLoad={calcEquivalentLoad}
        onClose={() => setEditingEx(null)}
        onSave={(saved) => editingEx && upsertExercise(editingEx.blockId, saved, editingEx.isNew)}
      />

      <PasteRoutineModal
        open={pasteOpen}
        dayName={draft.name}
        hasExistingBlocks={draft.blocks.length > 0}
        dual2to1={dual2to1}
        onDual2to1Change={setDual2to1}
        calcEquivalentLoad={calcEquivalentLoad}
        onClose={() => setPasteOpen(false)}
        onApply={handlePasteApply}
      />
    </div>
  );
}