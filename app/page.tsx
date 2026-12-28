"use client";

import { useEffect, useState } from "react";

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
  habitId?: string;
  target: number;
  progress: number;
  unit: string;
  start: string;
  end: string;
  completedAt?: string;
};

type Tab = "goals" | "habits" | "achievements";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const newId = () => crypto.randomUUID();

const dateAfter = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Home() {
  const [tab, setTab] = useState<Tab>("goals");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);

  const [habitName, setHabitName] = useState("");
  const [habitTarget, setHabitTarget] = useState(1);
  const [habitUnit, setHabitUnit] = useState("veces");

  const [goalName, setGoalName] = useState("");
  const [goalType, setGoalType] = useState<"sport" | "habit">("sport");
  const [goalTarget, setGoalTarget] = useState(10);
  const [goalUnit, setGoalUnit] = useState("repeticiones");
  const [goalHabit, setGoalHabit] = useState("");
  const [duration, setDuration] = useState("30");
  const [customEnd, setCustomEnd] = useState(dateAfter(30));

  useEffect(() => {
    try {
      const h = localStorage.getItem("hevy-goals-habits");
      const g = localStorage.getItem("hevy-goals-goals");

      if (h) setHabits(JSON.parse(h));
      if (g) setGoals(JSON.parse(g));
    } catch {
      console.error("No se pudieron recuperar los datos.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("hevy-goals-habits", JSON.stringify(habits));
  }, [habits, loaded]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("hevy-goals-goals", JSON.stringify(goals));
  }, [goals, loaded]);

  function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!habitName.trim() || habitTarget <= 0) return;

    setHabits(prev => [
      ...prev,
      {
        id: newId(),
        name: habitName.trim(),
        target: habitTarget,
        unit: habitUnit.trim() || "veces",
        records: {}
      }
    ]);

    setHabitName("");
    setHabitTarget(1);
    setShowHabitForm(false);
  }

  function updateHabit(id: string, amount: number) {
    setHabits(prev =>
      prev.map(h => {
        if (h.id !== id) return h;

        const current = h.records[today()] || 0;
        const next = Math.max(0, Math.min(h.target, current + amount));

        return {
          ...h,
          records: {
            ...h.records,
            [today()]: next
          }
        };
      })
    );
  }

  function addGoal(e: React.FormEvent) {
    e.preventDefault();

    if (goalTarget <= 0) return;
    if (goalType === "habit" && !goalHabit) return;
    if (goalType === "sport" && !goalName.trim()) return;

    const end =
      duration === "custom"
        ? customEnd
        : dateAfter(Number(duration));

    if (end < today()) {
      alert("La fecha límite no puede estar en el pasado.");
      return;
    }

    const selectedHabit = habits.find(h => h.id === goalHabit);

    const name =
      goalType === "habit"
        ? `Completar ${selectedHabit?.name || "hábito"}`
        : goalName.trim();

    setGoals(prev => [
      ...prev,
      {
        id: newId(),
        name,
        type: goalType,
        habitId: goalType === "habit" ? goalHabit : undefined,
        target: goalTarget,
        progress: 0,
        unit: goalType === "habit" ? "días" : goalUnit,
        start: today(),
        end
      }
    ]);

    setGoalName("");
    setGoalTarget(10);
    setShowGoalForm(false);
  }

  function updateSportGoal(id: string, value: number) {
    setGoals(prev =>
   
