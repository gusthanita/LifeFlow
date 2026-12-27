"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { fd } from "@/lib/fd";
import { classChangeCourse, classChangeKind } from "@/lib/classChanges";
import type { ExternalEvent } from "@/lib/googleCalendar";
import { catColor } from "@/lib/wantCategories";
import { JOURNAL_TOPICS } from "@/lib/journal";
import type { Task, TodayItem, CalendarEvent, Habit, HabitCompletion, Homework, Mood, JournalEntry, TodoItem, WantItem } from "@/types/database";
import { toggleHomeworkFromHome } from "./actions";
import Icon, { type IconName } from "./Icon";
import { setTaskStatus } from "./tasks/actions";
import { toggleTodayItem } from "./today/actions";
import { addDays } from "@/lib/ical";
import { toggleHabitDay } from "./habits/actions";
import { toggleTodo } from "./todo/actions";
import { toggleWantItem } from "./wantodo/actions";

const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { text: "Small daily improvements are the key to staggering long-term results.", author: "Robin Sharma" },
  { text: "You are never too old to set another goal or to dream a new dream.", author: "C.S. Lewis" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
];

const STATUS_COLORS: Record<string, [string, string]> = {
  "To Do": ["#f1f5f9", "#64748b"],
  "In Progress": ["#fef3c7", "#d97706"],
  Completed: ["#d1fae5", "#059669"],
};

type Data = {
  tasks: Task[];
  todayItems: TodayItem[];
  homework: Homework[];
  completions: HabitCompletion[];
  todoItems: TodoItem[];
  wantItems: WantItem[];
};

type Change =
  | { type: "taskStatus"; id: string; status: Task["status"] }
  | { type: "toggleToday"; id: string }
  | { type: "toggleHomework"; id: string }
  | { type: "toggleHabit"; habitId: string; date: string }
  | { type: "toggleTodo"; id: string }
  | { type: "toggleWant"; id: string };

function reduce(d: Data, c: Change): Data {
  switch (c.type) {
    case "taskStatus":
      return { ...d, tasks: d.tasks.map((t) => (t.id === c.id ? { ...t, status: c.status } : t)) };
    case "toggleToday":
      return { ...d, todayItems: d.todayItems.map((i) => (i.id === c.id ? { ...i, completed: !i.completed } : i)) };
    case "toggleHabit": {
      const has = d.completions.some((x) => x.habit_id === c.habitId && x.date === c.date);
      return {
        ...d,
        completions: has
          ? d.completions.filter((x) => !(x.habit_id === c.habitId && x.date === c.date))
          : [...d.completions, { habit_id: c.habitId, date: c.date }],
      };
    }
    case "toggleHomework":
      return { ...d, homework: d.homework.map((h) => (h.id === c.id ? { ...h, completed: !h.completed } : h)) };
    case "toggleTodo":
      return { ...d, todoItems: d.todoItems.map((i) => (i.id === c.id ? { ...i, completed: !i.completed } : i)) };
    case "toggleWant":
      return { ...d, wantItems: d.wantItems.map((i) => (i.id === c.id ? { ...i, completed: !i.completed } : i)) };
  }
}

function habitStreak(habitId: string, completions: Set<string>, today: string) {
  let streak = 0;
  while (streak < 365 && completions.has(`${habitId}|${addDays(today, -streak)}`)) streak++;
  return streak;
}

function timeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function SectionHeader({ title, icon, action, href }: { title: string; icon: IconName; action: string; href: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
      <div style={{ fontWeight: 600, color: "var(--foreground)", fontSize: 15 }}>
        <span style={{ marginRight: 8, color: "var(--primary)" }}><Icon name={icon} /></span>
        {title}
      </div>
      <Link href={href} className="lf-btn lf-btn-ghost" style={{ padding: "4px 10px", fontSize: 12, whiteSpace: "nowrap" }}>
        {action}
      </Link>
    </div>
  );
}

function EmptyState({ msg, icon }: { msg: string; icon: IconName }) {
  return (
    <div style={{ textAlign: "center", padding: "24px 0", color: "var(--muted)", fontSize: 14 }}>
      <div style={{ marginBottom: 8 }}><Icon name={icon} size={28} /></div>
      {msg}
    </div>
  );
}

function Check({ checked, color, round, onClick, label }: { checked: boolean; color: string; round?: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={checked}
      style={{
        width: 20,
        height: 20,
        borderRadius: round ? "50%" : 6,
        border: `2px solid ${checked ? color : "#d1d5db"}`,
        background: checked ? color : "transparent",
        color: "#fff",
        fontSize: 11,
        lineHeight: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        cursor: "pointer",
        padding: 0,
      }}
    >
      {checked && <Icon name="check" size={13} />}
    </button>
  );
}

// Shows the first `limit` rows with a toggle to reveal the rest.
function Expandable<T>({ items, limit, noun, render }: { items: T[]; limit: number; noun: string; render: (item: T) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const hidden = items.length - limit;
  return (
    <>
      {(open ? items : items.slice(0, limit)).map(render)}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          style={{ display: "block", width: "100%", marginTop: 8, padding: "6px 0", fontSize: 12, fontWeight: 500, color: "var(--primary)", background: "transparent", border: "none", cursor: "pointer" }}
        >
          {open ? "Show less" : `+${hidden} more ${noun}`}
        </button>
      )}
    </>
  );
}

const rowStyle = { display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" } as const;
const doneText = (done: boolean) => ({ flex: 1, minWidth: 0, fontSize: 13, color: "var(--foreground)", textDecoration: done ? "line-through" : "none", opacity: done ? 0.5 : 1 }) as const;
// Cards flow into as many columns as fit, and pack tightly when one grows.
const tile = { breakInside: "avoid", marginBottom: 20 } as const;

export default function DashboardView({
  today,
  dateLabel,
  tasks,
  todayItems,
  homework,
  events,
  google,
  googleFailed,
  habits,
  completions,
  todayMood,
  latestJournal,
  todoItems,
  wantItems,
}: Data & {
  today: string;
  dateLabel: string;
  events: CalendarEvent[];
  google: ExternalEvent[];
  googleFailed: boolean;
  habits: Habit[];
  todayMood: Mood | null;
  latestJournal: JournalEntry | null;
}) {
  const [d, apply] = useOptimistic({ tasks, todayItems, homework, completions, todoItems, wantItems }, reduce);
  const [, startTransition] = useTransition();

  const run = (change: Change, save: () => Promise<unknown>) =>
    startTransition(async () => {
      apply(change);
      await save();
    });

  const tickTask = (t: Task) => {
    const status = t.status === "Completed" ? "To Do" : "Completed";
    run({ type: "taskStatus", id: t.id, status }, () => setTaskStatus(fd({ id: t.id, status })));
  };
  const tickToday = (i: TodayItem) =>
    run({ type: "toggleToday", id: i.id }, () => toggleTodayItem(fd({ id: i.id, completed: String(i.completed) })));
  const tickHomework = (h: Homework) =>
    run({ type: "toggleHomework", id: h.id }, () => toggleHomeworkFromHome(fd({ id: h.id, completed: String(h.completed) })));
  const tickHabit = (habitId: string, done: boolean) =>
    run({ type: "toggleHabit", habitId, date: today }, () => toggleHabitDay(fd({ habit_id: habitId, date: today, was_completed: String(done) })));
  const tickTodo = (i: TodoItem) =>
    run({ type: "toggleTodo", id: i.id }, () => toggleTodo(fd({ id: i.id, completed: String(i.completed) })));
  const tickWant = (i: WantItem) =>
    run({ type: "toggleWant", id: i.id }, () => toggleWantItem(fd({ id: i.id, completed: String(i.completed) })));

  const completionSet = new Set(d.completions.map((c) => `${c.habit_id}|${c.date}`));
  const todayTasks = d.tasks.filter((t) => t.due_date === today);
  const completedToday = todayTasks.filter((t) => t.status === "Completed").length;
  const completedTotal = d.tasks.filter((t) => t.status === "Completed").length;
  const habitsDoneToday = habits.filter((h) => completionSet.has(`${h.id}|${today}`)).length;
  const maxStreak = habits.reduce((max, h) => Math.max(max, habitStreak(h.id, completionSet, today)), 0);
  const overallProgress = d.tasks.length ? Math.round((completedTotal / d.tasks.length) * 100) : 0;
  const quote = QUOTES[new Date().getDay() % QUOTES.length];

  const todayDone = d.todayItems.filter((i) => i.completed).length;
  const todayPct = d.todayItems.length ? Math.round((todayDone / d.todayItems.length) * 100) : 0;
  const todaySorted = [...d.todayItems].sort((a, b) => Number(a.completed) - Number(b.completed) || b.created_at.localeCompare(a.created_at));

  const todoDone = d.todoItems.filter((i) => i.completed).length;
  const todoPct = d.todoItems.length ? Math.round((todoDone / d.todoItems.length) * 100) : 0;
  const todoPending = d.todoItems.filter((i) => !i.completed).sort((a, b) => b.created_at.localeCompare(a.created_at));

  const wantDone = d.wantItems.filter((i) => i.completed).length;
  const wantActive = d.wantItems.filter((i) => !i.completed).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const wantRecent = [...d.wantItems].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 2);

  // Own events, Google Calendar, and homework due today, in time order (all-day first).
  type AgendaItem = { key: string; time: string | null; title: string; sub?: string | null; cancelled?: boolean; homework?: Homework };
  const agenda: AgendaItem[] = [
    ...events.map((e) => ({ key: e.id, time: e.event_time, title: e.title, sub: e.description, cancelled: e.status === "Cancelled" })),
    ...google.map((g) => ({ key: g.id, time: g.date === today ? g.time : null, title: g.title, sub: g.location })),
    ...d.homework.map((h) => {
      const change = classChangeKind(h.title);
      return change
        ? { key: h.id, time: h.due_time, title: classChangeCourse(h.title), sub: change === "cancel" ? "Class cancelled" : "Make-up class", cancelled: change === "cancel" }
        : { key: h.id, time: h.due_time, title: h.title, sub: ["Homework", h.course].filter(Boolean).join(", "), homework: h };
    }),
  ].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 700, color: "var(--foreground)" }}>Good {timeOfDay()}</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>{dateLabel}</p>
        </div>
        <div style={{ background: "var(--accent-soft)", border: "1px solid var(--border)", borderRadius: 14, padding: "14px 18px", maxWidth: 340 }}>
          <p style={{ fontSize: 14, fontStyle: "italic", color: "#6d28d9", lineHeight: 1.5 }}>&quot;{quote.text}&quot;</p>
          <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>— {quote.author}</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 16 }}>
        {([
          { label: "Tasks today", value: `${completedToday}/${todayTasks.length}`, icon: "tasks", color: "var(--primary)" },
          { label: "Habits done", value: `${habitsDoneToday}/${habits.length}`, icon: "habits", color: "#f59e0b" },
          { label: "Best streak", value: `${maxStreak}d`, icon: "flame", color: "#ef4444" },
          { label: "Overall progress", value: `${overallProgress}%`, icon: "chart", color: "#10b981" },
        ] as const).map((s) => (
          <div key={s.label} className="lf-card" style={{ textAlign: "center" }}>
            <div style={{ color: s.color }}><Icon name={s.icon} size={28} /></div>
            <div style={{ fontSize: 28, fontWeight: 600, color: s.color, marginTop: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ columnWidth: 300, columnGap: 20 }}>
        <div className="lf-card" style={tile}>
          <SectionHeader title="To Do Today" icon="today" action="Open" href="/dashboard/today" />
          {d.todayItems.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  {todayDone} of {d.todayItems.length} done
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--primary)" }}>{todayPct}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${todayPct}%`, background: "var(--primary)" }} />
              </div>
            </div>
          )}
          {todaySorted.length === 0 && <EmptyState msg="Nothing planned yet" icon="today" />}
          <Expandable
            items={todaySorted}
            limit={5}
            noun="items"
            render={(item) => (
              <div key={item.id} style={rowStyle}>
                <Check checked={item.completed} color="var(--primary)" round onClick={() => tickToday(item)} label={item.text} />
                <span style={doneText(item.completed)}>{item.text}</span>
              </div>
            )}
          />
        </div>

        <div className="lf-card" style={tile}>
          <SectionHeader title="Today's Tasks" icon="tasks" action="View all" href="/dashboard/tasks" />
          {todayTasks.length === 0 && <EmptyState msg="No tasks due today" icon="tasks" />}
          <Expandable
            items={todayTasks}
            limit={4}
            noun="tasks"
            render={(t) => {
              const [bg, col] = STATUS_COLORS[t.status] ?? STATUS_COLORS["To Do"];
              return (
                <div key={t.id} style={rowStyle}>
                  <Check checked={t.status === "Completed"} color="#10b981" onClick={() => tickTask(t)} label={t.title} />
                  <span style={doneText(t.status === "Completed")}>{t.title}</span>
                  <span className="tag" style={{ background: bg, color: col }}>
                    {t.status}
                  </span>
                </div>
              );
            }}
          />
        </div>

        <div className="lf-card" style={tile}>
          <SectionHeader title="Today's Habits" icon="habits" action="View all" href="/dashboard/habits" />
          {habits.length === 0 && <EmptyState msg="No habits yet" icon="habits" />}
          <Expandable
            items={habits}
            limit={5}
            noun="habits"
            render={(h) => {
              const done = completionSet.has(`${h.id}|${today}`);
              return (
                <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
                  <span style={{ fontSize: 20 }}>{h.emoji}</span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: "var(--foreground)" }}>{h.name}</span>
                  <button
                    type="button"
                    onClick={() => tickHabit(h.id, done)}
                    aria-label={h.name}
                    aria-pressed={done}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: done ? h.color : "transparent",
                      border: `2px solid ${h.color}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      color: "#fff",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    {done && <Icon name="check" size={16} />}
                  </button>
                </div>
              );
            }}
          />
        </div>

        <div className="lf-card" style={tile}>
          <SectionHeader title="Upcoming Events" icon="calendar" action="View all" href="/dashboard/calendar" />
          {googleFailed && <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>Google Calendar didn&apos;t load. Reload the page to try again.</p>}
          {agenda.length === 0 && <EmptyState msg="No events today" icon="calendar" />}
          <Expandable
            items={agenda}
            limit={4}
            noun="events"
            render={(e) => (
              <div key={e.key} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ background: "var(--accent-soft)", color: "var(--primary)", borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 600, height: "fit-content", flexShrink: 0 }}>
                  {e.time?.slice(0, 5) ?? "All day"}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: "var(--foreground)", overflowWrap: "anywhere", textDecoration: e.cancelled || e.homework?.completed ? "line-through" : "none", opacity: e.homework?.completed ? 0.5 : 1 }}>{e.title}</div>
                  {e.sub && <div style={{ fontSize: 12, color: "var(--muted)" }}>{e.sub}</div>}
                </div>
                {e.homework && <Check checked={e.homework.completed} color="var(--primary)" onClick={() => tickHomework(e.homework!)} label={e.title} />}
              </div>
            )}
          />
        </div>

        <div className="lf-card" style={{ ...tile, border: "1px solid #e0f2fe" }}>
          <SectionHeader title="To Do List" icon="todo" action="Open" href="/dashboard/todo" />
          <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
            {[
              { l: "Total", v: d.todoItems.length, c: "#3b82f6" },
              { l: "Done", v: todoDone, c: "#10b981" },
              { l: "Left", v: d.todoItems.length - todoDone, c: "#6366f1" },
            ].map((s) => (
              <div key={s.l} style={{ flex: 1, textAlign: "center", background: "#f0f9ff", borderRadius: 10, padding: "8px 4px" }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: s.c }}>{s.v}</div>
                <div style={{ fontSize: 10, color: "var(--muted)" }}>{s.l}</div>
              </div>
            ))}
          </div>
          {d.todoItems.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span style={{ fontSize: 11, color: "var(--muted)" }}>Progress</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#3b82f6" }}>{todoPct}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${todoPct}%`, background: "#3b82f6" }} />
              </div>
            </div>
          )}
          {todoPending.length === 0 && (
            <EmptyState msg={d.todoItems.length === 0 ? "Nothing added yet" : "All done!"} icon={d.todoItems.length === 0 ? "todo" : "check"} />
          )}
          <Expandable
            items={todoPending}
            limit={3}
            noun="to-dos"
            render={(item) => (
              <div key={item.id} style={rowStyle}>
                <Check checked={item.completed} color="#3b82f6" onClick={() => tickTodo(item)} label={item.text} />
                <span style={doneText(item.completed)}>{item.text}</span>
              </div>
            )}
          />
        </div>

        <div className="lf-card" style={{ ...tile, border: "1px solid var(--primary-soft)" }}>
          <SectionHeader title="Want To Do" icon="want" action="Open" href="/dashboard/wantodo" />
          <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
            {[
              { l: "Goals", v: d.wantItems.length, c: "var(--primary)" },
              { l: "Achieved", v: wantDone, c: "var(--highlight)" },
              { l: "Dreaming", v: d.wantItems.length - wantDone, c: "var(--accent)" },
            ].map((s) => (
              <div key={s.l} style={{ flex: 1, textAlign: "center", background: "var(--primary-soft)", borderRadius: 10, padding: "8px 4px" }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: s.c }}>{s.v}</div>
                <div style={{ fontSize: 10, color: "var(--muted)" }}>{s.l}</div>
              </div>
            ))}
          </div>
          {wantRecent.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 6 }}>Recently added</div>
              {wantRecent.map((i) => (
                <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0" }}>
                  <span
                    style={{
                      fontSize: 10,
                      padding: "2px 8px",
                      borderRadius: 20,
                      background: catColor(i.category) + "20",
                      color: catColor(i.category),
                      fontWeight: 600,
                    }}
                  >
                    {i.category}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--foreground)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.title}</span>
                </div>
              ))}
            </div>
          )}
          {wantActive.length === 0 && (
            <EmptyState msg={d.wantItems.length === 0 ? "Add your first dream" : "All goals achieved!"} icon={d.wantItems.length === 0 ? "cloud" : "trophy"} />
          )}
          <Expandable
            items={wantActive}
            limit={3}
            noun="dreams"
            render={(item) => (
              <div key={item.id} style={rowStyle}>
                <Check checked={item.completed} color={catColor(item.category)} round onClick={() => tickWant(item)} label={item.title} />
                <span style={{ ...doneText(item.completed), overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                <span style={{ fontSize: 10, color: "var(--muted)" }}>{item.category}</span>
              </div>
            )}
          />
        </div>

        <div className="lf-card" style={tile}>
          <SectionHeader title="Today's mood" icon="mood" action="Log mood" href="/dashboard/mood" />
          {todayMood ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
              <span style={{ color: ["#ef4444", "#f97316", "#f59e0b", "#84cc16", "#22c55e"][todayMood.value - 1] }}>
                <Icon name={`mood${todayMood.value}`} size={40} />
              </span>
              {todayMood.note && <div style={{ fontSize: 12, color: "var(--muted)" }}>{todayMood.note}</div>}
            </div>
          ) : (
            <EmptyState msg="No mood logged yet" icon="mood" />
          )}
        </div>

        <div className="lf-card" style={tile}>
          <SectionHeader title="Journal" icon="journal" action="Write" href="/dashboard/journal" />
          {latestJournal ? (
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 8, lineHeight: 1.6 }}>
              <div style={{ fontSize: 11, marginBottom: 4 }}>{latestJournal.date}</div>
              {JOURNAL_TOPICS.filter((t) => latestJournal[t.key]?.trim())
                .slice(0, 2)
                .map((t) => (
                  <div key={t.key} style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", marginBottom: 4 }}>
                    <span style={{ marginRight: 4 }}><Icon name={t.icon} size={14} /></span>
                    {latestJournal[t.key]}
                  </div>
                ))}
              {!JOURNAL_TOPICS.some((t) => latestJournal[t.key]?.trim()) && (
                <div style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>{latestJournal.content}</div>
              )}
            </div>
          ) : (
            <EmptyState msg="No journal entries yet" icon="journal" />
          )}
        </div>
      </div>
    </div>
  );
}
