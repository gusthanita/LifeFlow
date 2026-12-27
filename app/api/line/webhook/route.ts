import { isFromLine, replyText } from "@/lib/line/client";
import { handleMessage } from "@/lib/line/handler";

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { userId?: string };
  message?: { type: string; text?: string };
};

/** "กระดิ่งหน้าร้าน": LINE เรียก URL นี้ทุกครั้งที่มีคนส่งข้อความหาบอต */
export async function POST(request: Request) {
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret) {
    console.error("LINE webhook: LINE_CHANNEL_SECRET is not set");
    return new Response("Not configured", { status: 500 });
  }

  // 1. ตรวจตราประทับก่อนทำอย่างอื่นเสมอ
  const rawBody = await request.text();
  if (!isFromLine(rawBody, request.headers.get("x-line-signature"), secret)) {
    return new Response("Invalid signature", { status: 401 });
  }

  const { events = [] } = JSON.parse(rawBody) as { events?: LineEvent[] };
  await Promise.all(events.map(handleEvent));
  return new Response("OK");
}

async function handleEvent(event: LineEvent) {
  // 2. รับคำสั่งจากเจ้าของเท่านั้น
  const allowed = process.env.LINE_ALLOWED_USER_ID;
  if (!allowed || event.source?.userId !== allowed) return;

  // 3. ตอนนี้รับเฉพาะข้อความตัวอักษร (ไม่รับสติกเกอร์หรือรูป)
  if (event.type !== "message" || event.message?.type !== "text") return;
  if (!event.replyToken || !event.message.text) return;

  // 4. ให้ตัวประสานงานคิดคำตอบ แล้วส่งกลับไป
  try {
    await replyText(event.replyToken, await handleMessage(event.message.text));
  } catch (error) {
    console.error(error);
  }
}
