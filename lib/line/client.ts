import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * ตรวจ "ตราประทับ": LINE เอา Channel Secret มาคำนวณลายเซ็นจากเนื้อข้อความ แล้วแนบมาด้วย
 * เราคำนวณแบบเดียวกันแล้วเทียบ ถ้าไม่ตรงแปลว่าไม่ได้มาจาก LINE หรือข้อความถูกแก้
 * ต้องใช้ข้อความดิบ (raw body) เพราะแปลงเป็น JSON ก่อนแล้วลายเซ็นอาจไม่ตรง
 */
export function isFromLine(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  const received = Buffer.from(signature, "base64");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/** ปุ่มใต้ข้อความ กดแล้ว LINE จะส่ง text แทนการพิมพ์เอง */
export type QuickReply = { label: string; text: string };
export type Reply = { text: string; quickReplies?: QuickReply[] };

// ข้อจำกัดของ LINE: ปุ่มไม่เกิน 13 ปุ่ม ชื่อปุ่มไม่เกิน 20 ตัวอักษร ข้อความที่ปุ่มส่งไม่เกิน 300
const MAX_BUTTONS = 13;
const shorten = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

/** ส่งข้อความตอบกลับ โดยใช้ Access Token เป็น "บัตรพนักงาน" (replyToken ใช้ได้ครั้งเดียว) */
export async function sendReply(replyToken: string, { text, quickReplies = [] }: Reply) {
  const items = quickReplies.slice(0, MAX_BUTTONS).map((button) => ({
    type: "action",
    action: {
      type: "message",
      label: shorten(button.label, 20),
      text: shorten(button.text, 300),
    },
  }));
  const message = {
    type: "text",
    text: shorten(text, 5000),
    ...(items.length ? { quickReply: { items } } : {}),
  };
  const res = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({ replyToken, messages: [message] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`LINE reply failed: ${res.status} ${await res.text()}`);
}
