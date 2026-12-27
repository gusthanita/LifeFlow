import { createClient } from "@/lib/supabase/server";
import { localToday } from "@/lib/ical";
import type { JournalEntry } from "@/types/database";
import JournalBoard from "./JournalBoard";
import PageTitle from "../PageTitle";

export default async function JournalPage() {
  const supabase = await createClient();
  const today = localToday();
  const { data } = await supabase.from("journal_entries").select("*").order("date", { ascending: false });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900, margin: "0 auto" }}>
      <PageTitle icon="journal" title="Journal" />
      <JournalBoard entries={(data ?? []) as JournalEntry[]} today={today} />
    </div>
  );
}
