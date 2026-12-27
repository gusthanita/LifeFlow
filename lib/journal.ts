export const JOURNAL_TOPICS = [
  { key: "grateful", icon: "gift", label: "3 things I am grateful for today" },
  { key: "felt_most", icon: "heart", label: "What I felt the most today" },
  { key: "achievements", icon: "trophy", label: "Achievements I am proud of" },
  { key: "learned", icon: "bulb", label: "New things I learned today" },
  { key: "worries", icon: "rain", label: "Current worries or anxieties" },
  { key: "tomorrow", icon: "todo", label: "Things to do tomorrow" },
] as const;

export type JournalTopicKey = (typeof JOURNAL_TOPICS)[number]["key"];
