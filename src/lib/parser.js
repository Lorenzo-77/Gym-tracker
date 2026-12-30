const uid = (prefix = "id") =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `${prefix}-${crypto.randomUUID().slice(0, 8)}`
    : `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

/** Cambiá a true si querés que las torres dobles arranquen siempre marcadas como 2:1 (×2) */
export const DEFAULT_DUAL_2_TO_1 = false;

const BASIC_MATCHERS = [
  { id: "bench", rx: /press\s+(de\s+)?banca\s+plano/i },
  { id: "row", rx: /remo\s*t/i },
  { id: "squat", rx: /sentadilla\s+libre/i },
  { id: "rdl", rx: /peso\s+muerto\s+rumano/i },
];

const DUAL_CABLE_RX =
  /cruzada|cruzados|cruces?\s+en\s+polea|bayesiano|laterales.*polea|unilateral.*polea|p[aá]jaros.*polea|sobre\s+la\s+cabeza.*polea.*(?:unilateral|c\/(?:u|lado|brazo))/i;

/** Tabla base de factores de equivalencia sobre los 4 TM principales (referencia 1:1; específico arriba) */
export const ACCESSORY_EQUIVALENTS = [
  // Referencia: TM Press de Banca (bench)
  { rx: /press\s+(?:de\s+)?pecho.*(?:convergente|m[aá]quina)|press\s+convergente/i, ref: "bench", factor: 0.65, perSide: false },
  { rx: /press\s+inclinado.*smith/i, ref: "bench", factor: 0.6, perSide: false },
  { rx: /press\s+inclinado.*mancuerna/i, ref: "bench", factor: 0.28, perSide: true },
  { rx: /press\s+plano.*mancuerna/i, ref: "bench", factor: 0.3, perSide: true },
  { rx: /fondos\s+lastrados|fondos\s+en\s+paralelas/i, ref: "bench", factor: 0.12, perSide: false },
  { rx: /p[aá]jaros.*polea/i, ref: "bench", factor: 0.08, perSide: true },
  { rx: /p[aá]jaros|peck\s*deck\s+inverso/i, ref: "bench", factor: 0.35, perSide: false },
  { rx: /peck\s*deck|pec\s*deck/i, ref: "bench", factor: 0.45, perSide: false },
  { rx: /cruces?\s+en\s+polea/i, ref: "bench", factor: 0.12, perSide: true },
  { rx: /press\s+militar/i, ref: "bench", factor: 0.5, perSide: false },
  { rx: /elevaciones?\s+laterales.*polea/i, ref: "bench", factor: 0.08, perSide: true },
  { rx: /elevaciones?\s+laterales/i, ref: "bench", factor: 0.11, perSide: true },
  {
    rx: /extensi[oó]n\s+sobre\s+la\s+cabeza.*(?:unilateral|c\/(?:u|lado|brazo))/i,
    ref: "bench",
    factor: 0.1,
    perSide: true,
  },
  { rx: /extensi[oó]n\s+unilateral.*(?:tr[ií]ceps|polea)/i, ref: "bench", factor: 0.08, perSide: true },
  {
    rx: /extensi[oó]n\s+sobre\s+la\s+cabeza|tr[ií]ceps\s+sobre\s+la\s+cabeza|press\s+franc[eé]s/i,
    ref: "bench",
    factor: 0.22,
    perSide: false,
  },
  {
    rx: /extensi[oó]n.*tr[ií]ceps.*cuerda|tr[ií]ceps.*polea.*cuerda/i,
    ref: "bench",
    factor: 0.28,
    perSide: false,
  },
  { rx: /crunch\s+en\s+polea/i, ref: "bench", factor: 0.33, perSide: false },

  // Referencia: TM Remo T (row - solo discos)
  { rx: /jal[oó]n\s+unilateral/i, ref: "row", factor: 0.45, perSide: true },
  { rx: /jal[oó]n\s+al\s+pecho|jal[oó]n\s+neutro/i, ref: "row", factor: 0.95, perSide: false },
  { rx: /remo\s+bajo\s+en\s+polea/i, ref: "row", factor: 0.85, perSide: false },
  { rx: /remo\s+en\s+m[aá]quina/i, ref: "row", factor: 0.9, perSide: false },
  { rx: /pullover\s+en\s+polea/i, ref: "row", factor: 0.4, perSide: false },
  { rx: /face\s*pull/i, ref: "row", factor: 0.28, perSide: false },
  { rx: /encogimientos.*mancuerna/i, ref: "row", factor: 0.45, perSide: true },
  { rx: /encogimientos/i, ref: "row", factor: 0.85, perSide: false },
  { rx: /curl\s+bayesiano/i, ref: "row", factor: 0.16, perSide: true },
  { rx: /curl.*barra\s*z/i, ref: "row", factor: 0.4, perSide: false },
  { rx: /curl\s+martillo.*(?:polea|cuerda)/i, ref: "row", factor: 0.33, perSide: false },
  { rx: /curl\s+martillo.*mancuerna/i, ref: "row", factor: 0.18, perSide: true },
  { rx: /curl\s+martillo/i, ref: "row", factor: 0.33, perSide: false },
  { rx: /curl\s+en\s+polea/i, ref: "row", factor: 0.33, perSide: false },

  // Referencia: TM Sentadilla libre (squat)
  { rx: /prensa\s+inclinada|prensa\s+45/i, ref: "squat", factor: 1.6, perSide: false },
  { rx: /sill[oó]n\s+de\s+cu[aá]driceps|extensi[oó]n\s+de\s+cu[aá]driceps/i, ref: "squat", factor: 0.55, perSide: false },
  { rx: /aductores/i, ref: "squat", factor: 0.45, perSide: false },
  { rx: /abductores/i, ref: "squat", factor: 0.4, perSide: false },
  { rx: /zancadas|estocadas/i, ref: "squat", factor: 0.15, perSide: true },
  { rx: /sentadilla\s+b[uú]lgara/i, ref: "squat", factor: 0.2, perSide: true },
  { rx: /gemelos\s+sentado/i, ref: "squat", factor: 0.45, perSide: false },
  { rx: /gemelos|elevaci[oó]n\s+de\s+talones/i, ref: "squat", factor: 0.75, perSide: false },

  // Referencia: TM Peso muerto rumano (rdl)
  { rx: /hip\s*thrust/i, ref: "rdl", factor: 0.75, perSide: false },
  { rx: /curl\s+femoral\s+sentado/i, ref: "rdl", factor: 0.5, perSide: false },
  { rx: /curl\s+femoral\s+tumbado|curl\s+femoral/i, ref: "rdl", factor: 0.45, perSide: false },
];

const TAG_KEYWORDS = /^(superserie|b[aá]sico|unilateral|drop\s*set|myo-?reps|rest-?pause)$/i;

export function detectBasicId(name = "", loadCol = "") {
  for (const m of BASIC_MATCHERS) {
    if (m.rx.test(name)) return m.id;
  }
  if (/%\s*tm/i.test(loadCol)) {
    const low = name.toLowerCase();
    if (low.includes("banca") && low.includes("plano")) return "bench";
    if (low.includes("remo")) return "row";
    if (low.includes("sentadilla")) return "squat";
    if (low.includes("rumano")) return "rdl";
  }
  return null;
}

export function inferRefFromBlock(blockName = "") {
  const b = blockName.toLowerCase();
  if (/espalda|dorsal|tir[oó]n|b[ií]ceps|trapecio/.test(b)) return "row";
  if (/isquio|femoral|gl[uú]teo/.test(b)) return "rdl";
  if (/cu[aá]driceps|pierna|gemelo|aductor/.test(b)) return "squat";
  if (/pectoral|pecho|hombro|deltoide|tr[ií]ceps|abdomen|core|zona\s+media|abs|brazo/.test(b)) {
    return "bench";
  }
  return null;
}

export function detectAccessoryEquivalent(
  name = "",
  loadCol = "",
  blockName = "",
  { defaultDual2to1 = DEFAULT_DUAL_2_TO_1 } = {}
) {
  const matched = ACCESSORY_EQUIVALENTS.find((item) => item.rx.test(name));

  const explicitMatch = String(loadCol || "").match(/(?:×|x|factor\s*)?(0[.,]\d{1,2})\b/i);
  const explicitFactor = explicitMatch
    ? parseFloat(explicitMatch[1].replace(",", "."))
    : null;

  const perSide =
    /\bc\/(?:u|lado|brazo|pierna)\b|unilateral/i.test(name) ||
    /\bc\/(?:u|lado|brazo|pierna)\b/i.test(loadCol) ||
    Boolean(matched?.perSide);

  const isDualCable = DUAL_CABLE_RX.test(name);
  const pulley2to1 =
    /\b2\s*:\s*1\b/i.test(name) ||
    /\b2\s*:\s*1\b/i.test(loadCol) ||
    (Boolean(defaultDual2to1) && isDualCable);

  const ref_basic_id = matched?.ref ?? (explicitFactor ? inferRefFromBlock(blockName) : null);
  const eq_factor = explicitFactor ?? matched?.factor ?? null;

  return {
    matched: Boolean(matched),
    ref_basic_id,
    eq_factor,
    per_side: perSide,
    pulley_2_1: pulley2to1,
  };
}

/**
 * Completa automáticamente TM de referencia y factor en accesorios ya guardados
 * que quedaron sin equivalencia (salvo que el usuario haya elegido RIR manual).
 */
export function resolveAccessoryMeta(ex, blockName = "") {
  if (!ex) return ex;
  const isBasic = ex.type === "basico_tm" || (!ex.type && Boolean(ex.basic_id));
  if (isBasic || ex.manual_rir) return ex;

  // Si ya tenía factor explícito (ej. Plancha 0.20) pero le faltaba el TM de referencia por bloque Core
  if (!ex.ref_basic_id && ex.eq_factor) {
    const inferredRef = inferRefFromBlock(blockName);
    if (inferredRef) return { ...ex, ref_basic_id: inferredRef };
  }

  if (ex.ref_basic_id && ex.eq_factor) return ex;

  const auto = detectAccessoryEquivalent(ex.name, ex.note || "", blockName);
  if (!auto.ref_basic_id || !auto.eq_factor) return ex;

  return {
    ...ex,
    ref_basic_id: ex.ref_basic_id ?? auto.ref_basic_id,
    eq_factor: ex.eq_factor ?? auto.eq_factor,
    per_side: Boolean(ex.per_side || auto.per_side),
    pulley_2_1: Boolean(ex.pulley_2_1 || auto.pulley_2_1),
  };
}

/**
 * Reaplica la tabla actualizada de factores sobre los bloques ya guardados de un día,
 * manteniendo los básicos, los RIR manuales y cualquier factor explícito no listado en la tabla.
 */
export function reapplyDayEquivalents(blocks = [], { defaultDual2to1 = DEFAULT_DUAL_2_TO_1 } = {}) {
  return blocks.map((blk) => ({
    ...blk,
    exercises: (blk.exercises ?? []).map((ex) => {
      const isBasic = ex.type === "basico_tm" || (!ex.type && Boolean(ex.basic_id));
      if (isBasic || ex.manual_rir) return ex;

      const auto = detectAccessoryEquivalent(ex.name, ex.note || "", blk.name, { defaultDual2to1 });

      if (auto.matched) {
        return {
          ...ex,
          type: "accesorio_equivalente",
          ref_basic_id: auto.ref_basic_id,
          eq_factor: auto.eq_factor,
          per_side: auto.per_side,
          pulley_2_1: auto.pulley_2_1,
        };
      }

      // Ejercicios fuera de tabla con factor explícito (ej. Plancha 0.20 en bloque Core)
      const ref = ex.ref_basic_id || inferRefFromBlock(blk.name);
      return {
        ...ex,
        ref_basic_id: ex.eq_factor ? ref : ex.ref_basic_id ?? null,
        pulley_2_1: Boolean(ex.pulley_2_1 || auto.pulley_2_1),
      };
    }),
  }));
}

export function parseRestSeconds(raw = "") {
  const s = String(raw).trim().toLowerCase();
  if (!s || s === "—" || s === "-") return 0;
  const minMatch = s.match(/(\d+(?:[.,]\d+)?)\s*min/);
  if (minMatch) return Math.round(parseFloat(minMatch[1].replace(",", ".")) * 60);
  const secMatch = s.match(/(\d+)/);
  return secMatch ? parseInt(secMatch[1], 10) : 0;
}

function parseSetsReps(raw = "") {
  const clean = String(raw).replace(/[xX*]/g, "×").trim();
  const [sPart, rPart] = clean.split("×").map((p) => p.trim());
  const sets = Math.max(1, parseInt(sPart, 10) || 3);
  const reps = rPart || "10-12";
  return { sets, reps };
}

function splitRow(line) {
  if (line.includes("|")) {
    return line
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((c) => c.trim());
  }
  if (line.includes("\t")) {
    return line.split("\t").map((c) => c.trim());
  }
  return null;
}

export function parseExerciseLine(line, blockName = "", opts = {}) {
  const cols = splitRow(line);
  if (!cols || cols.length < 2) return null;
  if (/^ejercicio$/i.test(cols[0]) || /^[-:\s]+$/.test(cols[0])) return null;

  const rawName = cols[0];
  let name = rawName;
  let tag = "";

  const paren = name.match(/\(([^)]+)\)\s*$/);
  if (paren) {
    const inner = paren[1].trim();
    if (TAG_KEYWORDS.test(inner)) {
      tag = inner;
      name = name.replace(paren[0], "").trim();
    } else if (/,?\s*superserie\b/i.test(inner)) {
      tag = "Superserie";
      const cleanedInner = inner.replace(/,?\s*superserie\b/i, "").replace(/,\s*$/, "").trim();
      name = cleanedInner
        ? name.replace(paren[0], `(${cleanedInner})`).trim()
        : name.replace(paren[0], "").trim();
    }
  }

  const { sets, reps } = parseSetsReps(cols[1]);
  const loadCol = cols[2] ?? "";
  const restCol = cols[3] ?? "";
  const rirCol = cols[4] ?? "";
  const basic_id = detectBasicId(rawName, loadCol);

  if (basic_id) {
    return {
      id: uid("ex"),
      name,
      type: "basico_tm",
      basic_id,
      ref_basic_id: null,
      eq_factor: null,
      per_side: false,
      pulley_2_1: false,
      sets,
      reps,
      rest: restCol || "—",
      rest_sec: parseRestSeconds(restCol),
      rir: rirCol || "2",
      tag,
      note: "",
    };
  }

  const { ref_basic_id, eq_factor, per_side, pulley_2_1 } = detectAccessoryEquivalent(
    rawName,
    loadCol,
    blockName,
    opts
  );

  return {
    id: uid("ex"),
    name,
    type: "accesorio_equivalente",
    basic_id: null,
    ref_basic_id,
    eq_factor,
    per_side,
    pulley_2_1,
    sets,
    reps,
    rest: restCol || "—",
    rest_sec: parseRestSeconds(restCol),
    rir: rirCol || "1-2",
    tag,
    note: /rir|0[.,]\d+|%\s*tm|2\s*:\s*1/i.test(loadCol) ? "" : loadCol,
  };
}

export function parseDayRoutine(rawText, opts = {}) {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let title = "";
  let duration_min = 0;
  const blocks = [];
  let currentBlock = null;

  const ensureBlock = (name = "Bloque 1", min = 0) => {
    currentBlock = { id: uid("blk"), name, duration_min: min, priority: "", exercises: [] };
    blocks.push(currentBlock);
    return currentBlock;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^\|?[\s:-]+\|[\s|:-]*$/.test(line)) continue;
    if (/^\|?\s*ejercicio\b/i.test(line)) continue;

    if (i === 0 && !line.includes("|") && !line.includes("\t")) {
      const dayTitle = line.match(
        /^(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s*[:—-]\s*(.+)$/i
      );
      if (dayTitle) {
        let restTitle = dayTitle[1].trim();
        const dur = restTitle.match(/\(?\s*(\d+)\s*min\s*\)?/i);
        if (dur) {
          duration_min = parseInt(dur[1], 10);
          restTitle = restTitle.replace(dur[0], "").replace(/[()—-]\s*$/, "").trim();
        }
        title = restTitle;
        continue;
      }
    }

    const prio = line.match(/^(?:\d+\.\s*)?prioridad\s*:\s*(.+)$/i);
    if (prio) {
      if (!currentBlock) ensureBlock();
      currentBlock.priority = prio[1].trim();
      continue;
    }

    const ex = parseExerciseLine(line, currentBlock?.name ?? "", opts);
    if (ex) {
      if (!currentBlock) ensureBlock();
      currentBlock.exercises.push(ex);
      continue;
    }

    const blk = line.match(/^(?:#{1,4}\s*|\d+\.\s*)?(.+?)\s*[—–-]\s*(\d+)\s*min\b/i);
    if (blk) {
      ensureBlock(blk[1].trim(), parseInt(blk[2], 10));
      continue;
    }
  }

  const nonEmptyBlocks = blocks.filter((b) => b.exercises.length > 0 || b.priority);
  if (!duration_min && nonEmptyBlocks.length > 0) {
    duration_min = nonEmptyBlocks.reduce((acc, b) => acc + (b.duration_min || 0), 0);
  }

  return { title, duration_min, blocks: nonEmptyBlocks };
}