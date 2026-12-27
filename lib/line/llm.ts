/**
 * "หัวหน้าช่าง": ให้ LLM อ่านข้อความแล้วเขียนใบสั่งงาน (function calling)
 * LLM แค่เลือกคำสั่ง ไม่ได้แตะฐานข้อมูลเอง
 * โค้ดที่คุยกับ Gemini อยู่ในไฟล์นี้ที่เดียว ถ้าจะเปลี่ยนเจ้าให้แก้แค่ไฟล์นี้
 */
const MODEL = "gemini-3.5-flash-lite";

export type Command =
  | { name: "check_in_habit"; habit: string }
  | { name: "add_today_item"; text: string }
  | { name: "ask_user"; question: string; topic: string; habits: string[] }
  | { name: "cannot_do" };

const ASK_AGAIN: Command = {
  name: "ask_user",
  question: "ยังไม่แน่ใจว่าให้ทำอะไร ช่วยบอกอีกทีได้ไหมว่าทำเสร็จแล้ว หรือกำลังจะทำ",
  topic: "",
  habits: [],
};

const INSTRUCTIONS = `คุณเป็นผู้ช่วยของแอป LifeFlow หน้าที่คืออ่านข้อความภาษาไทยแล้วเลือกคำสั่งให้ถูก
- ผู้ใช้บอกว่าทำนิสัยในรายการเสร็จแล้ววันนี้ -> check_in_habit
- ผู้ใช้บอกสิ่งที่จะทำหรือต้องทำวันนี้ -> add_today_item แม้สิ่งนั้นจะตรงกับนิสัยในรายการ
- ไม่ชัดว่าทำแล้วหรือจะทำ, ไม่ตรงกับนิสัยใดในรายการ, ตรงได้หลายนิสัย, บอกว่าไม่ได้ทำ, หรือเป็นเรื่องอื่น -> ask_user
- เป็นของวันอื่นที่ไม่ใช่วันนี้ เช่น เมื่อวาน พรุ่งนี้ -> cannot_do
- ขอให้ลบ แก้ไข ยกเลิก เพิ่มนิสัยใหม่ หรือดูข้อมูล -> cannot_do
- มีแค่คำนามหรือชื่อเรื่องลอยๆ ไม่บอกว่าจะทำหรือทำแล้ว เช่น "รายงาน" -> ask_user
ห้ามเดา ถ้าลังเลให้ใช้ ask_user เสมอ
ถ้าข้อความมีหลายเรื่อง ให้เรียกหนึ่งคำสั่งต่อหนึ่งเรื่อง
คำถามใน ask_user ห้ามมีคำว่า ครับ ค่ะ คะ
ใน ask_user ให้ใส่ topic เฉพาะตอนที่รู้ว่าเรื่องอะไรแต่ไม่รู้ว่าทำแล้วหรือจะทำ และใส่ habits เฉพาะตอนที่บอกว่าทำแล้วแต่ตรงได้หลายนิสัย`;

/** แบบฟอร์มใบสั่งงานที่ LLM เลือกได้ */
function buildTools(habits: string[]) {
  const text = (description: string) => ({ type: "string", description });
  const tool = (name: string, description: string, key: string, value: object) => ({
    name,
    description,
    parameters: { type: "object", properties: { [key]: value }, required: [key] },
  });
  return [
    ...(habits.length
      ? [
          tool("check_in_habit", "เช็กอินนิสัยที่ผู้ใช้ทำเสร็จแล้ววันนี้", "habit", {
            ...text("ชื่อนิสัยตามรายการเท่านั้น"),
            enum: habits,
          }),
        ]
      : []),
    tool(
      "add_today_item",
      "เพิ่มสิ่งที่ผู้ใช้จะทำวันนี้ลงใน Today's Plan",
      "text",
      text("สิ่งที่จะทำ แบบสั้น ตัดคำว่า วันนี้ และ จะ ออก เช่น ทำการบ้าน Network"),
    ),
    {
      name: "ask_user",
      description: "ถามผู้ใช้กลับเมื่อไม่แน่ใจ",
      parameters: {
        type: "object",
        properties: {
          question: text("คำถามสั้นๆ ภาษาไทยแบบเป็นกันเอง ไม่ใช้คำลงท้ายที่บอกเพศ"),
          topic: text("ชื่อเรื่องสั้นๆ ที่ยังไม่รู้ว่าทำแล้วหรือจะทำ เช่น รายงาน"),
          ...(habits.length
            ? {
                habits: {
                  type: "array",
                  description: "นิสัยที่อาจหมายถึง เมื่อผู้ใช้ทำเสร็จแล้วแต่ตรงได้หลายนิสัย",
                  items: { type: "string", enum: habits },
                },
              }
            : {}),
        },
        required: ["question"],
      },
    },
    {
      name: "cannot_do",
      description: "ผู้ใช้ขอสิ่งที่บอตทำไม่ได้ เช่น ลบ แก้ไข ยกเลิก เพิ่มนิสัยใหม่ ดูข้อมูล หรือบันทึกของวันอื่น",
    },
  ];
}

type FunctionCall = { name?: string; args?: Record<string, unknown> };

/** ตรวจใบสั่งงานก่อนส่งต่อ ถ้ากรอกมาไม่ครบหรือไม่มีนิสัยนั้นจริง ให้ถามกลับแทน */
function toCommand({ name, args = {} }: FunctionCall, habits: string[]): Command {
  const value = (key: string) => (typeof args[key] === "string" ? args[key].trim() : "");
  if (name === "check_in_habit" && habits.includes(value("habit"))) {
    return { name, habit: value("habit") };
  }
  if (name === "add_today_item" && value("text")) return { name, text: value("text") };
  if (name === "ask_user" && value("question")) {
    const choices = Array.isArray(args.habits) ? args.habits : [];
    return {
      name,
      question: value("question"),
      topic: value("topic"),
      habits: habits.filter((habit) => choices.includes(habit)),
    };
  }
  if (name === "cannot_do") return { name };
  return ASK_AGAIN;
}

const MAX_TRIES = 3;

/** ส่งคำขอไปหา Gemini ถ้าฝั่งเขาขัดข้องชั่วคราว (5xx) ให้รอแล้วลองใหม่ */
async function callGemini(body: object): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (res.ok) return res;
    if (res.status < 500 || attempt === MAX_TRIES) {
      throw new Error(`Gemini failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}

export async function chooseCommands(message: string, habits: string[]): Promise<Command[]> {
  const res = await callGemini({
    systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
    contents: [{ role: "user", parts: [{ text: message }] }],
    tools: [{ functionDeclarations: buildTools(habits) }],
    // ANY = ต้องตอบเป็นใบสั่งงานเสมอ ห้ามตอบเป็นข้อความลอยๆ
    toolConfig: { functionCallingConfig: { mode: "ANY" } },
  });

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { functionCall?: FunctionCall }[] } }[];
  };
  const calls = (data.candidates?.[0]?.content?.parts ?? []).flatMap((p) => p.functionCall ?? []);
  return calls.length ? calls.map((call) => toCommand(call, habits)) : [ASK_AGAIN];
}
