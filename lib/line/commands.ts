import { localToday } from "@/lib/ical";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * "ช่าง": คนเดียวที่เขียนลงสมุด (Supabase)
 * กุญแจผู้จัดการเปิดได้ทุกแถว ทุกคำสั่งในไฟล์นี้จึงผูกกับ user id ของเจ้าของเสมอ
 */
export type Habit = { id: string; name: string };

function ownerId() {
  const id = process.env.LIFEFLOW_USER_ID;
  if (!id) throw new Error("LINE bot: LIFEFLOW_USER_ID is not set");
  return id;
}

/** อ่านรายชื่อนิสัยล่าสุด นิสัยที่เพิ่งเพิ่มบนเว็บจึงใช้ได้ทันที */
export async function listHabits(): Promise<Habit[]> {
  const { data, error } = await createAdminClient()
    .from("habits")
    .select("id, name")
    .eq("user_id", ownerId())
    .order("created_at");
  if (error) throw new Error(`List habits failed: ${error.message}`);
  return data;
}

/**
 * เช็กอินของวันนี้ คืน false ถ้าเช็กอินไว้อยู่แล้ว
 * habit ต้องมาจาก listHabits() เท่านั้น เพราะตารางนี้ไม่มีคอลัมน์ user_id ให้กรอง
 */
export async function checkInHabit(habit: Habit): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("habit_completions")
    .upsert(
      { habit_id: habit.id, date: localToday() },
      { onConflict: "habit_id,date", ignoreDuplicates: true },
    )
    .select("habit_id");
  if (error) throw new Error(`Check in failed: ${error.message}`);
  return data.length > 0;
}

/** เพิ่มรายการใน Today's Plan ส่งวันที่ไปเอง เพราะค่าเริ่มต้นของตารางใช้เวลา server (UTC) */
export async function addTodayItem(text: string) {
  const { error } = await createAdminClient()
    .from("today_items")
    .insert({ user_id: ownerId(), text, date: localToday() });
  if (error) throw new Error(`Add today item failed: ${error.message}`);
}
