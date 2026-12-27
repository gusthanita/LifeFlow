import { chooseCommands, type Command } from "./llm";

// ขั้นที่ 4 ใช้นิสัยสมมติก่อน ขั้นที่ 5 จะเปลี่ยนเป็นรายชื่อจริงจาก Supabase
const SAMPLE_HABITS = ["ออกกำลังกาย", "ดื่มน้ำ", "อ่านหนังสือ", "ทบทวนบทเรียน"];

/** "ตัวประสานงาน": รับข้อความ ส่งให้หัวหน้าช่าง แล้วคืนคำตอบที่จะส่งกลับ LINE */
export async function handleMessage(message: string): Promise<string> {
  try {
    const commands = await chooseCommands(message, SAMPLE_HABITS);
    return commands.map(describe).join("\n");
  } catch (error) {
    console.error(error);
    return "ตอนนี้ระบบมีปัญหา ยังไม่ได้บันทึกอะไร ลองพิมพ์ใหม่อีกครั้งนะ";
  }
}

/** ขั้นนี้แค่บอกว่าเข้าใจว่าอะไร ยังไม่บันทึก */
function describe(command: Command): string {
  switch (command.name) {
    case "check_in_habit":
      return `เข้าใจว่า: เช็กอิน "${command.habit}" (ทดสอบอยู่ ยังไม่บันทึก)`;
    case "add_today_item":
      return `เข้าใจว่า: เพิ่ม "${command.text}" ใน Today's Plan (ทดสอบอยู่ ยังไม่บันทึก)`;
    case "ask_user":
      return command.question;
  }
}
