
"use client";

import { useEffect, useState, type FormEvent } from "react";

type Habit = {
  id: string;
  name: string;
  target: number;
  unit: string;
  records: Record<string, number>;
};

type Goal = {
  id: string;
  name: string;
  type: "sport" | "habit";
  mode?: "mark" | "total";
  habitId?: string;
  target: number;
  progress: number;
  unit: string;
  start: string;
  end: string;
  completedAt?: string;
};

type Tab = "goals" | "habits" | "achievements";

const day = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return day(d);
};

const daysLeft = (end: string) =>
  Math.ceil(
    (new Date(end + "T12:00:00").getTime() -
      new Date(day() + "T12:00:00").getTime()) /
      86400000
  );

const id = () => crypto.randomUUID();

const cls = {
  card: "rounded-2xl border border-zinc-800 bg-zinc-900 p-5",
  input: "w-full rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-white",
  primary:
    "rounded-xl bg-blue-500 px-4 py-3 font-bold text-white disabled:opacity-40",
  secondary:
    "rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold disabled:opacity-40",
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("goals");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [ready, setReady] = useState(false);

  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(false);

  const [kind, setKind] = useState<"mark" | "total" | "habit">("mark");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("10");
  const [unit, setUnit] = useState("repeticiones");
  const [habitId, setHabitId] = useState("");
  const [duration, setDuration] = useState("30");
  const [end, setEnd] = useState(addDays(30));

  const [message, setMessage] = useState("");

  const [habitForm, setHabitForm] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [habitTarget, setHabitTarget] = useState("1");
  const [habitUnit, setHabitUnit] = useState("veces");

  const [entry, setEntry] = useState<Record<string, string>>({});

  // Cargar datos guardados

  useEffect(() => {
    try {
      const h = localStorage.getItem("hevy-goals-habits");
      const g = localStorage.getItem("hevy-goals-goals");

      if (h) {
        const x = JSON.parse(h);
        if (Array.isArray(x)) setHabits(x);
      }

      if (g) {
        const x = JSON.parse(g);
        if (Array.isArray(x)) setGoals(x);
      }
    } catch {
      setMessage("No se pudieron leer algunos datos guardados.");
    }

    setReady(true);
  }, []);

  // Guardar hábitos

  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        "hevy-goals-habits",
        JSON.stringify(habits)
      );
    }
  }, [habits, ready]);

  // Guardar propósitos

  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        "hevy-goals-goals",
        JSON.stringify(goals)
      );
    }
  }, [goals, ready]);

  // Calcular progreso

  const progress = (g: Goal) => {
    if (g.type === "sport") {
      return Number(g.progress) || 0;
    }

    const h = habits.find((x) => x.id === g.habitId);

    if (!h) return 0;

    return Object.entries(h.records || {}).filter(
      ([date, n]) =>
        date >= g.start &&
        date <= g.end &&
        n >= h.target
    ).length;
  };

  const complete = (g: Goal) => progress(g) >= g.target;

  const completed = goals.filter(complete);
  const active = goals.filter((g) => !complete(g));

  // Reiniciar formulario

  function resetForm() {
    setEditing(null);
    setKind("mark");
    setName("");
    setTarget("10");
    setUnit("repeticiones");
    setHabitId("");
    setDuration("30");
    setEnd(addDays(30));
    setForm(false);
  }

  // Editar propósito

  function editGoal(g: Goal) {
    setEditing(g.id);
    setKind(g.type === "habit" ? "habit" : g.mode || "mark");
    setName(g.name);
    setTarget(String(g.target));
    setUnit(g.unit);
    setHabitId(g.habitId || "");
    setEnd(g.end);
    setDuration("custom");
    setForm(true);
    setTab("goals");
  }

  // Crear o guardar propósito

  function saveGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const n = Number(target);

    const finalEnd =
      duration === "custom"
        ? end
        : addDays(Number(duration));

    if (
      !Number.isFinite(n) ||
      n <= 0 ||
      (kind === "habit" && !Number.isInteger(n))
    ) {
      setMessage("Introduce una meta válida mayor que cero.");
      return;
    }

    if (finalEnd < day()) {
      setMessage("La fecha límite no puede estar en el pasado.");
      return;
    }

    if (
      kind === "habit" &&
      !habits.some((h) => h.id === habitId)
    ) {
      setMessage("Selecciona primero un hábito existente.");
      return;
    }

    if (kind !== "habit" && !name.trim()) {
      setMessage("Escribe un nombre para el propósito.");
      return;
    }

    const old = goals.find((g) => g.id === editing);
    const h = habits.find((x) => x.id === habitId);

    const next: Goal = {
      id: editing || id(),

      name:
        kind === "habit"
          ? `Completar ${h?.name}`
          : name.trim(),

      type: kind === "habit" ? "habit" : "sport",

      mode: kind === "habit" ? undefined : kind,

      habitId: kind === "habit" ? habitId : undefined,

      target: n,

      progress: old?.progress || 0,

      unit:
        kind === "habit"
          ? "días"
          : unit.trim() || "unidades",

      start: old?.start || day(),

      end: finalEnd,

      completedAt: old?.completedAt,
    };

    setGoals((prev) =>
      editing
        ? prev.map((g) => (g.id === editing ? next : g))
        : [...prev, next]
    );

    setMessage(
      editing
        ? "Propósito actualizado."
        : "¡Nuevo propósito creado!"
    );

    resetForm();
  }

  // Eliminar propósito

  function removeGoal(g: Goal) {
    if (
      window.confirm(
        `¿Eliminar «${g.name}»? Esta acción no se puede deshacer.`
      )
    ) {
      setGoals((prev) => prev.filter((x) => x.id !== g.id));

      setMessage("Propósito eliminado.");

      if (editing === g.id) {
        resetForm();
      }
    }
  }

  // Registrar progreso deportivo

  function saveProgress(g: Goal) {
    const raw = entry[g.id];
    const n = Number(raw);

    if (
      raw === undefined ||
      raw.trim() === "" ||
      !Number.isFinite(n) ||
      n < 0
    ) {
      setMessage("Introduce una cantidad válida (0 o más).");
      return;
    }

    const next =
      g.mode === "total"
        ? Math.max(0, (g.progress || 0) + n)
        : n;

    const hit = next >= g.target;

    setGoals((prev) =>
      prev.map((x) =>
        x.id === g.id
          ? {
              ...x,
              progress: next,
              completedAt: hit
                ? x.completedAt || day()
                : undefined,
            }
          : x
      )
    );

    setEntry((prev) => ({
      ...prev,
      [g.id]: "",
    }));

    setMessage(
      hit
        ? `🏆 ¡Enhorabuena! Has conseguido «${g.name}».`
        : next > (g.progress || 0)
          ? `¡Buen trabajo! Has avanzado en «${g.name}».`
          : "Progreso actualizado."
    );
  }

  // Crear hábito

  function addHabit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const n = Number(habitTarget);

    if (
      !habitName.trim() ||
      !Number.isInteger(n) ||
      n <= 0
    ) {
      return;
    }

    setHabits((prev) => [
      ...prev,
      {
        id: id(),
        name: habitName.trim(),
        target: n,
        unit: habitUnit.trim() || "veces",
        records: {},
      },
    ]);

    setHabitName("");
    setHabitTarget("1");
    setHabitForm(false);
  }

  // Actualizar hábito diario

  function changeHabit(h: Habit, delta: number) {
    setHabits((prev) =>
      prev.map((x) =>
        x.id === h.id
          ? {
              ...x,
              records: {
                ...x.records,
                [day()]: Math.max(
                  0,
                  Math.min(
                    x.target,
                    (x.records?.[day()] || 0) + delta
                  )
                ),
              },
            }
          : x
      )
    );
  }

  if (!ready) {
    return (
      <main className="min-h-screen bg-black p-8 text-white">
        Cargando...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black pb-28 text-white">
      <div className="mx-auto max-w-xl px-4 pt-8">

        {/* CABECERA */}

        <header className="mb-8">
          <p className="text-xs font-bold tracking-widest text-blue-500">
            TU PROGRESO IMPORTA
          </p>

          <h1 className="mt-2 text-4xl font-black">
            HEVY <span className="text-blue-500">GOALS</span>
          </h1>

          <p className="mt-2 text-zinc-400">
            You can have results or excuses, not both - Arnold Schwarzenegger.
          </p>
        </header>

        {/* MENSAJES */}

        {message && (
          <div
            role="status"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-blue-700 bg-blue-950/40 p-3 text-sm"
          >
            <span>{message}</span>

            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setMessage("")}
            >
              ✕
            </button>
          </div>
        )}

        {/* PESTAÑA PROPÓSITOS */}

        {tab === "goals" && (
          <section className="space-y-5">

            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">
                🎯 Propósitos
              </h2>

              <button
                type="button"
                className={cls.primary}
                onClick={() => {
                  if (form) {
                    resetForm();
                  } else {
                    resetForm();
                    setForm(true);
                  }
                }}
              >
                {form ? "Cancelar" : "+ Crear"}
              </button>
            </div>

            {/* FORMULARIO PROPÓSITO */}

            {form && (
              <form
                onSubmit={saveGoal}
                className={`${cls.card} space-y-4`}
              >
                <h3 className="text-xl font-bold">
                  {editing ? "Editar propósito" : "Nuevo propósito"}
                </h3>

                <label className="block text-sm">
                  Modalidad

                  <select
                    className={`${cls.input} mt-2`}
                    value={kind}
                    onChange={(e) =>
                      setKind(e.target.value as typeof kind)
                    }
                  >
                    <option value="mark">
                      Repeticiones: alcanzar un número de repeticiones.
                    </option>

                    <option value="total">
                      Acumulación: sumar una cantidad total de actividad.
                    </option>

                    <option value="habit">
                      Frecuencia: completar una actividad X veces.
                    </option>
                  </select>
                </label>

                {kind === "habit" ? (
                  <label className="block text-sm">
                    Hábito

                    <select
                      required
                      className={`${cls.input} mt-2`}
                      value={habitId}
                      onChange={(e) => setHabitId(e.target.value)}
                    >
                      <option value="">
                        Selecciona un hábito
                      </option>

                      {habits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>

                    {!habits.length && (
                      <p className="mt-2 text-blue-400">
                        Primero crea un hábito en la pestaña Hábitos.
                      </p>
                    )}
                  </label>
                ) : (
                  <>
                    <label className="block text-sm">
                      Nombre

                      <input
                        required
                        className={`${cls.input} mt-2`}
                        placeholder={
                          kind === "mark"
                            ? "Ej: Conseguir 15 dominadas"
                            : "Ej: Completar 100 entrenamientos"
                        }
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>

                    <label className="block text-sm">
                      Unidad

                      <input
                        className={`${cls.input} mt-2`}
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        placeholder="kg, repeticiones, sesiones..."
                      />
                    </label>
                  </>
                )}

                <label className="block text-sm">
                  {kind === "habit"
                    ? "Días que quieres completar el hábito"
                    : "Cantidad objetivo"}

                  <input
                    required
                    type="number"
                    min="1"
                    step={kind === "habit" ? "1" : "any"}
                    className={`${cls.input} mt-2`}
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Duración

                  <select
                    className={`${cls.input} mt-2`}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  >
                    <option value="7">1 semana</option>
                    <option value="30">1 mes (30 días)</option>
                    <option value="90">3 meses (90 días)</option>
                    <option value="180">6 meses (180 días)</option>
                    <option value="365">1 año (365 días)</option>
                    <option value="custom">Fecha personalizada</option>
                  </select>
                </label>

                {duration === "custom" && (
                  <label className="block text-sm">
                    Fecha límite

                    <input
                      required
                      type="date"
                      min={day()}
                      className={`${cls.input} mt-2`}
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                    />
                  </label>
                )}

                <button
                  className={`${cls.primary} w-full`}
                  type="submit"
                >
                  {editing ? "Guardar cambios" : "Crear propósito"}
                </button>
              </form>
            )}

            {!active.length && (
              <p className={`${cls.card} text-zinc-400`}>
                No tienes propósitos pendientes. ¡Crea uno!
              </p>
            )}

            {/* LISTA DE PROPÓSITOS ACTIVOS */}

            {active.map((g) => {
              const p = progress(g);
              const pct = Math.min(
                100,
                Math.round((p / g.target) * 100)
              );
              const left = daysLeft(g.end);

              return (
                <article key={g.id} className={cls.card}>
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-400">
                        {g.type === "habit"
                          ? "Frecuencia"
                          : g.mode === "total"
                            ? "Acumulación"
                            : "Repeticiones"}
                      </p>

                      <h3 className="text-lg font-bold">
                        {g.name}
                      </h3>
                    </div>

                    <strong className="text-blue-500">
                      {pct}%
                    </strong>
                  </div>

                  <p className="mt-3 text-sm text-zinc-300">
                    {p} / {g.target} {g.unit} · Faltan{" "}
                    {Math.max(0, g.target - p)} {g.unit}
                  </p>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <p className="mt-3 text-sm text-zinc-400">
                    {left < 0
                      ? "Plazo vencido"
                      : left === 0
                        ? "Último día"
                        : `${left} días restantes`}{" "}
                    · Límite: {g.end}
                  </p>

                  {g.type === "sport" && (
                    <div className="mt-4 flex gap-2">
                      <input
                        aria-label={`Registrar progreso de ${g.name}`}
                        className={`${cls.input} min-w-0 flex-1`}
                        type="number"
                        min="0"
                        step="any"
                        placeholder={
                          g.mode === "total"
                            ? "Cantidad a sumar"
                            : "Nueva marca"
                        }
                        value={entry[g.id] ?? ""}
                        onChange={(e) =>
                          setEntry((prev) => ({
                            ...prev,
                            [g.id]: e.target.value,
                          }))
                        }
                      />

                      <button
                        type="button"
                        className={cls.primary}
                        onClick={() => saveProgress(g)}
                      >
                        {g.mode === "total" ? "Sumar" : "Actualizar"}
                      </button>
                    </div>
                  )}

                  {g.type === "habit" && (
                    <p className="mt-3 text-sm text-blue-400">
                      Se actualiza al completar el hábito diario.
                    </p>
                  )}

                  <div className="mt-4 flex gap-3 border-t border-zinc-800 pt-4">
                    <button
                      type="button"
                      className={cls.secondary}
                      onClick={() => editGoal(g)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className={`${cls.secondary} text-red-400`}
                      onClick={() => removeGoal(g)}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* PESTAÑA HÁBITOS */}

        {tab === "habits" && (
          <section className="space-y-5">

            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">
                ✅ Hábitos
              </h2>

              <button
                type="button"
                className={cls.primary}
                onClick={() => setHabitForm(!habitForm)}
              >
                + Crear
              </button>
            </div>

            <p className="text-sm text-zinc-400">
              Hoy: {day()}
            </p>

            {habitForm && (
              <form
                className={`${cls.card} space-y-3`}
                onSubmit={addHabit}
              >
                <input
                  required
                  className={cls.input}
                  placeholder="Ej: Meditar"
                  value={habitName}
                  onChange={(e) => setHabitName(e.target.value)}
                />

                <label className="block text-sm">
                  Cantidad diaria

                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    className={`${cls.input} mt-2`}
                    value={habitTarget}
                    onChange={(e) => setHabitTarget(e.target.value)}
                  />
                </label>

                <input
                  required
                  className={cls.input}
                  placeholder="Unidad: minutos, vasos..."
                  value={habitUnit}
                  onChange={(e) => setHabitUnit(e.target.value)}
                />

                <button
                  className={`${cls.primary} w-full`}
                  type="submit"
                >
                  Guardar hábito
                </button>
              </form>
            )}

            {!habits.length && (
              <p className={`${cls.card} text-zinc-400`}>
                Todavía no tienes hábitos.
              </p>
            )}

            {habits.map((h) => {
              const p = h.records?.[day()] || 0;

              return (
                <article className={cls.card} key={h.id}>
                  <div className="flex justify-between gap-3">
                    <h3 className="font-bold">{h.name}</h3>

                    <span
                      className={
                        p >= h.target
                          ? "text-green-400"
                          : "text-blue-400"
                      }
                    >
                      {p >= h.target
                        ? "✓ Completado"
                        : "En progreso"}
                    </span>
                  </div>

                  <p className="mt-3 text-zinc-400">
                    {p} / {h.target} {h.unit}
                  </p>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700">
                    <div
                      className="h-full bg-blue-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (p / h.target) * 100
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      className={cls.secondary}
                      disabled={p <= 0}
                      onClick={() => changeHabit(h, -1)}
                    >
                      −
                    </button>

                    <button
                      type="button"
                      className={`${cls.primary} flex-1`}
                      disabled={p >= h.target}
                      onClick={() => changeHabit(h, 1)}
                    >
                      {p >= h.target
                        ? "¡Conseguido!"
                        : `+ 1 ${h.unit}`}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* PESTAÑA LOGROS */}

        {tab === "achievements" && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold">
              🏆 💪🏻 Logros
            </h2>

            <div className={cls.card}>
              <strong className="text-3xl text-blue-500">
                {completed.length}
              </strong>

              <p className="text-zinc-400">
                Propósitos cumplidos
              </p>
            </div>

            {!completed.length && (
              <p className={`${cls.card} text-zinc-400`}>
                Tus logros aparecerán aquí.
              </p>
            )}

            {completed.map((g) => (
              <article key={g.id} className={cls.card}>
                <p className="text-3xl">🏆</p>

                <h3 className="mt-2 text-xl font-bold">
                  {g.name}
                </h3>

                <p className="mt-2 text-green-400">
                  ¡Propósito conseguido!
                </p>

                <p className="mt-2 text-sm text-zinc-400">
                  Meta: {g.target} {g.unit}
                  {g.completedAt
                    ? ` · Conseguido el ${g.completedAt}`
                    : ""}
                </p>

                <button
                  type="button"
                  className={`${cls.secondary} mt-4 text-red-400`}
                  onClick={() => removeGoal(g)}
                >
                  Eliminar
                </button>
              </article>
            ))}
          </section>
        )}
      </div>

      {/* NAVEGACIÓN INFERIOR */}

      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 border-t border-zinc-800 bg-zinc-950"
      >
        <div className="mx-auto flex max-w-xl">
          {(
            [
              ["goals", "🎯", "Propósitos"],
              ["habits", "✅", "Hábitos"],
              ["achievements", "🏆", "Logros"],
            ] as const
          ).map(([key, icon, label]) => (
            <button
              type="button"
              key={key}
              onClick={() => {
                setTab(key);
                setMessage("");
              }}
              aria-current={tab === key ? "page" : undefined}
              className={`flex-1 py-4 text-center text-sm font-semibold ${
                tab === key
                  ? "text-blue-500"
                  : "text-zinc-400"
              }`}
            >
              <span className="block text-xl">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}
