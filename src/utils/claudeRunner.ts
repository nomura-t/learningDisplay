/**
 * Claude Code CLI を非対話モードで実行して結果を取得する
 */

export interface ClaudeResult {
  success: boolean;
  output: string;
  error?: string;
}

export async function runClaude(prompt: string): Promise<ClaudeResult> {
  try {
    const { Command } = await import("@tauri-apps/plugin-shell");
    const { join, homeDir } = await import("@tauri-apps/api/path");
    const home = await homeDir();
    const workDir = await join(home, ".learning-display");

    const command = Command.create("claude", [
      "-p",
      prompt,
      "--output-format", "text",
      "--permission-mode", "bypassPermissions",
    ], {
      cwd: workDir,
    });

    const result = await Promise.race([
      command.execute(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Claude CLI timed out (120s)")), 120_000)
      ),
    ]);

    if (result.code === 0) {
      return { success: true, output: result.stdout.trim() };
    } else {
      return {
        success: false,
        output: "",
        error: result.stderr || `Exit code: ${result.code}`,
      };
    }
  } catch (err) {
    return { success: false, output: "", error: String(err) };
  }
}

// 認知科学フレームワーク（全プロンプト共通）
const COGNITIVE_FRAMEWORK = `
## コンテンツ生成フレームワーク（認知科学ベース・11ステップ）
以下の構造で回答を作成してください：

0. **認知負荷管理**: 1画面1概念、図と説明は隣接、図で示した内容を文章で繰り返さない
1. **前提知識**: 何を知っている必要があるか + アナロジー（共通点と相違点の両方を示す）
2. **認知的フック**: 矛盾・謎・意外な事実で始める。「これがないとどう困るか」を対比で示す
3. **一文まとめ**: > **一文まとめ: [What] + [Why]** の形式。記憶アンカー
4. **まず考えてみよう**: 説明前に予測問題を出す（生産的失敗 — 考えるプロセスが後の理解を深める）
5. **段階的説明**: Mermaid図 + コード例に思考プロセスのコメント（「なぜこう書くのか」）
6. **具体⇄抽象**: 具体例→パターン抽出→抽象原則→新しい具体例に適用
7. **よくある間違い**: 最低2パターン。エラー→なぜ→正解。反直感的な例を含める
8. **変化で理解**: 1要素だけ変えたらどうなるか？（変化理論 — 本質的特徴の発見）
9. **位置づけ**: 前提→本概念→発展のMermaid図。閾概念なら 🔑 マーカーをつける
10. **確認質問**: 4種類（再生・弁別・転移・生成）+ 穴埋め問題
11. **振り返り**: 「詰まった部分は？」「自分の経験で似た場面は？」→ 能動想起メモへ

### メタ設計（ステップ間の相乗効果）
- **予測→驚き→修正**: 「考えてみよう」の答えが反直感的だと最も学習効果が高い
- **三層符号化**: テキスト説明 + Mermaid図 + 自分で書く生成問題のセット
- **精緻化ネットワーク**: 上位概念・下位概念・並列概念・類推概念の4種の結節点を持たせる
- **復習レベル変化**: 確認質問は再生→弁別→転移→生成の順で深くなる

### タグルール
- 禁止: 基礎, 基本, 入門, 型, 関数, 変数, Rust, TypeScript 等の汎用語
- 1エントリ5個以下、3文字以上、具体的な概念名のみ
`;

const ENTRY_FORMAT = `各エントリの形式:
{
  "id": "ランダムUUID",
  "question": "具体的な質問",
  "answer": "認知科学フレームワークに基づくMarkdown回答",
  "tags": ["具体的なタグのみ、禁止タグ不可"],
  "categoryPath": ["適切なカテゴリパス"],
  "timestamp": "現在のISO日時",
  "sourceId": "SOURCE_ID_HERE",
  "relationType": "RELATION_TYPE_HERE"
}`;

const WRITE_STEPS = (dataFilePath: string) => `手順:
1. まず ${dataFilePath} を読み込む
2. entries配列に新しいエントリを追加する（既存エントリは変更しない）
3. lastUpdatedを現在時刻に更新する
4. ファイルを書き戻す
5. 実行した内容を簡潔に報告する`;

export function buildSplitPrompt(
  entryId: string,
  question: string,
  answer: string,
  dataFilePath: string
): string {
  return `以下のQ&Aエントリを、初心者にもわかりやすいように3〜5個の小さなエントリに分割してください。
${COGNITIVE_FRAMEWORK}

元のエントリID: ${entryId}
元の質問: ${question}
元の回答（一部）: ${answer.slice(0, 1500)}

ファイルパス: ${dataFilePath}

${WRITE_STEPS(dataFilePath)}

${ENTRY_FORMAT.replace("SOURCE_ID_HERE", entryId).replace("RELATION_TYPE_HERE", "split")}

重要: sourceIdは必ず "${entryId}" を、relationTypeは必ず "split" を設定してください。`;
}

export function buildPrerequisitePrompt(
  entryId: string,
  question: string,
  answer: string,
  dataFilePath: string
): string {
  return `「${question}」の前提知識となるエントリを3つ作成してください。
初心者がこのトピックを理解するために事前に知っておくべき概念を解説してください。
${COGNITIVE_FRAMEWORK}

元のエントリID: ${entryId}
元の回答（一部）: ${answer.slice(0, 1000)}

ファイルパス: ${dataFilePath}

${WRITE_STEPS(dataFilePath)}

${ENTRY_FORMAT.replace("SOURCE_ID_HERE", entryId).replace("RELATION_TYPE_HERE", "prerequisite")}

重要: sourceIdは必ず "${entryId}" を、relationTypeは必ず "prerequisite" を設定してください。`;
}

export function buildExercisePrompt(
  entryId: string,
  question: string,
  answer: string,
  dataFilePath: string
): string {
  return `「${question}」の実践的な練習問題と解答を3つ作成してエントリとして追加してください。
${COGNITIVE_FRAMEWORK}

元のエントリID: ${entryId}
元の回答（一部）: ${answer.slice(0, 1000)}

ファイルパス: ${dataFilePath}

${WRITE_STEPS(dataFilePath)}

${ENTRY_FORMAT.replace("SOURCE_ID_HERE", entryId).replace("RELATION_TYPE_HERE", "exercise")}

重要: sourceIdは必ず "${entryId}" を、relationTypeは必ず "exercise" を設定してください。`;
}

export function buildFreePrompt(
  instruction: string,
  context: { id: string; question: string; answer: string } | null,
  dataFilePath: string
): string {
  let prompt = `Learning Displayアプリのコンテンツ管理の指示です。
データファイル: ${dataFilePath}
${COGNITIVE_FRAMEWORK}

指示: ${instruction}

`;

  if (context) {
    prompt += `現在表示中のエントリ:
ID: ${context.id}
質問: ${context.question}
回答（冒頭）: ${context.answer.slice(0, 1000)}

`;
  }

  prompt += `${WRITE_STEPS(dataFilePath)}

新しいエントリを追加する場合、元のエントリとの関連がある場合はsourceIdとrelationTypeを設定してください:
- sourceId: 関連元エントリのID
- relationType: "prerequisite"（前提知識）, "split"（分割）, "exercise"（練習問題）のいずれか

${ENTRY_FORMAT}`;

  return prompt;
}
