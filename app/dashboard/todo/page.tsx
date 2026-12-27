import { createClient } from "@/lib/supabase/server";
import type { Project, TodoItem } from "@/types/database";
import TodoBoard from "./TodoBoard";
import PageTitle from "../PageTitle";

export default async function TodoListPage() {
  const supabase = await createClient();

  const [{ data: projects }, { data: todoItems }, { data: profile }] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: true }),
    supabase.from("todo_items").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("todo_order").maybeSingle(),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle icon="todo" title="To Do List">
        Every project, side by side.
      </PageTitle>

      <TodoBoard
        projects={(projects ?? []) as Project[]}
        items={(todoItems ?? []) as TodoItem[]}
        order={(profile?.todo_order as string[] | null) ?? []}
      />
    </div>
  );
}
