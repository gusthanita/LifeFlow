import { createClient } from "@/lib/supabase/server";
import { addDays, localToday } from "@/lib/ical";
import type { Habit, HabitCompletion } from "@/types/database";
import HabitBoard from "./HabitBoard";
import PageTitle from "../PageTitle";

export default async function HabitsPage() {
  const supabase = await createClient();
  const today = localToday();

  const { data: habitsData } = await supabase.from("habits").select("*").order("created_at", { ascending: true });
  const habits = (habitsData ?? []) as Habit[];

  let completions: HabitCompletion[] = [];
  if (habits.length > 0) {
    const { data } = await supabase
      .from("habit_completions")
      .select("habit_id, date")
      .in("habit_id", habits.map((h) => h.id))
      .gte("date", addDays(today, -365));
    completions = (data ?? []) as HabitCompletion[];
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900, margin: "0 auto" }}>
      <PageTitle icon="habits" title="Habit Tracker" />
      <HabitBoard habits={habits} completions={completions} today={today} />
    </div>
  );
}
