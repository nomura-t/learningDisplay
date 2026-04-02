import type { QADataFile } from "../types/qa";

const DATA_PATH = ".learning-display/data.json";

export async function loadQAData(): Promise<QADataFile> {
  try {
    const { readTextFile, BaseDirectory } = await import(
      "@tauri-apps/plugin-fs"
    );
    const content = await readTextFile(DATA_PATH, {
      baseDir: BaseDirectory.Home,
    });
    return JSON.parse(content) as QADataFile;
  } catch {
    return { version: 1, entries: [], lastUpdated: new Date().toISOString() };
  }
}

export async function checkDataFileExists(): Promise<boolean> {
  try {
    const { exists, BaseDirectory } = await import("@tauri-apps/plugin-fs");
    return await exists(DATA_PATH, { baseDir: BaseDirectory.Home });
  } catch {
    return false;
  }
}
