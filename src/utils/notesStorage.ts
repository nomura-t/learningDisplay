/**
 * ノートデータの管理
 * Q&Aとは別に ~/.learning-display/notes.json に保存
 */

export interface NotesData {
  [entryId: string]: {
    content: string;
    updatedAt: string;
  };
}

const NOTES_PATH = ".learning-display/notes.json";

export async function loadNotes(): Promise<NotesData> {
  try {
    const { readTextFile, BaseDirectory } = await import(
      "@tauri-apps/plugin-fs"
    );
    const content = await readTextFile(NOTES_PATH, {
      baseDir: BaseDirectory.Home,
    });
    return JSON.parse(content) as NotesData;
  } catch {
    return {};
  }
}

export async function saveNotes(notes: NotesData): Promise<void> {
  try {
    const { writeTextFile, mkdir, BaseDirectory } = await import(
      "@tauri-apps/plugin-fs"
    );
    await mkdir(".learning-display", {
      baseDir: BaseDirectory.Home,
      recursive: true,
    }).catch(() => {});
    await writeTextFile(NOTES_PATH, JSON.stringify(notes, null, 2), {
      baseDir: BaseDirectory.Home,
    });
  } catch (err) {
    console.error("Failed to save notes:", err);
  }
}
