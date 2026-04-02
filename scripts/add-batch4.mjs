#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 7. Rustスライス =====
add({ question: "Rustのスライスとは？データの一部を効率的に参照する", tags: ["スライス", "&[T]", "&str", "借用ビュー"], categoryPath: ["Rust", "型システム", "スライス"],
answer: `# Rustのスライス

## 前提知識
- 参照（&T）と借用の基本
- **アナロジー**: スライスは「窓」。壁（データ全体）に窓（スライス）を開けて、一部だけ見る。壁自体はコピーしない

## なぜこれが重要か

Vec全体を関数に渡すと所有権が移る。スライスなら**データをコピーせず一部だけ借用**できる。\`&str\`は実はStringのスライス。

> **一文まとめ: スライスとは「連続データの一部への参照」であり、所有権を移さずにデータの一部を安全に借用する仕組みです。**

## まず考えてみよう 🤔

\`\`\`rust
let v = vec![1, 2, 3, 4, 5];
let s = &v[1..4];
// sの型は何？sを変更するとvも変わる？
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    V["Vec [1,2,3,4,5]"]
    S["スライス &v[1..4]"] -->|ポインタ+長さ| V
    S -.-> |"見えるのは"| D["[2,3,4]"]

    style S fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
let v = vec![10, 20, 30, 40, 50];

let all = &v[..];      // 全体のスライス: [10,20,30,40,50]
let mid = &v[1..4];    // インデックス1〜3: [20,30,40]
let first = &v[..2];   // 最初の2つ: [10,20]
let last = &v[3..];    // 3以降: [40,50]

// &str は &String のスライス
let s = String::from("hello world");
let hello: &str = &s[0..5]; // "hello"
\`\`\`

### 関数でスライスを受け取る

\`\`\`rust
// 思考: 「Vec全体でもスライスでも受け取れる柔軟な関数」
fn sum(numbers: &[i32]) -> i32 {
    numbers.iter().sum()
}

let v = vec![1, 2, 3];
sum(&v);        // Vec → スライスに自動変換
sum(&v[0..2]);  // 一部だけ渡すことも可能
sum(&[4, 5, 6]); // 配列リテラルも渡せる
\`\`\`

## よくある間違い

### 間違い1: スライスで元データを変更しようとする
\`\`\`rust
let v = vec![1, 2, 3];
let s = &v[..];
// s[0] = 10; // エラー！不変スライスは変更不可
let s = &mut v[..]; // 可変スライスが必要
\`\`\`

### 間違い2: 範囲外アクセス
\`\`\`rust
let v = vec![1, 2, 3];
let s = &v[0..5]; // パニック！範囲外
\`\`\`

## 変化で理解する

| 変更 | 型 | 効果 |
|------|-----|------|
| \`&v\` → \`&v[1..3]\` | \`&[T]\` | 一部だけ参照 |
| \`&v[..]\` → \`&mut v[..]\` | \`&mut [T]\` | 変更可能に |
| \`String\` → \`&str\` | スライス | 所有権を移さない |

## 確認してみよう

1. 【再生】スライスを「窓」のアナロジーで説明してみよう
2. 【弁別】\`&Vec<i32>\`と\`&[i32]\`の違いは？関数の引数にはどちらが良い？
3. 【穴埋め】「\`&str\`は___のスライスであり、データを___せずに一部を___する」

> 振り返り: \`&str\`がスライスだとわかると、Rustの文字列関連のエラーが全て理解できます`
});

// ===== 8. Rust async/await =====
add({ question: "Rustのasync/awaitとFuture：非同期処理の仕組み", tags: ["async/await", "Future", "tokio", "非同期ランタイム"], categoryPath: ["Rust", "非同期処理"],
answer: `# Rustのasync/awaitとFuture

## 前提知識
- JavaScriptのPromise/async-awaitを理解していると対比しやすい
- Rustの所有権と借用
- **アナロジー**: Futureは「注文伝票」。注文（処理の開始）→伝票発行（Future作成）→料理ができたら受け取る（.await）。ただしRustでは**伝票を誰かがポーリングしないと料理が始まらない**

## なぜこれが重要か

**意外な事実**: Rustの\`async fn\`を呼んでも**何も実行されない**。Futureを\`.await\`するか、ランタイム（tokio等）に渡して初めて動く。JSのPromiseとの最大の違い。

> **一文まとめ: RustのFutureは「.awaitされるまで何もしない遅延評価の非同期処理」であり、ゼロコスト抽象化のためにランタイムが明示的に必要です。**

## まず考えてみよう 🤔

\`\`\`rust
async fn fetch_data() -> String { "hello".to_string() }

fn main() {
    let future = fetch_data(); // これだけで実行される？
}
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["async fn を呼ぶ"] --> B["Future が返される\\n（まだ実行されない）"]
    B --> C{".await する？"}
    C -->|Yes| D["ランタイムが\\nポーリングして実行"]
    C -->|No| E["何も起きない！"]

    style E fill:#ef5350,color:#fff
    style D fill:#66bb6a,color:#fff
\`\`\`

### JSとの決定的な違い

| 特徴 | JavaScript Promise | Rust Future |
|------|-------------------|-------------|
| 作成時に実行 | ✅ 即座に開始 | ❌ **awaitまで開始しない** |
| ランタイム | エンジン内蔵 | **明示的に必要**（tokio等） |
| キャンセル | 不可 | Futureをドロップで**キャンセル可能** |

\`\`\`rust
use tokio; // ランタイムが必要

#[tokio::main]  // main関数を非同期ランタイムで実行
async fn main() {
    let data = fetch_data().await; // ここで初めて実行される
    println!("{data}");
}

async fn fetch_data() -> String {
    // 思考: 「この関数はFutureを返す。.awaitで結果を取り出す」
    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    "hello".to_string()
}
\`\`\`

## よくある間違い

### 間違い1: ランタイムなしでasyncを使おうとする
\`\`\`rust
fn main() {
    let data = fetch_data().await; // エラー！mainはasyncではない
}
\`\`\`
**解決**: \`#[tokio::main]\`をつけるか、\`tokio::runtime::Runtime\`を手動で作る。

### 間違い2: Futureを作っただけで実行されると思う
JSの感覚で\`let f = async_fn();\`だけ書いても何も起きない。

## 確認してみよう

1. 【再生】RustのFutureとJSのPromiseの最大の違いは何か説明してみよう
2. 【弁別】なぜRustは「ランタイムが標準搭載されていない」設計を選んだ？
3. 【穴埋め】「RustのFutureは___されるまで何も___ない。___が明示的に必要」

> 🔑 閾概念: 「awaitするまで動かない」を理解すると、Rustの非同期コードの設計思想が見えてきます`
});

// ===== 9. HTTP/REST/JSON =====
add({ question: "HTTP, REST, JSONとは？Web APIの3つの基礎", tags: ["HTTP", "REST", "JSON", "Web API"], categoryPath: ["プログラミング", "Web基礎", "HTTP/REST/JSON"],
answer: `# HTTP, REST, JSON

## 前提知識
- Webブラウザでページが表示される仕組みの大まかな理解
- **アナロジー**: HTTPは「手紙のやり取り」、RESTは「手紙の書き方ルール」、JSONは「手紙の中身のフォーマット」

## なぜこれが重要か

**意外な事実**: 世界のインターネットトラフィックの大部分がHTTPで流れ、モダンなWebアプリのほぼ100%がJSON形式でデータをやり取りしている。

> **一文まとめ: HTTPは「通信の手段」、RESTは「APIの設計ルール」、JSONは「データの形式」であり、この3つがWeb APIの基盤です。**

## まず考えてみよう 🤔

ブラウザでGoogleを開いた時、裏側で何が起きている？

---

## 仕組みを理解する

\`\`\`mermaid
sequenceDiagram
    participant C as クライアント
    participant S as サーバー

    C->>S: HTTP リクエスト（GET /api/users）
    S->>C: HTTP レスポンス（200 OK + JSON）
    Note over C,S: この1往復がHTTP通信
\`\`\`

### HTTP メソッド（RESTの基本）

| メソッド | 意味 | 例 |
|---------|------|-----|
| GET | 取得 | ユーザー一覧を取得 |
| POST | 作成 | 新しいユーザーを作成 |
| PUT | 全体更新 | ユーザー情報を丸ごと更新 |
| PATCH | 部分更新 | 名前だけ変更 |
| DELETE | 削除 | ユーザーを削除 |

### JSON（データ形式）

\`\`\`json
{
  "name": "Alice",
  "age": 30,
  "skills": ["Rust", "TypeScript"],
  "active": true
}
\`\`\`

### RESTful URL設計

\`\`\`
GET    /api/users       → ユーザー一覧
GET    /api/users/123   → ID=123のユーザー
POST   /api/users       → ユーザー作成
PUT    /api/users/123   → ユーザー更新
DELETE /api/users/123   → ユーザー削除
\`\`\`

## よくある間違い

### 間違い1: GETでデータを変更する
GETは「副作用なし」が原則。\`GET /api/deleteUser/123\` はREST違反。

### 間違い2: ステータスコードを無視する
200=成功、404=見つからない、500=サーバーエラー。常に200を返すのは悪い設計。

## 確認してみよう

1. 【再生】HTTP, REST, JSONの役割を「手紙」のアナロジーで説明してみよう
2. 【弁別】PUTとPATCHの違いは？
3. 【転移】ts-rsで生成した型はREST APIのどこで使われる？

> 振り返り: この3つを理解すると、フロントエンドとバックエンドの接点が見えるようになります`
});

// ===== 10. 型推論の仕組み =====
add({ question: "型推論とは？コンパイラが型を自動推測する仕組み", tags: ["型推論", "コンパイラ", "タイプチェッカー", "推論アルゴリズム"], categoryPath: ["プログラミング", "基礎理論", "型推論"],
answer: `# 型推論

## 前提知識
- 静的型付けの基本（型注釈を書いた経験）
- **アナロジー**: 型推論は「名探偵の推理」。手がかり（コードの使い方）から犯人（型）を特定する

## なぜこれが重要か

**意外な事実**: Rustは型注釈を省略しても、ほとんどの場合コンパイラが**正確に型を推論**できる。明示的に書く必要があるのは関数シグネチャくらい。

> **一文まとめ: 型推論とは「コードの文脈からコンパイラが自動的に型を決定する」仕組みであり、型安全性を維持しながら記述量を大幅に削減します。**

## まず考えてみよう 🤔

\`\`\`rust
let x = 5;           // xの型は何？
let y = 5.0;         // yの型は何？
let v = vec![1,2,3]; // vの型は何？
let s = "hello";     // sの型は何？
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["let x = 5"] --> B["リテラル5 → 整数型"]
    B --> C["使い方を確認"]
    C --> D{他にヒントは？}
    D -->|"x + 1.0 と使われた"| E["f64と推論"]
    D -->|"配列インデックスに使われた"| F["usizeと推論"]
    D -->|"ヒントなし"| G["デフォルトi32と推論"]

    style G fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
let x = 5;                    // i32（デフォルト）
let y = 5.0;                  // f64（デフォルト）
let v = vec![1, 2, 3];        // Vec<i32>
let s = "hello";              // &str

// 使い方から推論される例
let mut v = Vec::new();       // この時点ではVec<?>
v.push(42);                   // ここでVec<i32>と確定！
\`\`\`

### TypeScriptの型推論

\`\`\`typescript
const x = 5;                  // number
const s = "hello";            // "hello"（リテラル型！）
let s2 = "hello";             // string（letなので広い型）

// 戻り値も推論される
function add(a: number, b: number) {
  return a + b;               // 戻り値はnumberと推論
}
\`\`\`

## よくある間違い

### 間違い1: 型注釈を全部書く
\`\`\`rust
// 冗長（コンパイラが推論できる）
let x: i32 = 5;
let v: Vec<i32> = vec![1, 2, 3];

// 十分（推論に任せる）
let x = 5;
let v = vec![1, 2, 3];
\`\`\`

### 間違い2: 推論できない場所で省略する
\`\`\`rust
// エラー！collect先の型は推論できない
let v = (0..10).collect(); // 何に集める？Vec? HashSet?
let v: Vec<i32> = (0..10).collect(); // 型注釈が必要
\`\`\`

## 変化で理解する

| 言語 | 推論の強さ | 関数シグネチャ |
|------|----------|-------------|
| Rust | 非常に強い | 明示必須 |
| TypeScript | 強い | 引数は必須、戻り値は推論 |
| Python(型ヒント) | 弱い | すべてオプショナル |
| Haskell | 最も強い | 省略可能 |

## 確認してみよう

1. 【再生】型推論を「名探偵の推理」で説明してみよう
2. 【弁別】Rustで型注釈が必要な場面と不要な場面の違いは？
3. 【穴埋め】「型推論はコードの___から___が自動的に型を___する仕組み」

> 振り返り: 型推論を理解すると「なぜここに型注釈が必要なのか」が論理的に説明できるようになります`
});

// ===== 11. Git基礎 =====
add({ question: "Gitとは？コードの変更履歴を安全に管理する仕組み", tags: ["Git", "コミット", "ブランチ", "バージョン管理"], categoryPath: ["ツール", "Git"],
answer: `# Gitの基礎

## 前提知識
- ファイルの保存・編集の経験
- **アナロジー**: Gitは「タイムマシン付きノート」。いつでも過去の状態に戻れる。複数人が同時に別のページ（ブランチ）で書いて、後で合体できる

## なぜこれが重要か

**意外な事実**: Linus Torvalds（Linuxの作者）がGitを作ったのは**たった2週間**。既存のバージョン管理ツールに不満だったため。

> **一文まとめ: Gitとは「コードの変更履歴をスナップショットとして記録し、任意の時点に戻ったり、並行して複数の変更を進めたりできる」バージョン管理システムです。**

## まず考えてみよう 🤔

3人で同じファイルを同時に編集している。どうやって変更を統合する？

---

## 仕組みを理解する

\`\`\`mermaid
gitGraph
    commit id: "初期コミット"
    commit id: "機能A追加"
    branch feature-b
    commit id: "機能B開発中"
    checkout main
    commit id: "バグ修正"
    checkout feature-b
    commit id: "機能B完成"
    checkout main
    merge feature-b id: "機能Bをマージ"
\`\`\`

### 基本コマンド

| コマンド | 何をする | アナロジー |
|---------|---------|----------|
| \`git init\` | リポジトリ作成 | ノートを用意 |
| \`git add\` | 変更をステージ | 下書きに赤ペンでマーク |
| \`git commit\` | 変更を記録 | ページを確定（スナップショット） |
| \`git branch\` | ブランチ作成 | 新しいページを開く |
| \`git merge\` | ブランチ統合 | ページを合体 |
| \`git log\` | 履歴を見る | 過去のページをめくる |

\`\`\`bash
# 典型的なワークフロー
git checkout -b feature/login  # 新しいブランチで開発
# ... コードを書く ...
git add src/login.ts           # 変更をステージ
git commit -m "ログイン機能を追加"  # コミット
git checkout main              # mainに戻る
git merge feature/login        # 統合
\`\`\`

## よくある間違い

### 間違い1: コミットが大きすぎる
「3日分の変更を1コミット」→ 何が変わったかわからない。**1つの論理的変更 = 1コミット**。

### 間違い2: mainに直接コミット
チーム開発では**ブランチを切ってPull Request**が基本。mainは常に動く状態を保つ。

## 確認してみよう

1. 【再生】Gitの基本操作をadd→commit→push の流れで説明してみよう
2. 【弁別】\`git add\`と\`git commit\`の違いは？なぜ2段階？
3. 【転移】このLearning Displayアプリのdata.jsonをGitで管理するとどんなメリットがある？

> 振り返り: Gitを理解すると「間違えても戻せる」安心感でコードを書く速度が上がります`
});

// ===== 12. デバッグ手法 =====
add({ question: "デバッグの技術：問題を効率的に見つける思考法", tags: ["デバッグ", "二分探索法", "ラバーダック", "ログ活用"], categoryPath: ["プログラミング", "実践スキル", "デバッグ"],
answer: `# デバッグの技術

## 前提知識
- プログラミングの基本経験（バグに遭遇した経験）
- **アナロジー**: デバッグは「医者の診断」。症状（エラー）を観察し、原因を絞り込み、治療（修正）する

## なぜこれが重要か

**意外な事実**: プログラマーは**時間の50%をデバッグに費やす**という調査結果がある。デバッグスキルは開発速度を直接左右する。

> **一文まとめ: デバッグとは「再現→仮説→検証→修正」のサイクルを高速に回す技術であり、二分探索法・ラバーダック・ログの3つが最も効果的です。**

## まず考えてみよう 🤔

100行のコードのどこかにバグがある。最も効率的に見つけるには？

---

## 仕組みを理解する

### デバッグの4ステップ

\`\`\`mermaid
flowchart TD
    A["1. 再現\\nバグを確実に再現する"] --> B["2. 仮説\\n原因の候補を絞る"]
    B --> C["3. 検証\\n仮説をテストする"]
    C --> D{合ってた？}
    D -->|Yes| E["4. 修正\\n原因を直す"]
    D -->|No| B

    style A fill:#42a5f5,color:#fff
    style E fill:#66bb6a,color:#fff
\`\`\`

### 3つの武器

**1. 二分探索法**: 100行のコードの50行目にログを入れる → 前半か後半かわかる → 半分に絞る → 繰り返し。**7回で128行のコードの原因行を特定**できる。

**2. ラバーダックデバッグ**: コードを1行ずつゴム製のアヒルに説明する。「この行は...あれ？なぜこうなっているんだ？」→ 説明できない箇所 = バグの場所。

**3. ログの活用**:
\`\`\`javascript
// ❌ 悪い: 意味のないログ
console.log("here");
console.log(data);

// ✅ 良い: 状態遷移がわかるログ
console.log("[fetchUser] 開始 id=", userId);
console.log("[fetchUser] 結果:", { status: res.status, data });
console.log("[fetchUser] 完了 elapsed:", Date.now() - start, "ms");
\`\`\`

## よくある間違い

### 間違い1: 原因を推測して直接修正する
「たぶんここが原因」で修正 → 実は別の場所 → 新たなバグ。**再現→仮説→検証**のサイクルを飛ばさない。

### 間違い2: 一度に複数箇所を変更する
「AとBとCを一気に変えた → バグが消えた → どれが原因かわからない」。**1つずつ変える**。

## 確認してみよう

1. 【再生】デバッグの4ステップを「医者の診断」で説明してみよう
2. 【弁別】printデバッグとデバッガー（breakpoint）の使い分けは？
3. 【転移】最近遭遇したバグに、二分探索法を適用するとどうなった？

> 振り返り: デバッグ力 = 問題を分割する力。これは所有権の「分割して理解する」と同じ思考法です`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 4: Added 6 entries. Total:", data.entries.length);
