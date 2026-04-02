export interface JournalEntry {
  id: string;
  content: string;
  createdAt: string;
  summary: string;
  tags: string[];
  relatedEntryIds: string[];
  relatedJournalIds: string[];
  suggestedContent: string | null; // Claudeからの新コンテンツ提案
  analyzed: boolean;
}

export interface JournalData {
  entries: JournalEntry[];
}

const FILE_PATH = ".learning-display/journal.json";

export async function loadJournal(): Promise<JournalData> {
  try {
    const { readTextFile, BaseDirectory } = await import("@tauri-apps/plugin-fs");
    const content = await readTextFile(FILE_PATH, { baseDir: BaseDirectory.Home });
    return JSON.parse(content) as JournalData;
  } catch {
    return { entries: [] };
  }
}

export async function saveJournal(data: JournalData): Promise<void> {
  try {
    const { writeTextFile, mkdir, BaseDirectory } = await import("@tauri-apps/plugin-fs");
    await mkdir(".learning-display", { baseDir: BaseDirectory.Home, recursive: true }).catch(() => {});
    await writeTextFile(FILE_PATH, JSON.stringify(data, null, 2), { baseDir: BaseDirectory.Home });
  } catch (err) {
    console.error("Failed to save journal:", err);
  }
}

export function formatDateFull(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
