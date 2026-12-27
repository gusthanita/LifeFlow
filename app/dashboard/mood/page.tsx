import { createClient } from "@/lib/supabase/server";
import { localToday } from "@/lib/ical";
import type { Mood } from "@/types/database";
import MoodBoard from "./MoodBoard";
import PageTitle from "../PageTitle";

export default async function MoodPage() {
  const supabase = await createClient();
  const today = localToday();
  const { data } = await supabase.from("moods").select("*").order("date", { ascending: false });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 700, margin: "0 auto" }}>
      <PageTitle icon="mood" title="Mood Tracker" />
      <MoodBoard moods={(data ?? []) as Mood[]} today={today} />
    </div>
  );
}
