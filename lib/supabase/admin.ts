import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * "กุญแจผู้จัดการ": ใช้ service role key ซึ่งข้ามกฎ RLS ได้ทุกแถว
 * ใช้เฉพาะฝั่ง server และทุกคำสั่งที่เรียกต้องกรองด้วย user id เอง
 * (บรรทัด server-only ทำให้ build พังทันที ถ้ามีหน้าเว็บฝั่ง browser เผลอ import ไฟล์นี้)
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase admin: URL or SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
