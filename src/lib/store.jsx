import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "./supabase.js";

/* ---------- Cálculos ---------- */
export const epley1RM = (weight, reps) => {
  const w = Number(weight || 0);
  const r = Number(reps || 0);
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return Math.round(w * 10) / 10;
  return Math.round(w * (1 + r / 30) * 10) / 10;
};

export const calcTM = (weight, reps) => {
  const rm = epley1RM(weight, reps);
  return rm > 0 ? Math.round(rm * 0.9 * 10) / 10 : 0;
};

export const roundTo = (n, step = 2.5) => {
  const val = Number(n);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val / step) * step;
};

export const fmt = (n, maxDecimals = 1) => {
  const val = Number(n ?? 0);
  return val.toLocaleString("es-AR", {
    minimumFractionDigits: val % 1 === 0 ? 0 : maxDecimals,
    maximumFractionDigits: maxDecimals,
  });
};

export const uid = (prefix = "id") =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `${prefix}-${crypto.randomUUID().slice(0, 8)}`
    : `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const isBasicExercise = (ex) =>
  ex?.type === "basico_tm" || (!ex?.type && Boolean(ex?.basic_id));

/* ---------- Fechas del ciclo (hora local, sin desfasaje UTC) ---------- */
export function parseLocalDate(iso) {
  if (!iso || typeof iso !== "string") return null;
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

const fmtShortDate = (dt) =>
  new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" })
    .format(dt)
    .replace(".", "");

export function getWeekRangeLabel(startIso, weekN) {
  const start = parseLocalDate(startIso);
  if (!start) return "";
  const from = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (weekN - 1) * 7);
  const to = new Date(start.getFullYear(), start.getMonth(), start.getDate() + weekN * 7 - 1);
  return `${fmtShortDate(from)} – ${fmtShortDate(to)}`;
}

export function getCycleStatus(startIso) {
  const start = parseLocalDate(startIso);
  if (!start) {
    return { currentWeek: 1, status: "active", daysUntil: 0, startLabel: "", endLabel: "" };
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today - start) / 86400000);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 55);

  const startLabel = fmtShortDate(start);
  const endLabel = fmtShortDate(end);

  if (diffDays < 0) {
    return {
      currentWeek: 1,
      status: "upcoming",
      daysUntil: Math.abs(diffDays),
      startLabel,
      endLabel,
    };
  }
  if (diffDays >= 56) {
    return { currentWeek: 8, status: "finished", daysUntil: 0, startLabel, endLabel };
  }
  return {
    currentWeek: Math.floor(diffDays / 7) + 1,
    status: "active",
    daysUntil: 0,
    startLabel,
    endLabel,
  };
}

/* ---------- Defaults ---------- */
export const DEFAULT_BASICS = [
  { id: "bench", name: "Press de banca plano con barra", muscle_group: "Pectoral", test_weight: 0, test_reps: 0, estimated_1rm: 0, training_max: 0, sort_order: 1 },
  { id: "row", name: "Remo T con pecho apoyado", muscle_group: "Espalda", test_weight: 0, test_reps: 0, estimated_1rm: 0, training_max: 0, sort_order: 2 },
  { id: "squat", name: "Sentadilla libre con barra", muscle_group: "Cuádriceps", test_weight: 0, test_reps: 0, estimated_1rm: 0, training_max: 0, sort_order: 3 },
  { id: "rdl", name: "Peso muerto rumano con barra", muscle_group: "Isquiosurales", test_weight: 0, test_reps: 0, estimated_1rm: 0, training_max: 0, sort_order: 4 },
];

export const DEFAULT_WEEKS = [
  { n: 1, phase: "Acumulación", tm_pct: 70, sets: 4, reps: "8", rir: "2", run_days: 3, run_minutes: 30, deload: false },
  { n: 2, phase: "Acumulación", tm_pct: 75, sets: 4, reps: "6-7", rir: "2", run_days: 3, run_minutes: 35, deload: false },
  { n: 3, phase: "Acumulación", tm_pct: 80, sets: 4, reps: "5-6", rir: "1-2", run_days: 4, run_minutes: 35, deload: false },
  { n: 4, phase: "Descarga", tm_pct: 60, sets: 3, reps: "6", rir: "3-4", run_days: 3, run_minutes: 25, deload: true },
  { n: 5, phase: "Intensificación", tm_pct: 77.5, sets: 4, reps: "6", rir: "2", run_days: 4, run_minutes: 35, deload: false },
  { n: 6, phase: "Intensificación", tm_pct: 82.5, sets: 4, reps: "5", rir: "1-2", run_days: 4, run_minutes: 40, deload: false },
  { n: 7, phase: "Intensificación", tm_pct: 87.5, sets: 4, reps: "3-4", rir: "1", run_days: 4, run_minutes: 40, deload: false },
  { n: 8, phase: "Cierre", tm_pct: 90, sets: 3, reps: "3", rir: "1", run_days: 3, run_minutes: 30, deload: false },
];

export const DEFAULT_DAYS = [
  { day_id: "lun", short_label: "L", label: "Lun", name: "Lunes", title: "Empuje A", duration_min: 80, has_z2: false, z2_min: null, blocks: [], sort_order: 1 },
  { day_id: "mar", short_label: "M", label: "Mar", name: "Martes", title: "Tirón A", duration_min: 80, has_z2: false, z2_min: null, blocks: [], sort_order: 2 },
  { day_id: "mie", short_label: "X", label: "Mié", name: "Miércoles", title: "Pierna A", duration_min: 85, has_z2: false, z2_min: null, blocks: [], sort_order: 3 },
  { day_id: "jue", short_label: "J", label: "Jue", name: "Jueves", title: "Recuperación", duration_min: 0, has_z2: false, z2_min: null, blocks: [], sort_order: 4 },
  { day_id: "vie", short_label: "V", label: "Vie", name: "Viernes", title: "Torso B", duration_min: 85, has_z2: false, z2_min: null, blocks: [], sort_order: 5 },
  { day_id: "sab", short_label: "S", label: "Sáb", name: "Sábado", title: "Pierna B + Brazos", duration_min: 90, has_z2: false, z2_min: null, blocks: [], sort_order: 6 },
  { day_id: "dom", short_label: "D", label: "Dom", name: "Domingo", title: "Descanso total", duration_min: 0, has_z2: false, z2_min: null, blocks: [], sort_order: 7 },
];

export const DEFAULT_NUTRITION = {
  id: 1,
  cycle_start_date: "2027-01-04",
  start_weight_kg: 88,
  target_weight_kg: 82,
  weekly_goal_kg: -0.5,
  plate_step: 2.5,
  calories_target: 2200,
  protein_min_g_kg: 1.8,
  protein_max_g_kg: 2.2,
  carbs_note: "Concentrá la mayor parte alrededor del gimnasio y en la cena posterior al trote.",
  deficit_note: "Si en Semana 3 o 6 bajaste menos de 0,5 kg respecto a la semana anterior, recortá 150–200 kcal.",
  water_liters: 3.0,
  daily_checks: {},
};

const CACHE_KEY = "gym-tracker:v4";
const Ctx = createContext(null);

function readCache() {
  try {
    localStorage.removeItem("gym-tracker:v2");
    localStorage.removeItem("gym-tracker:v3");
    localStorage.removeItem("gym-tracker:exercise-catalog:v2");
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  } catch {
    return null;
  }
}

export const dayKind = (d) => {
  const hasEx = (d?.blocks ?? []).some((b) => (b.exercises ?? []).length > 0);
  if (hasEx) return "fuerza";
  if (d?.has_z2) return "trote";
  return "descanso";
};

export function TrainingProvider({ children }) {
  const cached = useMemo(readCache, []);
  const [basics, setBasics] = useState(cached?.basics ?? DEFAULT_BASICS);
  const [weeks, setWeeks] = useState(cached?.weeks ?? DEFAULT_WEEKS);
  const [days, setDays] = useState(cached?.days ?? DEFAULT_DAYS);
  const [logs, setLogs] = useState(cached?.logs ?? {});
  const [weights, setWeights] = useState(cached?.weights ?? []);
  const [nutrition, setNutrition] = useState({
    ...DEFAULT_NUTRITION,
    ...(cached?.nutrition ?? {}),
  });

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [syncError, setSyncError] = useState("");
  const [toast, setToast] = useState("");

  const cacheTimer = useRef(null);
  const logsRef = useRef(logs);
  const nutritionRef = useRef(nutrition);

  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  useEffect(() => {
    nutritionRef.current = nutrition;
  }, [nutrition]);

  useEffect(() => {
    clearTimeout(cacheTimer.current);
    cacheTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ basics, weeks, days, logs, weights, nutrition })
        );
      } catch {
        /* cuota llena */
      }
    }, 600);
    return () => clearTimeout(cacheTimer.current);
  }, [basics, weeks, days, logs, weights, nutrition]);

  const showToast = useCallback((msg) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    async function hydrate() {
      try {
        const [bRes, wRes, dRes, lRes, mRes, nRes] = await Promise.all([
          supabase.from("basics_tm").select("*").order("sort_order", { ascending: true }),
          supabase.from("program_weeks").select("*").order("n", { ascending: true }),
          supabase.from("routine_days").select("*").order("sort_order", { ascending: true }),
          supabase.from("session_logs").select("*"),
          supabase.from("body_metrics").select("*").order("recorded_at", { ascending: true }),
          supabase.from("nutrition_config").select("*").eq("id", 1).maybeSingle(),
        ]);

        if (!active) return;

        if (!bRes.error && bRes.data?.length) setBasics(bRes.data);
        if (!wRes.error && wRes.data?.length) setWeeks(wRes.data);
        if (!dRes.error && dRes.data?.length) {
          setDays(
            dRes.data.map((row) => ({
              ...row,
              blocks: Array.isArray(row.blocks) ? row.blocks : [],
            }))
          );
        }
        if (!lRes.error) {
          const map = {};
          for (const r of lRes.data ?? []) {
            map[`${r.week_n}|${r.day_id}|${r.item_key}`] = {
              completed: Boolean(r.completed),
              sets_done: Array.isArray(r.sets_done) ? r.sets_done : [],
              weight_kg: r.weight_kg,
              reps_note: r.reps_note ?? "",
            };
          }
          logsRef.current = map;
          setLogs(map);
        }
        if (!mRes.error) setWeights(mRes.data ?? []);
        if (!nRes.error && nRes.data) {
          const merged = { ...DEFAULT_NUTRITION, ...nRes.data };
          if (!merged.cycle_start_date) {
            merged.cycle_start_date = DEFAULT_NUTRITION.cycle_start_date;
          }
          nutritionRef.current = merged;
          setNutrition(merged);
        }

        const err = [bRes, wRes, dRes, lRes, mRes, nRes].find((r) => r.error)?.error;
        if (err) setSyncError(err.message);
      } catch (e) {
        if (active) setSyncError(e.message || "Error al conectar con Supabase");
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const saveBasic = useCallback(
    async (id, { test_weight, test_reps }) => {
      const w = Math.max(0, Number(test_weight) || 0);
      const r = Math.max(0, parseInt(test_reps, 10) || 0);
      const estimated_1rm = epley1RM(w, r);
      const training_max = calcTM(w, r);

      setBasics((prev) =>
        prev.map((b) =>
          b.id === id ? { ...b, test_weight: w, test_reps: r, estimated_1rm, training_max } : b
        )
      );

      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from("basics_tm")
          .update({ test_weight: w, test_reps: r, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) {
          setSyncError(error.message);
          return false;
        }
      }
      showToast("Marca guardada");
      return true;
    },
    [showToast]
  );

  const saveWeek = useCallback(
    async (weekObj) => {
      const clean = {
        n: Number(weekObj.n),
        phase: String(weekObj.phase || "").trim(),
        tm_pct: Number(weekObj.tm_pct) || 70,
        sets: Math.max(1, Number(weekObj.sets) || 4),
        reps: String(weekObj.reps || "8"),
        rir: String(weekObj.rir || "2"),
        run_days: Math.max(0, Number(weekObj.run_days) || 0),
        run_minutes: Math.max(0, Number(weekObj.run_minutes) || 0),
        deload: Boolean(weekObj.deload),
      };
      setWeeks((prev) => prev.map((w) => (w.n === clean.n ? clean : w)));
      if (isSupabaseConfigured) {
        const { error } = await supabase.from("program_weeks").upsert(clean, { onConflict: "n" });
        if (error) {
          setSyncError(error.message);
          return false;
        }
      }
      showToast(`Semana ${clean.n} guardada`);
      return true;
    },
    [showToast]
  );

  const saveDay = useCallback(
    async (dayObj) => {
      const clean = {
        day_id: dayObj.day_id,
        short_label: dayObj.short_label,
        label: dayObj.label,
        name: dayObj.name,
        title: String(dayObj.title || "").trim(),
        duration_min: Math.max(0, Number(dayObj.duration_min) || 0),
        has_z2: Boolean(dayObj.has_z2),
        z2_min: dayObj.z2_min === "" || dayObj.z2_min == null ? null : Number(dayObj.z2_min),
        blocks: Array.isArray(dayObj.blocks) ? dayObj.blocks : [],
        sort_order: Number(dayObj.sort_order || 0),
        updated_at: new Date().toISOString(),
      };
      setDays((prev) => prev.map((d) => (d.day_id === clean.day_id ? clean : d)));
      if (isSupabaseConfigured) {
        const { error } = await supabase.from("routine_days").upsert(clean, { onConflict: "day_id" });
        if (error) {
          setSyncError(error.message);
          return false;
        }
      }
      showToast(`${clean.name} guardado`);
      return true;
    },
    [showToast]
  );

  const getLog = useCallback(
    (weekN, dayId, itemKey) =>
      logs[`${weekN}|${dayId}|${itemKey}`] ?? {
        completed: false,
        sets_done: [],
        weight_kg: null,
        reps_note: "",
      },
    [logs]
  );

  const saveLog = useCallback(async (weekN, dayId, itemKey, patch) => {
    const key = `${weekN}|${dayId}|${itemKey}`;
    const cur = logsRef.current[key] ?? {
      completed: false,
      sets_done: [],
      weight_kg: null,
      reps_note: "",
    };
    const merged = { ...cur, ...patch };
    const nextMap = { ...logsRef.current, [key]: merged };
    logsRef.current = nextMap;
    setLogs(nextMap);

    if (isSupabaseConfigured) {
      const { error } = await supabase.from("session_logs").upsert(
        {
          week_n: Number(weekN),
          day_id: dayId,
          item_key: itemKey,
          completed: Boolean(merged.completed),
          sets_done: Array.isArray(merged.sets_done) ? merged.sets_done : [],
          weight_kg:
            merged.weight_kg === "" || merged.weight_kg == null ? null : Number(merged.weight_kg),
          reps_note: String(merged.reps_note ?? ""),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "week_n,day_id,item_key" }
      );
      if (error) setSyncError(error.message);
    }
  }, []);

  const addWeight = useCallback(
    async ({ weight_kg, week_n = null, recorded_at, notes = "" }) => {
      const payload = {
        weight_kg: Number(weight_kg),
        week_n: week_n === "" || week_n == null ? null : Number(week_n),
        recorded_at: recorded_at || new Date().toISOString().slice(0, 10),
        notes: String(notes || "").trim(),
      };
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from("body_metrics")
          .insert(payload)
          .select()
          .single();
        if (error) {
          setSyncError(error.message);
          return false;
        }
        setWeights((prev) =>
          [...prev, data].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
        );
      } else {
        setWeights((prev) =>
          [...prev, { id: uid("bm"), ...payload }].sort((a, b) =>
            a.recorded_at.localeCompare(b.recorded_at)
          )
        );
      }
      showToast("Peso registrado");
      return true;
    },
    [showToast]
  );

  const deleteWeight = useCallback(async (id) => {
    setWeights((prev) => prev.filter((w) => w.id !== id));
    if (isSupabaseConfigured) {
      const { error } = await supabase.from("body_metrics").delete().eq("id", id);
      if (error) setSyncError(error.message);
    }
  }, []);

  const saveNutrition = useCallback(
    async (patch, silent = false) => {
      const next = {
        ...nutritionRef.current,
        ...patch,
        id: 1,
        updated_at: new Date().toISOString(),
      };
      nutritionRef.current = next;
      setNutrition(next);

      if (isSupabaseConfigured) {
        const { error } = await supabase.from("nutrition_config").upsert(next, { onConflict: "id" });
        if (error) {
          setSyncError(error.message);
          return false;
        }
      }
      if (!silent) showToast("Guardado");
      return true;
    },
    [showToast]
  );

  const basicsMap = useMemo(
    () => Object.fromEntries(basics.map((b) => [b.id, b])),
    [basics]
  );

  const cycle = useMemo(
    () => getCycleStatus(nutrition.cycle_start_date),
    [nutrition.cycle_start_date]
  );

  const baseTmPct = useMemo(() => Number(weeks[0]?.tm_pct || 70), [weeks]);

  /* Básicos: TM × (% de la semana) */
  const calcWorkLoad = useCallback(
    (basicId, pct) => {
      const tm = Number(basicsMap[basicId]?.training_max || 0);
      if (!tm || !pct) return 0;
      return roundTo(tm * (Number(pct) / 100), Number(nutrition.plate_step || 2.5));
    },
    [basicsMap, nutrition.plate_step]
  );

  /* Accesorios: TM de referencia × factor × (%TM semana / %TM Semana 1) × (2 si polea 2:1) */
  const calcEquivalentLoad = useCallback(
    (refBasicId, eqFactor, weekPct = baseTmPct, pulley2to1 = false) => {
      const tm = Number(basicsMap[refBasicId]?.training_max || 0);
      const factor = Number(eqFactor || 0);
      if (!tm || !factor) return 0;
      const step = Number(nutrition.plate_step || 2.5);
      const weekRatio = Number(weekPct || baseTmPct) / baseTmPct;
      const pulleyMult = pulley2to1 ? 2 : 1;
      const rounded = roundTo(tm * factor * weekRatio * pulleyMult, step);
      return rounded > 0 ? rounded : step;
    },
    [basicsMap, nutrition.plate_step, baseTmPct]
  );

  const value = useMemo(
    () => ({
      basics,
      basicsMap,
      saveBasic,
      weeks,
      baseTmPct,
      saveWeek,
      days,
      saveDay,
      logs,
      getLog,
      saveLog,
      weights,
      addWeight,
      deleteWeight,
      nutrition,
      saveNutrition,
      cycle,
      calcWorkLoad,
      calcEquivalentLoad,
      loading,
      syncError,
      clearSyncError: () => setSyncError(""),
      toast,
      isSupabaseConfigured,
    }),
    [
      basics,
      basicsMap,
      saveBasic,
      weeks,
      baseTmPct,
      saveWeek,
      days,
      saveDay,
      logs,
      getLog,
      saveLog,
      weights,
      addWeight,
      deleteWeight,
      nutrition,
      saveNutrition,
      cycle,
      calcWorkLoad,
      calcEquivalentLoad,
      loading,
      syncError,
      toast,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTraining = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTraining debe usarse dentro de <TrainingProvider>");
  return v;
};