#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));

// 所有権エントリを認知科学フレームワークで更新
const ownership = data.entries.find(e => e.id === "001");
if (ownership) {
  ownership.answer = `# Rustの所有権（Ownership）

## 前提知識
- プログラミングにおける変数とメモリの関係を知っていること
- C言語のmalloc/free、またはJavaのガベージコレクションの概念があるとより理解しやすい

## なぜこれが重要か

メモリ管理のバグは**最も深刻なセキュリティ脆弱性**の原因になる。CやC++ではメモリの解放忘れ（リーク）や二重解放（クラッシュ）が頻発する。Javaはガベージコレクタ（GC）で解決したが、パフォーマンスのコストがある。

Rustの所有権は**GCなしでメモリ安全性を保証する**第三の選択肢。

> **一文まとめ: 所有権とは「各値にはただ一人の所有者がいて、所有者がスコープを抜けたら値は自動的に破棄される」というルールです。**

## 仕組みを理解する

### 3つのルール

1. **各値には所有者（owner）が1つだけ存在する**
2. **所有者がスコープを抜けると、値は自動的に破棄される**
3. **所有権は移動（move）できる**

\`\`\`mermaid
flowchart TD
    A["変数s1にStringを代入"] --> B["s1が所有者"]
    B --> C["let s2 = s1"]
    C --> D["所有権がs2に移動"]
    D --> E["s1は無効になる"]
    D --> F["s2がスコープを抜ける"]
    F --> G["メモリが自動解放"]

    style E fill:#ef5350,color:#fff
    style G fill:#66bb6a,color:#fff
\`\`\`

### コード例

\`\`\`rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1; // s1の所有権がs2に移動

    // println!("{}", s1); // コンパイルエラー！s1はもう使えない
    println!("{}", s2); // OK: s2が所有者
}
\`\`\`

### なぜムーブが必要なのか

もし\`s1\`と\`s2\`が同じメモリを指していたら、両方がスコープを抜けた時に**二重解放**が起きる。ムーブにより所有者を常に1つに保つことで、これを防ぐ。

\`\`\`mermaid
flowchart LR
    subgraph 危険["所有権なし（C言語）"]
        A1["ptr1"] --> M1["メモリ"]
        A2["ptr2"] --> M1
        M1 --> X["二重解放でクラッシュ"]
    end

    subgraph 安全["所有権あり（Rust）"]
        B1["s1（無効）"] -.-> M2["メモリ"]
        B2["s2（所有者）"] --> M2
        M2 --> Y["安全に1回だけ解放"]
    end

    style X fill:#ef5350,color:#fff
    style Y fill:#66bb6a,color:#fff
    style B1 fill:#9e9e9e,color:#fff
\`\`\`

## よくある間違い

### 間違い1: ムーブ後の変数を使う

\`\`\`rust
let s1 = String::from("hello");
let s2 = s1;
println!("{s1}"); // エラー: value borrowed here after move
\`\`\`

**解決策**: クローンを使う（コピーが必要な場合）

\`\`\`rust
let s1 = String::from("hello");
let s2 = s1.clone(); // 深いコピー
println!("{s1}"); // OK
\`\`\`

### 間違い2: 関数に渡すと所有権が移る

\`\`\`rust
fn print_str(s: String) {
    println!("{s}");
} // sはここで破棄される

let s = String::from("hello");
print_str(s);
// println!("{s}"); // エラー！所有権は関数に移った
\`\`\`

**解決策**: 参照を使う（借用）

\`\`\`rust
fn print_str(s: &String) { // 借用
    println!("{s}");
}

let s = String::from("hello");
print_str(&s); // 参照を渡す
println!("{s}"); // OK: 所有権は移っていない
\`\`\`

## 他の言語との比較

| 言語 | メモリ管理方式 | 実行時コスト | メモリ安全性 |
|------|-------------|------------|------------|
| C/C++ | 手動（malloc/free） | なし | 保証なし |
| Java/Go | ガベージコレクション | GC停止時間 | 保証あり |
| **Rust** | **所有権システム** | **なし** | **コンパイル時に保証** |

## 確認してみよう

1. 所有権の3つのルールを自分の言葉で説明できますか？
2. ムーブが必要な理由を「二重解放」というキーワードを使って説明できますか？
3. 関数に値を渡した後も元の変数を使いたい場合、どうすればいいですか？`;

  ownership.tags = ["所有権", "ムーブ", "メモリ安全性", "借用"];
}

// ライフタイムエントリを更新
const lifetime = data.entries.find(e => e.id === "003");
if (lifetime) {
  lifetime.answer = `# Rustのライフタイム

## 前提知識
- Rustの所有権と借用（参照）を理解していること
- スコープの概念

## なぜこれが重要か

参照（\`&T\`）は便利だが、**参照先のデータが先に消えてしまう**と、無効なメモリを指す「ダングリング参照」になる。C/C++ではこれが深刻なバグの原因。Rustはライフタイムにより、**参照が常に有効なデータを指すことをコンパイル時に保証**する。

> **一文まとめ: ライフタイムとは「参照が有効な期間」を示す注釈であり、ダングリング参照をコンパイル時に防止する仕組みです。**

## 仕組みを理解する

### ダングリング参照の問題

\`\`\`rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x; // xへの参照
    } // xがここで破棄される
    // println!("{}", r); // ダングリング参照！Rustはコンパイルエラーにする
}
\`\`\`

\`\`\`mermaid
flowchart TD
    A["let x = 5"] --> B["r = &x 参照作成"]
    B --> C["スコープ終了: xが破棄"]
    C --> D["rは無効なメモリを指す"]
    D --> E["Rustはここでコンパイルエラー"]

    style D fill:#ef5350,color:#fff
    style E fill:#42a5f5,color:#fff
\`\`\`

### ライフタイムアノテーション

関数が複数の参照を受け取って参照を返す場合、コンパイラに「返り値がどの入力と同じ寿命か」を教える。

\`\`\`rust
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}
\`\`\`

\`'a\` は「返り値のライフタイムは、xとyのうち短い方と同じ」という意味。

\`\`\`mermaid
flowchart LR
    X["x: &'a str"] --> F["longest"]
    Y["y: &'a str"] --> F
    F --> R["戻り値: &'a str"]
    R --> L["ライフタイム = xとyの短い方"]

    style L fill:#42a5f5,color:#fff
\`\`\`

### ライフタイム省略規則

Rustコンパイラは3つの規則で自動推論する（明示的に書かなくていい場合が多い）：

1. 各参照パラメータに個別のライフタイムを割り当て
2. 入力ライフタイムが1つだけなら、出力に同じものを適用
3. \`&self\`があれば、そのライフタイムを出力に適用

### 構造体のライフタイム

\`\`\`rust
struct Excerpt<'a> {
    part: &'a str, // この参照は'aの間有効
}
\`\`\`

構造体が参照を持つ場合、「構造体は参照先より長く生きてはいけない」ことをライフタイムで表現する。

## よくある間違い

### 間違い: ライフタイムが異なる参照を返す

\`\`\`rust
fn invalid<'a>(x: &'a str, y: &str) -> &'a str {
    y // エラー: yのライフタイムは'aではない
}
\`\`\`

**なぜ**: yの参照は関数を抜けたら無効になる可能性がある。返り値が\`'a\`と宣言されているのに、実際にはyを返そうとしている。

## 確認してみよう

1. ダングリング参照とは何ですか？なぜ危険ですか？
2. \`fn longest<'a>(x: &'a str, y: &'a str) -> &'a str\` の \`'a\` は何を表していますか？
3. ライフタイム省略規則により、どのような場合にアノテーションを省略できますか？`;

  lifetime.tags = ["ライフタイム", "ダングリング参照", "参照の有効期間"];
}

// Promise/async-await エントリを更新
const promise = data.entries.find(e => e.id === "004");
if (promise) {
  promise.answer = `# Promise vs async/await

## 前提知識
- JavaScriptのコールバック関数
- 同期処理と非同期処理の違い

## なぜこれが重要か

ネットワーク通信やファイル読み込みは**完了を待っている間に他の処理を止めたくない**。同期的に書くとUIがフリーズする。非同期処理はWebアプリ開発の**最も基本的な仕組み**。

> **一文まとめ: Promiseは非同期処理の「将来の結果」を表すオブジェクトで、async/awaitはPromiseを同期的に読めるように書くシンタックスシュガーです。**

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["非同期処理を開始"] --> B["Promiseが返される"]
    B --> C{"結果は？"}
    C -->|成功| D[".then(data)"]
    C -->|失敗| E[".catch(error)"]

    B --> F["async/awaitの場合"]
    F --> G["const data = await promise"]
    G --> H{"try/catchで分岐"}
    H -->|成功| I["dataを使う"]
    H -->|失敗| J["errorを処理"]

    style D fill:#66bb6a,color:#fff
    style I fill:#66bb6a,color:#fff
\`\`\`

### Promise チェーン

\`\`\`javascript
fetch('/api/user')
  .then(res => res.json())
  .then(user => fetch(\`/api/posts/\${user.id}\`))
  .then(res => res.json())
  .then(posts => console.log(posts))
  .catch(err => console.error(err));
\`\`\`

### async/await（同じ処理）

\`\`\`javascript
async function getUserPosts() {
  try {
    const res = await fetch('/api/user');
    const user = await res.json();
    const postsRes = await fetch(\`/api/posts/\${user.id}\`);
    const posts = await postsRes.json();
    console.log(posts);
  } catch (err) {
    console.error(err);
  }
}
\`\`\`

## 比較

| 特徴 | Promise | async/await |
|------|---------|-------------|
| 可読性 | ネストが深くなりがち | 同期的に読める |
| エラー処理 | \`.catch()\` | \`try/catch\` |
| デバッグ | スタックトレースが複雑 | わかりやすい |
| 並列実行 | \`Promise.all()\` | \`Promise.all()\` + await |

## よくある間違い

### 間違い1: awaitを忘れる

\`\`\`javascript
// 間違い: Promiseオブジェクトが返される
const data = fetch('/api/user'); // Promiseオブジェクト！

// 正しい
const data = await fetch('/api/user'); // レスポンス
\`\`\`

### 間違い2: 直列で書いてしまう（並列可能なのに）

\`\`\`javascript
// 遅い: 直列実行（1つずつ待つ）
const users = await fetch('/api/users').then(r => r.json());
const posts = await fetch('/api/posts').then(r => r.json());

// 速い: 並列実行（同時に待つ）
const [users, posts] = await Promise.all([
  fetch('/api/users').then(r => r.json()),
  fetch('/api/posts').then(r => r.json()),
]);
\`\`\`

## 確認してみよう

1. async/awaitはPromiseと全く異なる仕組みですか？それとも関係がありますか？
2. 独立した3つのAPIリクエストを最速で実行するにはどう書きますか？
3. async関数の戻り値は何ですか？`;

  promise.tags = ["Promise", "async/await", "非同期処理"];
}

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Updated 3 entries with cognitive framework");
