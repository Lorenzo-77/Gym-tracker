import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, RotateCcw, Timer, X } from "lucide-react";

export const cx = (...c) => c.filter(Boolean).join(" ");

export function Card({ as: Tag = "div", className, ...p }) {
  return (
    <Tag
      className={cx("rounded-2xl border border-line bg-surface", className)}
      {...p}
    />
  );
}

export function Label({ className, ...p }) {
  return (
    <span
      className={cx(
        "text-[11px] font-semibold uppercase tracking-[0.07em] text-muted",
        className
      )}
      {...p}
    />
  );
}

export function CheckBox({ checked, onChange, tone = "ok", idle = "muted", label }) {
  const on = tone === "ok" ? "bg-ok border-ok text-bg" : "bg-brand border-brand text-fg";
  const off =
    idle === "ok"
      ? "border-ok/70 bg-ok/10 text-transparent"
      : "border-line bg-bg text-transparent hover:border-ok/80";

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "grid size-10 shrink-0 place-items-center rounded-xl border transition-colors active:scale-95 sm:size-9",
        checked ? on : off
      )}
    >
      <Check size={18} strokeWidth={3} />
    </button>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-7 w-12 shrink-0 rounded-full border transition-colors",
        checked ? "border-ok bg-ok" : "border-line bg-surface-2"
      )}
    >
      <span
        className={cx(
          "absolute top-[3px] size-5 rounded-full transition-all",
          checked ? "left-[23px] bg-bg" : "left-[3px] bg-fg"
        )}
      />
    </button>
  );
}

export function Field({
  value,
  onChange,
  suffix,
  readOnly,
  type = "text",
  className,
  inputClass,
  ...p
}) {
  return (
    <label
      className={cx(
        "flex h-11 items-center gap-2 rounded-xl border border-line bg-bg px-3 text-sm font-medium transition-colors focus-within:border-brand-soft",
        className
      )}
    >
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        className={cx(
          "w-full min-w-0 bg-transparent text-fg outline-none placeholder:text-muted/60",
          inputClass
        )}
        {...p}
      />
      {suffix && <span className="shrink-0 text-xs font-medium text-muted">{suffix}</span>}
    </label>
  );
}

export function Dot({ tone = "brand", className }) {
  const map = { brand: "bg-brand-soft", ok: "bg-ok", muted: "bg-line", warn: "bg-warn" };
  return <span className={cx("inline-block size-2 shrink-0 rounded-full", map[tone], className)} />;
}

export function DarkSelect({ label, value, options, onChange, className }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const current = options.find((o) => String(o.value) === String(value)) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={boxRef} className={cx("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((s) => !s)}
        className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-left transition-colors hover:border-brand-soft"
      >
        <div className="min-w-0">
          {label && <Label className="block text-[10px] leading-tight">{label}</Label>}
          <span className="block truncate text-sm font-semibold text-fg">
            {current?.label ?? "Seleccionar"}
          </span>
        </div>
        <ChevronDown
          size={17}
          className={cx("shrink-0 text-muted transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-2xl"
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cx(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                    active ? "bg-brand/20 font-semibold text-brand-soft" : "text-fg hover:bg-surface-2"
                  )}
                >
                  <div className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.sub && <span className="block text-xs text-muted">{opt.sub}</span>}
                  </div>
                  {active && <Check size={15} className="shrink-0 text-brand-soft" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-bg/80 p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="font-display text-2xl font-bold uppercase tracking-wide">{title}</h3>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-xl border border-line bg-bg text-muted hover:text-fg"
          >
            <X size={17} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Temporizador compacto de descanso */
export function RestTimerBar({ timer, onAdd, onReset, onClose }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer]);

  if (!timer) return null;

  const left = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const done = left === 0;

  return (
    <div className="fixed bottom-20 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-brand/60 bg-surface-2 px-4 py-3 shadow-2xl md:bottom-6">
      <Timer size={20} className={done ? "text-ok" : "text-brand-soft"} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-muted">{timer.label}</p>
        <p
          className={cx(
            "font-display text-3xl font-extrabold leading-none tabular-nums",
            done ? "text-ok" : "text-fg"
          )}
        >
          {done ? "LISTO" : `${mm}:${ss}`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onAdd(15)}
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-bg px-2.5 text-xs font-semibold text-fg hover:border-brand-soft"
      >
        <Plus size={13} /> 15s
      </button>
      <button
        type="button"
        aria-label="Reiniciar"
        onClick={onReset}
        className="grid size-9 place-items-center rounded-xl border border-line bg-bg text-muted hover:text-fg"
      >
        <RotateCcw size={15} />
      </button>
      <button
        type="button"
        aria-label="Cerrar temporizador"
        onClick={onClose}
        className="grid size-9 place-items-center rounded-xl border border-line bg-bg text-muted hover:text-danger"
      >
        <X size={15} />
      </button>
    </div>
  );
}