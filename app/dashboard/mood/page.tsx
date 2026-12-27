import { createClient } from "@/lib/supabase/server";
import { localToday } from "@/lib/ical";
import type { Mood } from "@/types/database";
import MoodBoard from "./MoodBoard";

export default async function MoodPage() {
  const supabase = await createClient();
  const today = localToday();
  const { data } = await supabase.from("moods").select("*").order("date", { ascending: false });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 700, margin: "0 auto" }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, color: "var(--foreground)" }}>Mood Tracker</h2>
      <MoodBoard moods={(data ?? []) as Mood[]} today={today} />
    </div>
  );
}
