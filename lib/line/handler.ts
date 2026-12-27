import type { QuickReply, Reply } from "./client";
import {
  addHabit,
  addTodayItem,
  checkInHabit,
  completeTodayItems,
  listHabits,
  listOpenTodayItems,
  type Habit,
  type TodayItem,
} from "./commands";
import { chooseCommands, type Command } from "./llm";

const CANNOT_DO =
  "เรื่องนี้บอตทำให้ไม่ได้ ตอนนี้ทำได้แค่ของวันนี้ คือเช็กอินนิสัย เพิ่มหรือติ๊กรายการใน Today's Plan และสร้างนิสัยใหม่ เรื่องอื่นทำบนเว็บได้เลย";

const unique = (names: string[]) => [...new Set(names.map((name) => name.trim()).filter(Boolean))];
/** ใช้เทียบว่าเป็นรายการเดียวกันไหม โดยไม่สนตัวพิมพ์เล็กใหญ่และช่องว่าง */
const sameText = (a: string, b: string) =>
  a.toLowerCase().replace(/\s+/g, "") === b.toLowerCase().replace(/\s+/g, "");

/** "ตัวประสานงาน": อ่านนิสัยและรายการที่ยังไม่เสร็จ ให้หัวหน้าช่างเลือกคำสั่ง แล้วส่งให้ช่างลงมือทำ */
export async function handleMessage(message: string): Promise<Reply> {
  let habits: Habit[];
  let items: TodayItem[];
  let commands: Command[];
  try {
    [habits, items] = await Promise.all([listHabits(), listOpenTodayItems()]);
    commands = await chooseCommands(message, {
      habits: unique(habits.map((habit) => habit.name)),
      items: unique(items.map((item) => item.text)),
    });
  } catch (error) {
    console.error(error);
    return { text: "ตอนนี้ระบบมีปัญหา ยังไม่ได้บันทึกอะไร ลองพิมพ์ใหม่อีกครั้งนะ" };
  }

  // ทำทีละคำสั่ง ถ้ามีอันไหนพลาด อันอื่นยังทำต่อและบอกผลแยกกัน
  const lines: string[] = [];
  for (const command of commands) lines.push(await run(command, habits, items));
  return { text: [...new Set(lines)].join("\n"), quickReplies: commands.flatMap(buttonsFor) };
}

/** ลงมือทำ 1 คำสั่ง แล้วคืนข้อความบอกผลจริง */
async function run(command: Command, habits: Habit[], items: TodayItem[]): Promise<string> {
  switch (command.name) {
    case "ask_user":
      return command.question;
    case "cannot_do":
      return CANNOT_DO;
    case "check_in_habit":
      return checkIn(command.habit, habits);
    case "add_habit": {
      let line = `มีนิสัย "${command.habit}" อยู่แล้ว`;
      let habit = habits.find(({ name }) => sameText(name, command.habit));
      if (!habit) {
        try {
          habit = await addHabit(command.habit, command.emoji, command.color);
          habits.push(habit);
          line = `🌱 สร้างนิสัย "${habit.name}" แล้ว`;
        } catch (error) {
          console.error(error);
          return `❌ สร้างนิสัย "${command.habit}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
        }
      }
      return command.doneToday ? `${line}\n${await checkIn(habit.name, habits)}` : line;
    }
    case "complete_today_item":
      try {
        // ถ้ามีรายการชื่อเดียวกันซ้ำอยู่ ให้ติ๊กทุกอัน
        await completeTodayItems(items.filter((item) => sameText(item.text, command.item)));
        return `✅ ติ๊ก "${command.item}" ใน Today's Plan ว่าเสร็จแล้ว`;
      } catch (error) {
        console.error(error);
        return `❌ ติ๊ก "${command.item}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
      }
    case "add_today_item":
      try {
        if (items.some((item) => sameText(item.text, command.text))) {
          return `มี "${command.text}" ใน Today's Plan อยู่แล้ว`;
        }
        await addTodayItem(command.text);
        return `📝 เพิ่ม "${command.text}" ใน Today's Plan แล้ว`;
      } catch (error) {
        console.error(error);
        return `❌ เพิ่ม "${command.text}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
      }
  }
}

async function checkIn(name: string, habits: Habit[]): Promise<string> {
  try {
    const habit = habits.find((known) => known.name.trim() === name.trim());
    if (!habit) throw new Error("Habit not found");
    const isNew = await checkInHabit(habit);
    return isNew ? `✅ เช็กอิน "${habit.name}" แล้ว` : `วันนี้เช็กอิน "${habit.name}" ไว้แล้ว`;
  } catch (error) {
    console.error(error);
    return `❌ เช็กอิน "${name}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
  }
}

/** บอตจำข้อความก่อนหน้าไม่ได้ ปุ่มจึงส่งประโยคเต็มที่เข้าใจได้ในตัวเอง */
function buttonsFor(command: Command): QuickReply[] {
  if (command.name !== "ask_user") return [];
  if (command.choices.length) {
    return command.choices.map((name) => ({ label: name, text: `วันนี้ทำ "${name}" เสร็จแล้ว` }));
  }
  if (!command.topic) return [];
  return [
    { label: "ทำเสร็จแล้ว", text: `วันนี้ทำ ${command.topic} เสร็จแล้ว` },
    { label: "จะทำวันนี้", text: `วันนี้จะทำ ${command.topic}` },
  ];
}
