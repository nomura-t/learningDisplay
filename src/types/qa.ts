export type RelationType = "prerequisite" | "split" | "exercise";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type BloomLevel = "remember" | "understand" | "apply" | "analyze" | "evaluate" | "create";

export interface QAEntry {
  id: string;
  question: string;
  answer: string;
  tags: string[];
  categoryPath: string[];
  timestamp: string;
  sourceId?: string;           // 生成元エントリのID
  relationType?: RelationType; // 関係の種類
  difficulty?: DifficultyLevel; // 難易度
  bloomLevel?: BloomLevel;     // Bloom's Taxonomy レベル
}

export interface QADataFile {
  version: number;
  entries: QAEntry[];
  lastUpdated: string;
}

export interface TreeNode {
  name: string;
  path: string[];
  children: TreeNode[];
  entries: QAEntry[];
}
