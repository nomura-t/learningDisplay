#!/usr/bin/env node
/**
 * ts-rsエントリとPython/TypeScriptエントリを認知科学フレームワークで更新
 * バックグラウンドのRustエントリ更新完了後に実行すること
 */
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));

function updateAnswer(id, newAnswer, newTags) {
  const entry = data.entries.find(e => e.id === id || e.id.startsWith(id));
  if (!entry) { console.log(`Not found: ${id}`); return; }
  entry.answer = newAnswer;
  if (newTags) entry.tags = newTags;
  console.log(`Updated: ${entry.question.slice(0, 40)}`);
}

// ===== Python リスト内包表記 =====
updateAnswer("b8b5935f", `# Pythonのリスト内包表記

## 前提知識
- Pythonの基本的なfor文とリストの使い方
- **アナロジー**: リスト内包表記は「注文書」のようなもの
  - 共通点: 「何を」「どこから」「条件は」を1行で指定する
  - 相違点: 注文書は人が読むが、リスト内包表記はPythonが即座に実行する

## なぜこれが重要か

**意外な事実**: 多くの場合、リスト内包表記はfor文より**30〜50%高速**。Pythonの内部最適化により、C言語レベルのループに変換されるため。

> **一文まとめ: リスト内包表記とは「for文+appendの3行を1行に圧縮し、さらに高速に動作する」Pythonのリスト生成構文です。**

## まず考えてみよう 🤔

以下の2つのコードは同じ結果を返すでしょうか？

\`\`\`python
# コードA
result = [x * 2 for x in range(5) if x % 2 == 0]

# コードB
result = []
for x in range(5):
    if x % 2 == 0:
        result.append(x * 2)
\`\`\`

---

## 仕組みを理解する

### 直感をつかむ — 注文書フォーマット

\`\`\`mermaid
flowchart LR
    A["[何を"] --> B["for 変数 in どこから"]
    B --> C["if 条件]"]

    style A fill:#42a5f5,color:#fff
    style B fill:#66bb6a,color:#fff
    style C fill:#ff8a65,color:#000
\`\`\`

### パターンを理解する

\`\`\`python
# 基本形: [式 for 変数 in イテラブル]
squares = [x ** 2 for x in range(10)]
# 思考: 「0〜9の各xについて、x**2をリストに入れる」

# 条件付き: [式 for 変数 in イテラブル if 条件]
evens = [x for x in range(20) if x % 2 == 0]
# 思考: 「偶数だけフィルタリングしてリストに」
\`\`\`

### 実践で使う

\`\`\`python
# 文字列処理: 名前リストを大文字に
names = ["alice", "bob", "charlie"]
upper = [name.upper() for name in names]  # ['ALICE', 'BOB', 'CHARLIE']

# ネスト: 2次元→1次元に展開
matrix = [[1,2],[3,4],[5,6]]
flat = [x for row in matrix for x in row]  # [1,2,3,4,5,6]
\`\`\`

## よくある間違い

### 間違い1: ネストの順序を逆にする

\`\`\`python
# ❌ 間違い
flat = [x for x in row for row in matrix]  # NameError!

# ✅ 正しい（外側のforが先）
flat = [x for row in matrix for x in row]
\`\`\`

### 間違い2: 副作用のために使う

\`\`\`python
# ❌ 悪い: リスト内包表記で副作用（リストを捨てている）
[print(x) for x in range(5)]

# ✅ 良い: 副作用にはfor文を使う
for x in range(5):
    print(x)
\`\`\`

## 変化で理解する

| 変更 | 結果 |
|------|------|
| \`if\`を外す | フィルタリングなし（全要素） |
| \`[]\`を\`()\`に | ジェネレータ式（遅延評価、メモリ節約） |
| \`[]\`を\`{}\`に | セット内包表記（重複排除） |
| \`{k:v}\`形式に | 辞書内包表記 |

## 類似概念との比較

| 観点 | for文+append | リスト内包表記 | map+filter |
|------|------------|-------------|-----------|
| 可読性 | 明示的 | 簡潔 | 関数的 |
| 速度 | 遅い | **速い** | 中間 |
| 柔軟性 | 最も高い | 中間 | 低い |

## 確認してみよう

1. 【再生】リスト内包表記の基本構文を「注文書」で説明してみよう
2. 【弁別】\`[]\`と\`()\`で囲んだ場合の違いは？
3. 【転移】辞書内包表記で、リストから「名前→文字数」の辞書を作れますか？
4. 【生成】1〜100の中から3の倍数だけを取り出すリスト内包表記を書いてみよう

> 能動想起メモに自分の言葉で書いてみましょう。`, ["リスト内包表記", "ジェネレータ式", "イテラブル"]);

// ===== TypeScript型定義 =====
updateAnswer("9641e594", `# TypeScriptの型定義（type）

## 前提知識
- JavaScriptの基本的な変数と関数
- **アナロジー**: 型定義は「設計図」
  - 共通点: 設計図がないと何を作っているかわからない。型がないとデータの形がわからない
  - 相違点: 建築の設計図は物理的制約があるが、型定義はコンパイル時にのみ存在する（実行時には消える）

## なぜこれが重要か

JavaScriptは型がないため、\`user.naem\`（typo）のようなバグが**実行するまで見つからない**。TypeScriptの型定義は、このようなバグを**書いた瞬間に検出**する。

> **一文まとめ: 型定義とは「データの形を宣言し、コンパイル時にデータの不整合を検出する」仕組みです。**

## まず考えてみよう 🤔

以下のコード、TypeScriptはエラーを出すでしょうか？

\`\`\`typescript
type User = { name: string; age: number };
const user: User = { name: "Alice", age: 30, email: "a@b.com" };
\`\`\`

---

## 仕組みを理解する

### 直感をつかむ

\`\`\`typescript
// 思考: 「このデータはどんな形をしているか宣言する」
type User = {
  name: string;   // 名前は文字列
  age: number;    // 年齢は数値
  email?: string; // メールはオプショナル（なくてもOK）
};
\`\`\`

### パターンを理解する

\`\`\`mermaid
flowchart TD
    A["type = 型エイリアス"] --> B["オブジェクト型"]
    A --> C["ユニオン型"]
    A --> D["リテラル型"]

    B --> B1["type User = { name: string }"]
    C --> C1["type Result = Success | Error"]
    D --> D1["type Dir = 'north' | 'south'"]
\`\`\`

### 実践で使う — ユニオン型

\`\`\`typescript
// 思考: 「成功か失敗か、2パターンある → ユニオン型で表現」
type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function handle(r: Result<string>) {
  if (r.ok) {
    console.log(r.data);   // 型安全: dataにアクセスできる
  } else {
    console.log(r.error);  // 型安全: errorにアクセスできる
  }
}
\`\`\`

## よくある間違い

### 間違い1: 余分なプロパティ（クイズの答え）

\`\`\`typescript
type User = { name: string; age: number };
const user: User = { name: "Alice", age: 30, email: "a@b.com" };
// ↑ エラー！emailはUser型に存在しない（余分なプロパティチェック）
\`\`\`

### 間違い2: type と interface の混乱

\`\`\`typescript
// どちらもオブジェクト型を定義できるが...
type UserT = { name: string };      // typeはユニオン型も作れる
interface UserI { name: string }     // interfaceはextendsで拡張しやすい
\`\`\`

## 変化で理解する

| 変更 | 結果 |
|------|------|
| \`age: number\` → \`age?: number\` | オプショナルに（なくてもOK） |
| \`type\` → \`interface\` | ほぼ同じだがextendsが使える |
| プロパティ追加 | 既存コードでエラー（型不一致） |

## 確認してみよう

1. 【再生】型定義の目的を「設計図」のアナロジーで説明してみよう
2. 【弁別】typeとinterfaceの使い分けは？
3. 【転移】API レスポンスの型をユニオン型で安全に扱うにはどう書く？
4. 【穴埋め】「TypeScriptの型は___時にのみ存在し、___時には消える」

> 能動想起メモに自分の言葉で書いてみましょう。`, ["型定義", "ユニオン型", "type alias", "構造的型付け"]);

// ===== ts-rs概要 =====
updateAnswer("f2170409", `# ts-rs とは？

## 前提知識
- RustとTypeScriptの基本を知っていること
- **アナロジー**: ts-rsは「自動翻訳機」
  - 共通点: Rustの型定義を入れると、TypeScriptの型定義が出てくる
  - 相違点: 人間の翻訳と違い、100%正確で常に同期される

## なぜこれが重要か

RustでAPIサーバー、TypeScriptでフロントエンドを書く場合、**型の二重定義**が必要になる。手動で同期すると必ずズレる。

> **一文まとめ: ts-rsとは「Rustの型にderiveマクロをつけるだけで、TypeScriptの型定義ファイルを自動生成する」クレートです。**

## まず考えてみよう 🤔

Rustで\`struct User { name: String, age: Option<u32> }\`を定義したら、TypeScriptではどんな型が生成されると思いますか？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["Rust struct\\n#[derive(TS)]"] -->|cargo test| B["TypeScript型定義\\n.tsファイル"]
    B -->|import| C["フロントエンド"]

    style A fill:#deb887,color:#000
    style B fill:#3178c6,color:#fff
    style C fill:#66bb6a,color:#fff
\`\`\`

\`\`\`rust
use ts_rs::TS;
use serde::Serialize;

#[derive(TS, Serialize)]
#[ts(export)]  // cargo test で bindings/User.ts が生成される
struct User {
    name: String,        // → name: string
    age: Option<u32>,    // → age: number | null
}
\`\`\`

## よくある間違い

### 間違い1: \`#[ts(export)]\`を忘れる
\`derive(TS)\`だけではファイルは生成されない。\`#[ts(export)]\`も必要。

### 間違い2: ネスト型にderive(TS)がない
\`struct Order { items: Vec<Item> }\` — \`Item\`にも\`#[derive(TS)]\`が必要。

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Rust + serde"] --> B["ts-rs ★"]
    B --> C["セットアップ"]
    C --> D["Option型"]
    D --> E["Enum変換"]
    E --> F["応用テクニック"]

    style B fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】ts-rsの目的を「自動翻訳機」で説明してみよう
2. 【弁別】ts-rsとAPI自動生成（OpenAPI等）の違いは？
3. 【生成】\`Option<String>\`がTypeScriptで何になるか書いてみよう

> 能動想起メモに自分の言葉で書いてみましょう。`, ["ts-rs", "型自動生成", "serde連携"]);

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Updated Python, TypeScript, ts-rs overview entries");
