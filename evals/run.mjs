// "ข้อสอบของหัวหน้าช่าง": วัดว่า LLM เลือกคำสั่งถูกกี่ข้อ ไม่แตะ Supabase
// รัน: node --env-file=.env.local evals/run.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { chooseCommands } from "../lib/line/llm.ts";

const { habits, items, cases } = JSON.parse(readFileSync(new URL("cases.json", import.meta.url)));
const GAP_MS = 4500; // free tier จำกัดจำนวนครั้งต่อนาที
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const flat = (text) => text.toLowerCase().replace(/\s+/g, "");

const split = (label) => {
  const i = label.indexOf(":");
  return i < 0 ? [label, ""] : [label.slice(0, i), label.slice(i + 1)];
};
/** นิสัยใหม่ตรวจ 4 อย่าง: ชื่อ|อิโมจิ|ระบุสีไหม|ทำแล้ววันนี้ไหม ("-" คือไม่ได้ระบุ) */
const argOf = (c) =>
  c.name === "add_habit"
    ? [c.habit, c.emoji || "-", c.color ? "color" : "-", c.doneToday ? "done" : "-"].join("|")
    : (c.habit ?? c.item ?? c.text ?? "");
/** ข้อความที่เพิ่มใหม่ขอแค่มีคำสำคัญ ส่วนชื่อนิสัยและรายการต้องตรงเป๊ะ */
const argOk = (name, want, got) =>
  !want || (name === "add_today_item" ? flat(got).includes(flat(want)) : want === got);

function matches(option, got, withArgs) {
  const left = [...got];
  return option.length === got.length && option.every((label) => {
    const [name, want] = split(label);
    const i = left.findIndex((c) => c.name === name && (!withArgs || argOk(name, want, argOf(c))));
    if (i >= 0) left.splice(i, 1);
    return i >= 0;
  });
}

async function answer(text) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await chooseCommands(text, { habits, items });
    } catch (error) {
      if (attempt === 3 || !/ 429 /.test(String(error))) throw error;
      await sleep(30_000);
    }
  }
}

const results = await Promise.all(
  cases.map(async ({ by, text, expect }, i) => {
    await sleep(i * GAP_MS);
    try {
      const got = await answer(text);
      return {
        by, text, expect,
        got: got.map((c) => [c.name, argOf(c)].filter(Boolean).join(":")),
        question: got.find((c) => c.question)?.question,
        color: got.find((c) => c.color)?.color,
        command: expect.some((option) => matches(option, got, false)),
        full: expect.some((option) => matches(option, got, true)),
      };
    } catch (error) {
      return { by, text, expect, error: String(error).slice(0, 200) };
    }
  }),
);

const scored = results.filter((r) => !r.error);
const count = (list, key) => `${list.filter((r) => r[key]).length}/${list.length}`;
for (const r of results) {
  if (r.error) console.log(`ERROR ${r.text}\n      ${r.error}`);
  else console.log(`${r.full ? "ok   " : "WRONG"} ${r.text}${r.full ? "" : `\n      want ${JSON.stringify(r.expect)}\n      got  ${JSON.stringify(r.got)} ${r.question ?? ""}`}`);
}
console.log("\nby expected command:");
for (const name of [...new Set(cases.map((c) => c.expect[0].map((l) => split(l)[0]).join("+")))]) {
  console.log(`  ${name}: ${count(scored.filter((r) => r.expect[0].map((l) => split(l)[0]).join("+") === name), "full")}`);
}
console.log(`user's sentences: ${count(scored.filter((r) => r.by === "user"), "full")}`);
console.log(`correct command: ${count(scored, "command")}`);
console.log(`correct command and details: ${count(scored, "full")}`);
console.log(`errors (not scored): ${results.length - scored.length}`);
writeFileSync(new URL("last-run.json", import.meta.url), JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
