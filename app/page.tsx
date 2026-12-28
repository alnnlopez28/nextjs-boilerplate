"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Figtree } from "next/font/google";

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

type HabitPeriod = "day" | "week" | "month";

type Habit = {
  id: string;
  name: string;
  target: number;
  unit: string;
  period: HabitPeriod;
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

const periodKey = (date: Date, period: HabitPeriod) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  if (period === "day") {
    const dateOfMonth = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${dateOfMonth}`;
  }

  if (period === "month") {
    return `${year}-${month}`;
  }

  // La semana empieza el lunes.
  const monday = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const daysSinceMonday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - daysSinceMonday);

  const mondayMonth = String(monday.getMonth() + 1).padStart(2, "0");
  const mondayDay = String(monday.getDate()).padStart(2, "0");

  return `${monday.getFullYear()}-${mondayMonth}-${mondayDay}`;
};

const currentPeriodKey = (period: HabitPeriod) =>
  periodKey(new Date(), period);

const previousPeriodKey = (
  period: HabitPeriod,
  periodsAgo: number
) => {
  const date = new Date();

  if (period === "day") {
    date.setDate(date.getDate() - periodsAgo);
  } else if (period === "week") {
    date.setDate(date.getDate() - 7 * periodsAgo);
  } else {
    date.setMonth(date.getMonth() - periodsAgo);
  }

  return periodKey(date, period);
};

const getHabitStreak = (habit: Habit) => {
  let streak = 0;
  let periodsAgo = 0;

  // La racha actual sigue activa mientras el periodo actual
  // todavía no haya terminado.
  if (
    (habit.records?.[currentPeriodKey(habit.period)] || 0) <
    habit.target
  ) {
    periodsAgo = 1;
  }

  while (true) {
    const key = previousPeriodKey(habit.period, periodsAgo);
    const value = habit.records?.[key] || 0;

    if (value < habit.target) {
      break;
    }

    streak++;
    periodsAgo++;
  }

  return streak;
};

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
  const [habitPeriod, setHabitPeriod] =
    useState<HabitPeriod>("day");

  const [entry, setEntry] = useState<Record<string, string>>({});

  // Cargar datos guardados.
  useEffect(() => {
    try {
      const savedHabits = localStorage.getItem("hevy-goals-habits");
      const savedGoals = localStorage.getItem("hevy-goals-goals");

      if (savedHabits) {
        const parsed: unknown = JSON.parse(savedHabits);

        if (Array.isArray(parsed)) {
          const compatibleHabits: Habit[] = parsed.map((habit) => ({
            ...habit,
            // Los hábitos guardados antes de añadir periodos
            // se consideran diarios.
            period:
              habit.period === "week" || habit.period === "month"
                ? habit.period
                : "day",
            records: habit.records || {},
          }));

          setHabits(compatibleHabits);
        }
      }

      if (savedGoals) {
        const parsed: unknown = JSON.parse(savedGoals);

        if (Array.isArray(parsed)) {
          setGoals(parsed);
        }
      }
    } catch {
      setMessage("No se pudieron leer algunos datos guardados.");
    }

    setReady(true);
  }, []);

  // Guardar hábitos.
  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        "hevy-goals-habits",
        JSON.stringify(habits)
      );
    }
  }, [habits, ready]);

  // Guardar propósitos.
  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        "hevy-goals-goals",
        JSON.stringify(goals)
      );
    }
  }, [goals, ready]);

  // Calcular progreso.
  const progress = (goal: Goal) => {
    if (goal.type === "sport") {
      return Number(goal.progress) || 0;
    }

    const habit = habits.find((item) => item.id === goal.habitId);

    if (!habit) {
      return 0;
    }

    return Object.entries(habit.records || {}).filter(
      ([date, amount]) =>
        date >= goal.start &&
        date <= goal.end &&
        amount >= habit.target
    ).length;
  };

  const complete = (goal: Goal) => progress(goal) >= goal.target;

  const completed = goals.filter(complete);
  const active = goals.filter((goal) => !complete(goal));

  // Reiniciar formulario de propósito.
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

  // Editar propósito.
  function editGoal(goal: Goal) {
    setEditing(goal.id);
    setKind(
      goal.type === "habit" ? "habit" : goal.mode || "mark"
    );
    setName(goal.name);
    setTarget(String(goal.target));
    setUnit(goal.unit);
    setHabitId(goal.habitId || "");
    setEnd(goal.end);
    setDuration("custom");
    setForm(true);
    setTab("goals");
  }

  // Crear o guardar propósito.
  function saveGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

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

    if (finalEnd < day()) {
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

    const oldGoal = goals.find((goal) => goal.id === editing);
    const selectedHabit = habits.find(
      (habit) => habit.id === habitId
    );

    const nextGoal: Goal = {
      id: editing || id(),
      name:
        kind === "habit"
          ? `Completar ${selectedHabit?.name}`
          : name.trim(),
      type: kind === "habit" ? "habit" : "sport",
      mode: kind === "habit" ? undefined : kind,
      habitId: kind === "habit" ? habitId : undefined,
      target: amount,
      progress: oldGoal?.progress || 0,
      unit: kind === "habit" ? "días" : unit.trim() || "unidades",
      start: oldGoal?.start || day(),
      end: finalEnd,
      completedAt: oldGoal?.completedAt,
    };

    setGoals((previous) =>
      editing
        ? previous.map((goal) =>
            goal.id === editing ? nextGoal : goal
          )
        : [...previous, nextGoal]
    );

    setMessage(
      editing
        ? "Propósito actualizado."
        : "¡Nuevo propósito creado!"
    );

    resetForm();
  }

  // Eliminar propósito.
  function removeGoal(goal: Goal) {
    if (
      window.confirm(
        `¿Eliminar «${goal.name}»? Esta acción no se puede deshacer.`
      )
    ) {
      setGoals((previous) =>
        previous.filter((item) => item.id !== goal.id)
      );
      setMessage("Propósito eliminado.");

      if (editing === goal.id) {
        resetForm();
      }
    }
  }

  // Registrar progreso deportivo.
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

    setGoals((previous) =>
      previous.map((item) =>
        item.id === goal.id
          ? {
              ...item,
              progress: next,
              completedAt: hit
                ? item.completedAt || day()
                : undefined,
            }
          : item
      )
    );

    setEntry((previous) => ({
      ...previous,
      [goal.id]: "",
    }));

    setMessage(
      hit
        ? `🏆 ¡Enhorabuena! Has conseguido «${goal.name}».`
        : next > (goal.progress || 0)
          ? `¡Buen trabajo! Has avanzado en «${goal.name}».`
          : "Progreso actualizado."
    );
  }

  // Crear hábito.
  function addHabit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = Number(habitTarget);

    if (
      !habitName.trim() ||
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      setMessage("Completa correctamente los datos del hábito.");
      return;
    }

    setHabits((previous) => [
      ...previous,
      {
        id: id(),
        name: habitName.trim(),
        target: amount,
        unit: habitUnit.trim() || "veces",
        period: habitPeriod,
        records: {},
      },
    ]);

    setHabitName("");
    setHabitTarget("1");
    setHabitUnit("veces");
    setHabitPeriod("day");
    setHabitForm(false);
    setMessage("¡Hábito creado!");
  }

  // Actualizar progreso del hábito en el periodo actual.
  function changeHabit(habit: Habit, delta: number) {
    const key = currentPeriodKey(habit.period);

    setHabits((previous) =>
      previous.map((item) =>
        item.id === habit.id
          ? {
              ...item,
              records: {
                ...item.records,
                [key]: Math.max(
                  0,
                  Math.min(
                    item.target,
                    (item.records?.[key] || 0) + delta
                  )
                ),
              },
            }
          : item
      )
    );
  }

  // Eliminar hábito.
  function removeHabit(habit: Habit) {
    if (
      window.confirm(
        `¿Eliminar «${habit.name}»? También dejará de contar para los propósitos asociados.`
      )
    ) {
      setHabits((previous) =>
        previous.filter((item) => item.id !== habit.id)
      );

      setMessage("Hábito eliminado.");
    }
  }

  if (!ready) {
    return (
      <main
        className={`${figtree.className} min-h-screen bg-black p-8 text-white`}
      >
        Cargando...
      </main>
    );
  }

  return (
    <main
      className={`${figtree.className} min-h-screen bg-black pb-28 text-white`}
    >
      <div className="mx-auto max-w-xl px-4 pt-8">
        {/* Cabecera */}
        <header className="mb-8">
          <p className="text-xs font-bold tracking-widest text-blue-500">
            TU PROGRESO IMPORTA
          </p>

          <h1 className="mt-2 text-4xl font-black">
            HEVY <span className="text-blue-500">GOALS</span>
          </h1>

          <p className="mt-2 text-zinc-400">
            You can have results or excuses, not both - Arnold
            Schwarzenegger.
          </p>
        </header>

        {/* Mensajes */}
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

        {/* Pestaña propósitos */}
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

            {/* Formulario de propósito */}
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

            {/* Propósitos activos */}
            {active.map((goal) => {
              const amount = progress(goal);
              const percentage = Math.min(
                100,
                Math.round((amount / goal.target) * 100)
              );
              const left = daysLeft(goal.end);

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

                      <h3 className="text-lg font-bold">
                        {goal.name}
                      </h3>
                    </div>

                    <strong className="text-blue-500">
                      {percentage}%
                    </strong>
                  </div>

                  <p className="mt-3 text-sm text-zinc-300">
                    {amount} / {goal.target} {goal.unit} · Faltan{" "}
                    {Math.max(0, goal.target - amount)} {goal.unit}
                  </p>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="mt-3 text-sm text-zinc-400">
                    {left < 0
                      ? "Plazo vencido"
                      : left === 0
                        ? "Último día"
                        : `${left} días restantes`}{" "}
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
                        onChange={(e) =>
                          setEntry((previous) => ({
                            ...previous,
                            [goal.id]: e.target.value,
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
                      Se actualiza al completar el hábito.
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

        {/* Pestaña hábitos */}
        {tab === "habits" && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">✅ Hábitos</h2>

              <button
                type="button"
                className={cls.primary}
                onClick={() => setHabitForm(!habitForm)}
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
                    onChange={(e) => setHabitName(e.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Objetivo por periodo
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

                <label className="block text-sm">
                  Unidad
                  <input
                    required
                    className={`${cls.input} mt-2`}
                    placeholder="Ej: minutos, vasos, veces"
                    value={habitUnit}
                    onChange={(e) => setHabitUnit(e.target.value)}
                  />
                </label>

                <label className="block text-sm">
                  Frecuencia
                  <select
                    className={`${cls.input} mt-2`}
                    value={habitPeriod}
                    onChange={(e) =>
                      setHabitPeriod(
                        e.target.value as HabitPeriod
                      )
                    }
                  >
                    <option value="day">Cada día</option>
                    <option value="week">Cada semana</option>
                    <option value="month">Cada mes</option>
                  </select>
                </label>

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

            {habits.map((habit) => {
              const key = currentPeriodKey(habit.period);
              const amount = habit.records?.[key] || 0;
              const streak = getHabitStreak(habit);

              const periodLabel =
                habit.period === "day"
                  ? "hoy"
                  : habit.period === "week"
                    ? "esta semana"
                    : "este mes";

              const streakLabel =
                habit.period === "day"
                  ? "días"
                  : habit.period === "week"
                    ? "semanas"
                    : "meses";

              const completeForPeriod = amount >= habit.target;

              return (
                <article className={cls.card} key={habit.id}>
                  <div className="flex justify-between gap-3">
                    <h3 className="font-bold">{habit.name}</h3>

                    <span
                      className={
                        completeForPeriod
                          ? "text-green-400"
                          : "text-blue-400"
                      }
                    >
                      {completeForPeriod
                        ? "✓ Completado"
                        : "En progreso"}
                    </span>
                  </div>

                  <p className="mt-3 text-zinc-400">
                    {amount} / {habit.target} {habit.unit} {periodLabel}
                  </p>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-700">
                    <div
                      className="h-full bg-blue-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (amount / habit.target) * 100
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="mt-3 text-amber-400">
                    🔥 Racha: {streak} {streakLabel}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      className={cls.secondary}
                      disabled={amount <= 0}
                      onClick={() => changeHabit(habit, -1)}
                    >
                      −
                    </button>

                    <button
                      type="button"
                      className={`${cls.primary} flex-1`}
                      disabled={completeForPeriod}
                      onClick={() => changeHabit(habit, 1)}
                    >
                      {completeForPeriod
                        ? "¡Conseguido!"
                        : `+ 1 ${habit.unit}`}
                    </button>

                    <button
                      type="button"
                      className={`${cls.secondary} text-red-400`}
                      onClick={() => removeHabit(habit)}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Pestaña logros */}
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

                <h3 className="mt-2 text-xl font-bold">
                  {goal.name}
                </h3>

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

      {/* Navegación inferior */}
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
