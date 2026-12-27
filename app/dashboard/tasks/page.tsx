import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/types/database";
import TaskList from "./TaskList";
import PageTitle from "../PageTitle";

export default async function TasksPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("*");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <PageTitle icon="tasks" title="Tasks" />
      </div>
      <TaskList tasks={(data ?? []) as Task[]} />
    </div>
  );
}
