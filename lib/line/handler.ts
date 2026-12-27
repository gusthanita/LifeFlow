import type { QuickReply, Reply } from "./client";
import { addTodayItem, checkInHabit, listHabits, type Habit } from "./commands";
import { chooseCommands, type Command } from "./llm";

const CANNOT_DO =
  "เรื่องนี้บอตทำให้ไม่ได้ ตอนนี้ทำได้แค่ของวันนี้ คือเช็กอินนิสัย กับเพิ่มรายการใน Today's Plan เรื่องอื่นทำบนเว็บได้เลย";

/** "ตัวประสานงาน": อ่านรายชื่อนิสัย ให้หัวหน้าช่างเลือกคำสั่ง แล้วส่งให้ช่างลงมือทำ */
export async function handleMessage(message: string): Promise<Reply> {
  let habits: Habit[];
  let commands: Command[];
  try {
    habits = await listHabits();
    commands = await chooseCommands(message, [...new Set(habits.map((habit) => habit.name))]);
  } catch (error) {
    console.error(error);
    return { text: "ตอนนี้ระบบมีปัญหา ยังไม่ได้บันทึกอะไร ลองพิมพ์ใหม่อีกครั้งนะ" };
  }

  // ทำทีละคำสั่ง ถ้ามีอันไหนพลาด อันอื่นยังทำต่อและบอกผลแยกกัน
  const lines: string[] = [];
  for (const command of commands) lines.push(await run(command, habits));
  return { text: [...new Set(lines)].join("\n"), quickReplies: commands.flatMap(buttonsFor) };
}

/** ลงมือทำ 1 คำสั่ง แล้วคืนข้อความบอกผลจริง */
async function run(command: Command, habits: Habit[]): Promise<string> {
  switch (command.name) {
    case "ask_user":
      return command.question;
    case "cannot_do":
      return CANNOT_DO;
    case "check_in_habit":
      try {
        const habit = habits.find(({ name }) => name === command.habit);
        if (!habit) throw new Error("Habit not found");
        const isNew = await checkInHabit(habit);
        return isNew ? `✅ เช็กอิน "${habit.name}" แล้ว` : `วันนี้เช็กอิน "${habit.name}" ไว้แล้ว`;
      } catch (error) {
        console.error(error);
        return `❌ เช็กอิน "${command.habit}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
      }
    case "add_today_item":
      try {
        await addTodayItem(command.text);
        return `📝 เพิ่ม "${command.text}" ใน Today's Plan แล้ว`;
      } catch (error) {
        console.error(error);
        return `❌ เพิ่ม "${command.text}" ไม่สำเร็จ ลองใหม่อีกครั้งนะ`;
      }
  }
}

/** บอตจำข้อความก่อนหน้าไม่ได้ ปุ่มจึงส่งประโยคเต็มที่เข้าใจได้ในตัวเอง */
function buttonsFor(command: Command): QuickReply[] {
  if (command.name !== "ask_user") return [];
  if (command.habits.length) {
    return command.habits.map((name) => ({ label: name, text: `วันนี้ทำ "${name}" เสร็จแล้ว` }));
  }
  if (!command.topic) return [];
  return [
    { label: "ทำเสร็จแล้ว", text: `วันนี้ทำ ${command.topic} เสร็จแล้ว` },
    { label: "จะทำวันนี้", text: `วันนี้จะทำ ${command.topic}` },
  ];
}
