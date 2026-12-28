"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Figtree } from "next/font/google";

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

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
type GoalKind = "mark" | "total" | "habit";

const HABITS_STORAGE_KEY = "hevy-goals-habits";
const GOALS_STORAGE_KEY = "hevy-goals-goals";
const MILLISECONDS_PER_DAY = 86_400_000;

const day = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const addDays = (amount: number) => {
  const date = new Date();
  date.setDate(date.getDate() + amount);
  return day(date);
};

const daysLeft = (end: string) =>
  Math.ceil(
    (new Date(`${end}T12:00:00`).getTime() -
      new Date(`${day()}T12:00:00`).getTime()) /
      MILLISECONDS_PER_DAY
  );

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function loadArray<T>(key: string, validate: (value: unknown) => value is T): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(validate) : [];
  } catch {
    return [];
  }
}

function isHabit(value: unknown): value is Habit {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.target === "number" &&
    Number.isFinite(value.target) &&
    value.target > 0 &&
    typeof value.unit === "string" &&
    isRecord(value.records)
  );
}

function isGoal(value: unknown): value is Goal {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    (value.type === "sport" || value.type === "habit") &&
    (value.mode === undefined ||
      value.mode === "mark" ||
      value.mode === "total") &&
    typeof value.target === "number" &&
    Number.isFinite(value.target) &&
    value.target > 0 &&
    typeof value.progress === "number" &&
    Number.isFinite(value.progress) &&
    typeof value.unit === "string" &&
    typeof value.start === "string" &&
    typeof value.end === "string" &&
    (value.habitId === undefined || typeof value.habitId === "string") &&
    (value.completedAt === undefined ||
      typeof value.completedAt === "string")
  );
}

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

  const [kind, setKind] = useState<GoalKind>("mark");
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

  // Valida los datos persistidos antes de utilizarlos.
  useEffect(() => {
    const loadedHabits = loadArray(HABITS_STORAGE_KEY, isHabit);
    const loadedGoals = loadArray(GOALS_STORAGE_KEY, isGoal);

    setHabits(loadedHabits);
    setGoals(loadedGoals);
    setReady(true);

    if (
      localStorage.getItem(HABITS_STORAGE_KEY) &&
      loadedHabits.length === 0
    ) {
      setMessage("No se pudieron leer algunos datos guardados.");
    }
  }, []);

  // No se escribe en localStorage hasta terminar la carga inicial.
  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
    } catch {
      setMessage("No se pudieron guardar los hábitos.");
    }
  }, [habits, ready]);

  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
    } catch {
      setMessage("No se pudieron guardar los propósitos.");
    }
  }, [goals, ready]);

  function progress(goal: Goal) {
    if (goal.type === "sport") {
      return Number(goal.progress) || 0;
    }

    const habit = habits.find((item) => item.id === goal.habitId);
    if (!habit) return 0;

    return Object.entries(habit.records || {}).filter(
      ([date, amount]) =>
        date >= goal.start &&
        date <= goal.end &&
        typeof amount === "number" &&
        amount >= habit.target
    ).length;
  }

  function isComplete(goal: Goal) {
    return progress(goal) >= goal.target;
  }

  const completed = goals.filter(isComplete);
  const active = goals.filter((goal) => !isComplete(goal));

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

  function editGoal(goal: Goal) {
    setEditing(goal.id);
    setKind(goal.type === "habit" ? "habit" : goal.mode || "mark");
    setName(goal.name);
    setTarget(String(goal.target));
    setUnit(goal.unit);
    setHabitId(goal.habitId || "");
    setEnd(goal.end);
    setDuration("custom");
    setForm(true);
    setTab("goals");
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(target);
    const finalEnd =
      duration === "custom" ? end : addDays(Number(duration));

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      (kind === "habit" && !Number.isInteger(amount))
    ) {
      setMessage("Introduce una meta válida mayor que cero.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(finalEnd) || finalEnd < day()) {
      setMessage("La fecha límite no puede estar en el pasado.");
      return;
    }

    if (
      kind === "habit" &&
      !habits.some((habit) => habit.id === habitId)
    ) {
      setMessage("Selecciona primero un hábito existente.");
      return;
    }

    if (kind !== "habit" && !name.trim()) {
      setMessage("Escribe un nombre para el propósito.");
      return;
    }

    const previous = goals.find((goal) => goal.id === editing);
    const selectedHabit = habits.find((habit) => habit.id === habitId);

    const next: Goal = {
      id: editing || createId(),
      name:
        kind === "habit"
          ? `Completar ${selectedHabit?.name ?? "hábito"}`
          : name.trim(),
      type: kind === "habit" ? "habit" : "sport",
      mode: kind === "habit" ? undefined : kind,
      habitId: kind === "habit" ? habitId : undefined,
      target: amount,
      progress: previous?.progress ?? 0,
      unit: kind === "habit" ? "días" : unit.trim() || "unidades",
      start: previous?.start || day(),
      end: finalEnd,
      completedAt: previous?.completedAt,
    };

    setGoals((current) =>
      editing
        ? current.map((goal) => (goal.id === editing ? next : goal))
        : [...current, next]
    );

    setMessage(
      editing ? "Propósito actualizado." : "¡Nuevo propósito creado!"
    );
    resetForm();
  }

  function removeGoal(goal: Goal) {
    if (
      window.confirm(
        `¿Eliminar «${goal.name}»? Esta acción no se puede deshacer.`
      )
    ) {
      setGoals((current) => current.filter((item) => item.id !== goal.id));
      setMessage("Propósito eliminado.");

      if (editing === goal.id) resetForm();
    }
  }

  function saveProgress(goal: Goal) {
    const raw = entry[goal.id];
    const amount = Number(raw);

    if (
      raw === undefined ||
      raw.trim() === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setMessage("Introduce una cantidad válida (0 o más).");
      return;
    }

    const next =
      goal.mode === "total"
        ? Math.max(0, (goal.progress || 0) + amount)
        : amount;

    const hit = next >= goal.target;

    setGoals((current) =>
      current.map((item) =>
        item.id === goal.id
          ? {
              ...item,
              progress: next,
              completedAt: hit ? item.completedAt || day() : undefined,
            }
          : item
      )
    );

    setEntry((current) => ({ ...current, [goal.id]: "" }));
    setMessage(
      hit
        ? `🏆 ¡Enhorabuena! Has conseguido «${goal.name}».`
        : next > (goal.progress || 0)
          ? `¡Buen trabajo! Has avanzado en «${goal.name}».`
          : "Progreso actualizado."
    );
  }

  function addHabit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(habitTarget);

    if (
      !habitName.trim() ||
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      setMessage("Introduce un hábito y una cantidad diaria válida.");
      return;
    }

    setHabits((current) => [
      ...current,
      {
        id: createId(),
        name: habitName.trim(),
        target: amount,
        unit: habitUnit.trim() || "veces",
        records: {},
      },
    ]);

    setHabitName("");
    setHabitTarget("1");
    setHabitUnit("veces");
    setHabitForm(false);
    setMessage("Hábito creado.");
  }

  function changeHabit(habit: Habit, delta: number) {
    const today = day();

    setHabits((current) =>
      current.map((item) => {
        if (item.id !== habit.id) return item;

        const currentAmount = item.records?.[today] || 0;

        return {
          ...item,
          records: {
            ...item.records,
            [today]: Math.max(
              0,
              Math.min(item.target, currentAmount + delta)
            ),
          },
        };
      })
    );
  }

  if (!ready) {
    return (
<main className={`min-h-screen bg-black pb-28 text-white ${figtree.className}`}>
        Cargando...
      </main>
    );
  }

  return (
<main className={`min-h-screen bg-black pb-28 text-white ${figtree.className}`}>
      <div className="mx-auto max-w-xl px-4 pt-8">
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

        {tab === "goals" && (
          <section className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">🎯 Propósitos</h2>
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

            {form && (
              <form onSubmit={saveGoal} className={`${cls.card} space-y-4`}>
                <h3 className="text-xl font-bold">
                  {editing ? "Editar propósito" : "Nuevo propósito"}
                </h3>

                <label className="block text-sm">
                  Modalidad
                  <select
                    className={`${cls.input} mt-2`}
                    value={kind}
                    onChange={(event) =>
                      setKind(event.target.value as GoalKind)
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
                      onChange={(event) => setHabitId(event.target.value)}
                    >
                      <option value="">Selecciona un hábito</option>
                      {habits.map((habit) => (
                        <option key={habit.id} value={habit.id}>
                          {habit.name}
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
                        onChange={(event) => setName(event.target.value)}
                      />
                    </label>

                    <label className="block text-sm">
                      Unidad
                      <input
                        className={`${cls.input} mt-2`}
                        value={unit}
                        onChange={(event) => setUnit(event.target.value)}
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
                    onChange={(event) => setTarget(event.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Duración
                  <select
                    className={`${cls.input} mt-2`}
                    value={duration}
                    onChange={(event) => setDuration(event.target.value)}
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
                      onChange={(event) => setEnd(event.target.value)}
                    />
                  </label>
                )}

                <button className={`${cls.primary} w-full`} type="submit">
                  {editing ? "Guardar cambios" : "Crear propósito"}
                </button>
              </form>
            )}

            {!active.length && (
              <p className={`${cls.card} text-zinc-400`}>
                No tienes propósitos pendientes. ¡Crea uno!
              </p>
            )}

            {active.map((goal) => {
              const currentProgress = progress(goal);
              const percentage = Math.min(
                100,
                Math.round((currentProgress / goal.target) * 100)
              );
              const remainingDays = daysLeft(goal.end);

              return (
                <article key={goal.id} className={cls.card}>
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-400">
                        {goal.type === "habit"
                          ? "Frecuencia"
                          : goal.mode === "total"
                            ? "Acumulación"
                            : "Repeticiones"}
                      </p>
                      <h3 className="text-lg font-bold">{goal.name}</h3>
                    </div>
                    <strong className="text-blue-500">{percentage}%</strong>
                  </div>

                  <p className="mt-3 text-sm text-zinc-300">
                    {currentProgress} / {goal.target} {goal.unit} · Faltan{" "}
                    {Math.max(0, goal.target - currentProgress)} {goal.unit}
                  </p>

                  <div
                    className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700"
                    role="progressbar"
                    aria-label={`Progreso de ${goal.name}`}
                    aria-valuemin={0}
                    aria-valuemax={goal.target}
                    aria-valuenow={Math.min(currentProgress, goal.target)}
                  >
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="mt-3 text-sm text-zinc-400">
                    {remainingDays < 0
                      ? "Plazo vencido"
                      : remainingDays === 0
                        ? "Último día"
                        : `${remainingDays} días restantes`}{" "}
                    · Límite: {goal.end}
                  </p>

                  {goal.type === "sport" && (
                    <div className="mt-4 flex gap-2">
                      <input
                        aria-label={`Registrar progreso de ${goal.name}`}
                        className={`${cls.input} min-w-0 flex-1`}
                        type="number"
                        min="0"
                        step="any"
                        placeholder={
                          goal.mode === "total"
                            ? "Cantidad a sumar"
                            : "Nueva marca"
                        }
                        value={entry[goal.id] ?? ""}
                        onChange={(event) =>
                          setEntry((current) => ({
                            ...current,
                            [goal.id]: event.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        className={cls.primary}
                        onClick={() => saveProgress(goal)}
                      >
                        {goal.mode === "total" ? "Sumar" : "Actualizar"}
                      </button>
                    </div>
                  )}

                  {goal.type === "habit" && (
                    <p className="mt-3 text-sm text-blue-400">
                      Se actualiza al completar el hábito diario.
                    </p>
                  )}

                  <div className="mt-4 flex gap-3 border-t border-zinc-800 pt-4">
                    <button
                      type="button"
                      className={cls.secondary}
                      onClick={() => editGoal(goal)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={`${cls.secondary} text-red-400`}
                      onClick={() => removeGoal(goal)}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {tab === "habits" && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">✅ Hábitos</h2>
              <button
                type="button"
                className={cls.primary}
                onClick={() => setHabitForm((current) => !current)}
              >
                {habitForm ? "Cancelar" : "+ Crear"}
              </button>
            </div>

            <p className="text-sm text-zinc-400">Hoy: {day()}</p>

            {habitForm && (
              <form
                className={`${cls.card} space-y-3`}
                onSubmit={addHabit}
              >
                <label className="block text-sm">
                  Nombre del hábito
                  <input
                    required
                    className={`${cls.input} mt-2`}
                    placeholder="Ej: Meditar"
                    value={habitName}
                    onChange={(event) => setHabitName(event.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Cantidad diaria
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    className={`${cls.input} mt-2`}
                    value={habitTarget}
                    onChange={(event) => setHabitTarget(event.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Unidad
                  <input
                    required
                    className={`${cls.input} mt-2`}
                    placeholder="Minutos, vasos..."
                    value={habitUnit}
                    onChange={(event) => setHabitUnit(event.target.value)}
                  />
                </label>

                <button className={`${cls.primary} w-full`} type="submit">
                  Guardar hábito
                </button>
              </form>
            )}

            {!habits.length && (
              <p className={`${cls.card} text-zinc-400`}>
                Todavía no tienes hábitos.
              </p>
            )}

            {habits.map((habit) => {
              const currentAmount = habit.records?.[day()] || 0;
              const percentage = Math.min(
                100,
                (currentAmount / habit.target) * 100
              );

              return (
                <article className={cls.card} key={habit.id}>
                  <div className="flex justify-between gap-3">
                    <h3 className="font-bold">{habit.name}</h3>
                    <span
                      className={
                        currentAmount >= habit.target
                          ? "text-green-400"
                          : "text-blue-400"
                      }
                    >
                      {currentAmount >= habit.target
                        ? "✓ Completado"
                        : "En progreso"}
                    </span>
                  </div>

                  <p className="mt-3 text-zinc-400">
                    {currentAmount} / {habit.target} {habit.unit}
                  </p>

                  <div
                    className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700"
                    role="progressbar"
                    aria-label={`Progreso diario de ${habit.name}`}
                    aria-valuemin={0}
                    aria-valuemax={habit.target}
                    aria-valuenow={Math.min(currentAmount, habit.target)}
                  >
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      className={cls.secondary}
                      disabled={currentAmount <= 0}
                      onClick={() => changeHabit(habit, -1)}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={`${cls.primary} flex-1`}
                      disabled={currentAmount >= habit.target}
                      onClick={() => changeHabit(habit, 1)}
                    >
                      {currentAmount >= habit.target
                        ? "¡Conseguido!"
                        : `+ 1 ${habit.unit}`}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {tab === "achievements" && (
          <section className="space-y-5">
            <h2 className="text-2xl font-bold">🏆 💪🏻 Logros</h2>

            <div className={cls.card}>
              <strong className="text-3xl text-blue-500">
                {completed.length}
              </strong>
              <p className="text-zinc-400">Propósitos cumplidos</p>
            </div>

            {!completed.length && (
              <p className={`${cls.card} text-zinc-400`}>
                Tus logros aparecerán aquí.
              </p>
            )}

            {completed.map((goal) => (
              <article key={goal.id} className={cls.card}>
                <p className="text-3xl">🏆</p>
                <h3 className="mt-2 text-xl font-bold">{goal.name}</h3>
                <p className="mt-2 text-green-400">
                  ¡Propósito conseguido!
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  Meta: {goal.target} {goal.unit}
                  {goal.completedAt
                    ? ` · Conseguido el ${goal.completedAt}`
                    : ""}
                </p>
                <button
                  type="button"
                  className={`${cls.secondary} mt-4 text-red-400`}
                  onClick={() => removeGoal(goal)}
                >
                  Eliminar
                </button>
              </article>
            ))}
          </section>
        )}
      </div>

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
                tab === key ? "text-blue-500" : "text-zinc-400"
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
