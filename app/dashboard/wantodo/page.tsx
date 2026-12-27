import { createClient } from "@/lib/supabase/server";
import type { WantItem } from "@/types/database";
import WantBoard from "./WantBoard";
import PageTitle from "../PageTitle";

export default async function WantToDoPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("want_items").select("*").order("created_at", { ascending: false });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 1000, margin: "0 auto" }}>
      <PageTitle icon="want" title="Want To Do">
        Dreams, ideas, and experiences I want to explore.
      </PageTitle>

      <WantBoard items={(data ?? []) as WantItem[]} />
    </div>
  );
}
