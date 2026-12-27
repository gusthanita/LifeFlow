# LifeFlow

A personal life-management web app (daily plan, habits, tasks, calendar, homework, mood and journal) with a LINE chatbot that updates it from Thai messages.

Type "วันนี้ออกกำลังกายแล้ว" ("I worked out today") in LINE, and the habit is checked in on the web app.

> **Status: work in progress.** The features below work and are deployed, and I keep developing the app as I use it.

**Stack:** Next.js 16 (App Router), TypeScript, Supabase (Postgres + Auth), Tailwind CSS v4, LINE Messaging API, Gemini API (`gemini-3.5-flash-lite`), Vercel

## LINE chatbot

I built the bot because it is much more convenient when I'm out: I can record something in LINE without opening the web app.

One LINE message creates a habit with its emoji and color, and checks it in for today:

![LINE chat: a Thai message asks for a Body Skincare habit, and the bot confirms it was created and checked in](docs/images/line-create-habit.png)

The result on the web app, in the last row:

![Habit Tracker page with Body Skincare checked in for Monday 28](docs/images/web-habits.webp)

| Message | What the bot does |
| --- | --- |
| วันนี้ออกกำลังกายแล้ว ("I worked out today") | Checks in the matching habit |
| วันนี้จะทำการบ้าน ccna ("I'll do my CCNA homework today") | Adds it to Today's Plan |
| การบ้าน ccna เสร็จสักที ("finally finished the CCNA homework") | Ticks it off in Today's Plan |
| เพิ่มนิสัยนั่งสมาธิ ("add a meditation habit") | Creates a habit, with an optional emoji, color and first check-in |
| Network | Asks back, with quick-reply buttons, because the message is ambiguous |
| ลบนิสัยทั้งหมด ("delete all my habits") | Says it can't do that |

### How a message travels

```mermaid
flowchart TD
    U["LINE app"] -->|"Thai message"| W["Webhook<br/>app/api/line/webhook"]
    W --> S{"Valid signature<br/>and owner's LINE ID?"}
    S -->|"No"| X["Stop: nothing is processed"]
    S -->|"Yes"| H["Handler<br/>lib/line/handler.ts"]
    DB[("Supabase<br/>Postgres")] -->|"habit names and open items"| H
    H -->|"message + allowed names"| G["Gemini<br/>function calling"]
    G -->|"chosen command"| V["Validate the command<br/>lib/line/llm.ts"]
    V --> C["Run it<br/>lib/line/commands.ts"]
    C -->|"write"| DB
    C -->|"result"| R["LINE reply"]
    DB --> WEB["LifeFlow web app"]
```

1. LINE calls the webhook, which checks the signature against the raw request body and ignores everyone except the owner.
2. The handler reads the current habits and open plan items, so anything added on the web is known to the bot immediately.
3. Gemini must answer with a function call from a fixed list. It never writes SQL and has no database access.
4. The code validates the command, runs its own query, and replies with what was actually saved.

### Design decisions

- **The model chooses, the code acts.** Existing habits and plan items are passed as an `enum` and checked again in code. There is no delete command, so neither a misunderstanding nor a prompt injection can delete data.
- **Ask instead of guessing.** Unclear messages lead to a question. The bot keeps no chat history, so each quick-reply button sends a complete sentence.
- **Repeated messages are safe.** The primary key `(habit_id, date)` prevents double check-ins, and an open plan item with the same text is not added twice.
- **"Today" means Bangkok time.** Servers run in UTC, so both the bot and the web app calculate the date in `Asia/Bangkok`.
- **The service role key stays on the server.** It bypasses row-level security, so the module that uses it is marked `server-only`, and the bot only touches rows that belong to the configured owner.

### Evaluation

[`evals/cases.json`](evals/cases.json) has 31 messages with expected results. 10 were written by the app's user before the run, and 21 were added to cover other commands and edge cases. A case passes only if both the command and its details are correct.

| Expected result | Correct |
| --- | --- |
| Check in a habit | 8/8 |
| Add to Today's Plan | 5/5 |
| Tick off a plan item | 3/3 |
| Create a habit | 3/3 |
| Check in and add in one message | 1/1 |
| Ask back | 5/5 |
| Decline an unsupported request | 6/6 |
| **Total** | **31/31** |

This is a single run on 28 December 2026 ([full output](evals/last-run.json)).

**What it doesn't show:** the set is small, and some messages resemble ones used while writing the prompt, so 31/31 is not an estimate of real-world accuracy. It measures command selection only, not the quality of the bot's questions.

One bug from real use shaped the current design: after "I posted on lemon8", the bot added the finished item to the plan again, because the model could not see what was already there. It now receives the open items and can tick them off.

### Limitations

- Single user: one LINE account is linked to one LifeFlow account through environment variables.
- Today only: no past or future dates, and no editing or deleting from LINE.
- No chat memory between messages.
- Habit names, open plan items and the message itself are sent to Gemini. Journal and mood entries are not read by the bot.

## Setup

1. Create a project at [supabase.com](https://supabase.com) and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor to create the tables and row-level security policies.
2. In Supabase → Authentication → Providers, enable **Email** and, optionally, **Google**.
3. Create `.env.local`. Never commit it.

   ```bash
   # Web app
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=

   # LINE chatbot (server only: never add the NEXT_PUBLIC_ prefix)
   LINE_CHANNEL_SECRET=
   LINE_CHANNEL_ACCESS_TOKEN=
   LINE_ALLOWED_USER_ID=        # your LINE user ID, starts with U
   GEMINI_API_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   LIFEFLOW_USER_ID=            # your user ID in Supabase Auth

   # Optional calendar feeds
   MOODLE_ICAL_URL=
   GOOGLE_ICAL_URL=
   ```

4. Install and run, then open `http://localhost:3000`:

   ```bash
   npm install
   npm run dev
   ```

5. To connect LINE, deploy the app with the same environment variables, set the webhook URL to `https://<your-domain>/api/line/webhook` in the LINE Developers Console, and turn on **Use webhook**.

Run the evaluation with Node 22.18 or later. It calls Gemini but never touches Supabase, and takes about 2.5 minutes to stay within the free-tier rate limit:

```bash
node --env-file=.env.local evals/run.mjs
```

## Structure

```
app/
  (auth)/, auth/           login, signup and auth callbacks
  api/line/webhook/        LINE webhook
  dashboard/               one folder per page: today, habits, tasks, calendar, ...
lib/
  line/client.ts           signature check and replies
  line/handler.ts          coordinates one message from start to reply
  line/llm.ts              prompt, function definitions and validation (all Gemini code)
  line/commands.ts         the only bot code that reads or writes Supabase
  supabase/                browser, server and admin clients
docs/images/               README screenshots
evals/                     test messages, scorer and latest result
supabase/schema.sql        tables and row-level security policies
```
