"use server";

import { revalidatePath } from "next/cache";
import { toggleHomework } from "./homework/actions";

// Same as ticking it on the Homework page, but Home refreshes too.
export async function toggleHomeworkFromHome(formData: FormData) {
  await toggleHomework(formData);
  revalidatePath("/dashboard");
}
