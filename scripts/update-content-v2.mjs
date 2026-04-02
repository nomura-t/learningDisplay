#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));

function updateEntry(id, updates) {
  const entry = data.entries.find(e => e.id === id);
  if (entry) Object.assign(entry, updates);
  else console.log(`Entry ${id} not found`);
}

// ===== 所有権を拡張版フレームワークで更新 =====
updateEntry("001", {
  tags: ["所有権", "ムーブ", "メモリ安全性", "借用"],
  answer: `# Rustの所有権（Ownership）

## 前提知識
- プログラミングにおける変数とメモリの関係を知っていること
- **アナロジー**: 所有権は「本の所有」に似ています。本は同時に一人しか持てない。誰かに渡したら自分の手元にはない。ただしコピー（clone）を作れば両方持てる

## なぜこれが重要か

Microsoftの調査によると、**C/C++のセキュリティ脆弱性の約70%がメモリ安全性の問題**。解放忘れ（リーク）、二重解放（クラッシュ）、解放後使用（脆弱性）が原因。

| アプローチ | 例 | 安全性 | 速度 |
|-----------|-----|--------|------|
| 手動管理 | C/C++ | 危険 | 最速 |
| GC | Java/Go/Python | 安全 | GC停止あり |
| **所有権** | **Rust** | **安全** | **最速** |

Rustは**第三の道**として、コンパイル時にメモリ安全性を保証する。

> **一文まとめ: 所有権とは「メモリの二重解放を防ぐために、各値の所有者を1人に限定し、所有者がスコープを抜けたら自動破棄する」仕組みです。**

## 仕組みを理解する

### 直感をつかむ — 本の貸し借り

\`\`\`mermaid
flowchart LR
    A["あなたが本を持っている\\n（所有者）"] -->|"友人に渡す\\n（move）"| B["友人が所有者に"]
    B --> C["あなたはもう読めない"]

    A -->|"コピーを作る\\n（clone）"| D["コピーを渡す"]
    D --> E["両方読める"]

    style C fill:#ef5350,color:#fff
    style E fill:#66bb6a,color:#fff
\`\`\`

### パターンを理解する — 3つのルール

1. **各値には所有者が1つだけ存在する**
2. **所有者がスコープを抜けると値は自動破棄される**
3. **所有権は移動（move）できる**

\`\`\`rust
fn main() {
    let s1 = String::from("hello"); // s1が所有者
    let s2 = s1;                     // 所有権がs2に移動（move）

    // println!("{}", s1); // コンパイルエラー！s1はもう無効
    println!("{}", s2);    // OK: s2が唯一の所有者
} // s2がスコープを抜ける → メモリ自動解放
\`\`\`

### なぜムーブが必要なのか

\`\`\`mermaid
flowchart TD
    subgraph 問題["もしコピーが作られたら？"]
        P1["s1"] --> M["ヒープ上の hello"]
        P2["s2"] --> M
        M --> D1["s1のスコープ終了 → 解放"]
        M --> D2["s2のスコープ終了 → 二重解放！"]
    end

    subgraph 解決["ムーブにより所有者は常に1人"]
        S1["s1（無効）"] -.-> M2["ヒープ上の hello"]
        S2["s2（所有者）"] --> M2
        M2 --> D3["s2のスコープ終了 → 安全に1回だけ解放"]
    end

    style D2 fill:#ef5350,color:#fff
    style D3 fill:#66bb6a,color:#fff
    style S1 fill:#9e9e9e,color:#fff
\`\`\`

### 実践で使う — 関数と所有権

関数に値を渡すと所有権も移る。これを避けるには**借用（参照）**を使う。

\`\`\`rust
// 所有権を奪う（呼び出し後にsは使えない）
fn take_ownership(s: String) {
    println!("{s}");
} // sは破棄される

// 借用する（呼び出し後もsは使える）
fn borrow(s: &String) {  // &は「借用」
    println!("{s}");
} // sの参照が消えるだけ、元のデータは残る
\`\`\`

## よくある間違い

### 間違い1: ムーブ後のアクセス

\`\`\`rust
let v = vec![1, 2, 3];
let v2 = v;
println!("{:?}", v); // エラー: value used here after move
\`\`\`

**なぜ**: Vecはヒープにデータを持つ。コピーではなくムーブが起きる。

**解決**: \`let v2 = v.clone();\` で明示的にコピー。

### 間違い2: i32はムーブしない？

\`\`\`rust
let x = 5;
let y = x;
println!("{x}"); // OK！エラーにならない
\`\`\`

**なぜ**: \`i32\`はスタックに収まる固定サイズ型で、\`Copy\`トレイトが実装されている。ムーブではなくコピーが起きる。**ヒープを使わないデータはCopy可能**。

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["変数とメモリ"] --> B["所有権 ★"]
    B --> C["借用と参照"]
    C --> D["ライフタイム"]
    D --> E["スマートポインタ"]

    style B fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】所有権の3つのルールを自分の言葉で説明してみよう
2. 【弁別】\`String\`と\`i32\`で代入時の挙動が違うのはなぜ？
3. 【転移】「関数に値を渡した後も使いたい」場合、所有権の知識をどう活かす？

> 説明に詰まった部分があれば、そこが理解を深めるポイントです。
> 能動想起メモに自分の言葉で書いてみましょう。`
});

// ===== TypeScriptジェネリクスを更新 =====
updateEntry("002", {
  tags: ["ジェネリクス", "型パラメータ", "型安全性", "制約"],
  answer: `# TypeScriptのジェネリクス

## 前提知識
- TypeScriptの基本的な型注釈（\`string\`, \`number\`, \`boolean\`）
- **アナロジー**: ジェネリクスは「テンプレート」や「型紙」のようなもの。服の型紙は布の種類を問わず使える。ジェネリクスは型を問わず使える

## なぜこれが重要か

型安全なコードを書きたいが、**同じロジックを型ごとに書き直すのは無駄**。

\`\`\`typescript
// ジェネリクスなし: 型ごとに関数が必要
function identityString(arg: string): string { return arg; }
function identityNumber(arg: number): number { return arg; }
// あと50個の型に対応するの...?

// ジェネリクスあり: 1つで全部OK
function identity<T>(arg: T): T { return arg; }
\`\`\`

> **一文まとめ: ジェネリクスとは「使う時に型を決められる型パラメータ」であり、コードの再利用性と型安全性を両立する仕組みです。**

## 仕組みを理解する

### 直感をつかむ — 箱のラベル

\`\`\`mermaid
flowchart LR
    subgraph ジェネリクスなし
        B1["string専用の箱"]
        B2["number専用の箱"]
        B3["boolean専用の箱"]
    end

    subgraph ジェネリクスあり
        G["Box T\\n何でも入る型安全な箱"]
        G -->|"T=string"| R1["stringの箱"]
        G -->|"T=number"| R2["numberの箱"]
    end

    style G fill:#42a5f5,color:#fff
\`\`\`

### パターンを理解する

\`\`\`typescript
// T は型パラメータ（呼び出し時に決まる）
function identity<T>(arg: T): T {
  return arg;
}

const num = identity(42);       // T = number（型推論）
const str = identity("hello");  // T = string（型推論）
\`\`\`

### 制約をつける — extends

\`\`\`typescript
// T は「lengthプロパティを持つ型」に制限
interface HasLength { length: number; }

function logLength<T extends HasLength>(arg: T): void {
  console.log(arg.length); // 安全にアクセスできる
}

logLength("hello");    // OK: stringはlengthを持つ
logLength([1, 2, 3]);  // OK: 配列もlengthを持つ
// logLength(123);     // エラー: numberにlengthはない
\`\`\`

### 実践で使う — Result型

\`\`\`typescript
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function fetchUser(): Result<User> {
  // ...
}

const result = fetchUser();
if (result.ok) {
  console.log(result.value.name); // 型安全にアクセス
}
\`\`\`

## よくある間違い

### 間違い1: 制約なしで型のメソッドを使う

\`\`\`typescript
function logLength<T>(arg: T): void {
  console.log(arg.length); // エラー: Tにlengthがあるとは限らない
}
\`\`\`

**解決**: \`<T extends { length: number }>\` で制約をつける。

### 間違い2: 不要なジェネリクス

\`\`\`typescript
// 悪い: Tを使う意味がない
function bad<T>(arg: T): void { console.log(arg); }

// 良い: ジェネリクス不要
function good(arg: unknown): void { console.log(arg); }
\`\`\`

**ルール**: 型パラメータが**2箇所以上で使われない**ならジェネリクスは不要。

## 類似概念との比較

| 観点 | any | unknown | ジェネリクス |
|------|-----|---------|------------|
| 型安全性 | なし | あり | あり |
| 型情報の保持 | 失われる | 失われる | **保持される** |
| 使い所 | 避けるべき | 型不明の入力 | 再利用可能な型安全コード |

## 確認してみよう

1. 【再生】ジェネリクスとは何か、「箱」のアナロジーで説明してみよう
2. 【弁別】\`any\`とジェネリクスの決定的な違いは何？
3. 【転移】「配列の最初の要素を返す関数」をジェネリクスで書くとどうなる？

> 説明に詰まった部分があれば、そこが理解を深めるポイントです。
> 能動想起メモに自分の言葉で書いてみましょう。`
});

// ===== ライフタイムを拡張版で更新 =====
updateEntry("003", {
  tags: ["ライフタイム", "ダングリング参照", "参照の有効期間", "借用チェッカー"],
  answer: `# Rustのライフタイム

## 前提知識
- Rustの所有権と借用（参照 \`&T\`）を理解していること
- **アナロジー**: ライフタイムは「図書館の返却期限」。本（データ）を借りた（参照した）ら、図書館が閉まる（データが破棄される）前に返さなければならない

## なぜこれが重要か

C/C++の最も危険なバグの一つが**Use After Free**（解放後使用）。データが消えた後にそのメモリを読み書きすると、クラッシュやセキュリティ脆弱性になる。

Rustのライフタイムは、**「参照が常に有効なデータを指している」ことをコンパイル時に数学的に証明する**。

> **一文まとめ: ライフタイムとは「参照の有効期限」を表す注釈であり、データより長く生きる参照（ダングリング参照）をコンパイル時に検出・防止する仕組みです。**

## 仕組みを理解する

### 直感をつかむ — 図書館のアナロジー

\`\`\`mermaid
sequenceDiagram
    participant You as あなた（参照）
    participant Lib as 図書館（データ）

    Lib->>You: 本を貸し出す（&参照）
    Note over You: 読んでいる間は有効
    Lib->>Lib: 閉館（スコープ終了でデータ破棄）
    You->>You: まだ読もうとする → ダングリング参照！

    Note over You,Lib: Rustはこれをコンパイル時に禁止する
\`\`\`

### パターンを理解する — ダングリング参照

\`\`\`rust
fn main() {
    let r;           // 参照を入れる変数
    {
        let x = 5;   // データ
        r = &x;      // xへの参照を作成
    } // ← xがここで破棄される（図書館が閉まる）

    // println!("{}", r); // エラー！xはもう存在しない
    // Rustの借用チェッカーがこれを検出する
}
\`\`\`

### ライフタイムアノテーション

複数の参照を受け取って参照を返す場合、コンパイラに寿命の関係を教える。

\`\`\`rust
// 'a は「xとyの短い方の寿命」を意味する
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}
\`\`\`

\`\`\`mermaid
flowchart TD
    X["x の寿命: --------"] --> F["longest<'a>"]
    Y["y の寿命: -----"] --> F
    F --> R["戻り値の寿命: -----"]
    R --> L["= xとyの短い方"]

    style L fill:#42a5f5,color:#fff
\`\`\`

**なぜ短い方なのか**: 長い方に合わせると、短い方が先に消えた後に戻り値が無効な参照になる可能性がある。安全側に倒す。

### 省略規則 — 書かなくていい場合

コンパイラは3つの規則で自動推論する:

1. 各参照パラメータに個別のライフタイムを割り当て
2. 入力ライフタイムが1つだけなら、出力に同じものを適用
3. \`&self\`があれば、そのライフタイムを出力に適用

\`\`\`rust
// 省略規則2により、アノテーション不要
fn first_word(s: &str) -> &str { /* ... */ }
// ↑ コンパイラが自動で fn first_word<'a>(s: &'a str) -> &'a str と解釈
\`\`\`

## よくある間違い

### 間違い1: 関数内で作ったデータの参照を返す

\`\`\`rust
fn make_string() -> &String {
    let s = String::from("hello");
    &s // エラー: sは関数終了時に破棄される
}
\`\`\`

**解決**: 所有権ごと返す → \`fn make_string() -> String\`

### 間違い2: ライフタイムは「寿命を延ばす」ものだと思う

ライフタイムは**制約を記述する**だけで、データの寿命自体は変えない。「この参照はこの期間だけ有効」と宣言するもの。

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["所有権"] --> B["借用と参照"]
    B --> C["ライフタイム ★"]
    C --> D["構造体のライフタイム"]
    D --> E["高度なライフタイム境界"]

    style C fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】ダングリング参照を図書館のアナロジーで説明してみよう
2. 【弁別】ライフタイムアノテーションは「寿命を延ばす」のか「寿命を記述する」のか？
3. 【転移】\`fn longest\`でライフタイムを書かないとコンパイラはどう困る？

> 説明に詰まった部分があれば、そこが理解を深めるポイントです。
> 能動想起メモに自分の言葉で書いてみましょう。`
});

// ===== Promise/async-awaitを拡張版で更新 =====
updateEntry("004", {
  tags: ["Promise", "async/await", "非同期処理", "イベントループ"],
  answer: `# Promise vs async/await

## 前提知識
- JavaScriptのコールバック関数を知っていること
- **アナロジー**: Promiseは「レストランの呼び出しベル」。注文（非同期処理）をしたらベル（Promise）をもらう。料理ができたらベルが鳴る（resolve）。問題があれば知らせてくれる（reject）。待っている間、他のことができる

## なぜこれが重要か

ネットワーク通信は数百ミリ秒かかる。その間**UIが固まったら**ユーザーは離脱する。

\`\`\`javascript
// 同期的に書くと...
const data = fetchSync('/api/user'); // 500ms待つ間、画面フリーズ！
\`\`\`

非同期処理は「**待っている間に他のことをする**」仕組み。Promiseとasync/awaitはその書き方。

> **一文まとめ: Promiseは非同期処理の「将来の結果」を表すオブジェクトで、async/awaitはPromiseを「まるで同期コードのように」書けるシンタックスシュガーです。**

## 仕組みを理解する

### 直感をつかむ — レストランのベル

\`\`\`mermaid
sequenceDiagram
    participant You as あなた
    participant Chef as キッチン（API）

    You->>Chef: 注文する（fetch）
    Chef-->>You: ベルを渡す（Promise）
    Note over You: 他のことをする（UIは動く）
    Chef->>You: ベルが鳴る（resolve）
    You->>You: 料理を受け取る（.then / await）
\`\`\`

### パターンを理解する — 2つの書き方

**Promise チェーン**:
\`\`\`javascript
fetch('/api/user')
  .then(res => res.json())        // 結果を変換
  .then(user => fetch(\`/api/posts/\${user.id}\`))  // 次のリクエスト
  .then(res => res.json())
  .then(posts => console.log(posts))
  .catch(err => console.error(err)); // エラー処理
\`\`\`

**async/await（同じ処理）**:
\`\`\`javascript
async function getUserPosts() {
  try {
    const res = await fetch('/api/user');          // 待つ
    const user = await res.json();                  // 待つ
    const postsRes = await fetch(\`/api/posts/\${user.id}\`); // 待つ
    const posts = await postsRes.json();
    console.log(posts);
  } catch (err) {
    console.error(err); // try/catchでエラー処理
  }
}
\`\`\`

**核心**: async/awaitは**Promiseの書き方を変えただけ**。内部的にはPromise。

### 実践で使う — 並列実行

\`\`\`javascript
// 独立した3つのリクエストを同時に実行
const [users, posts, comments] = await Promise.all([
  fetch('/api/users').then(r => r.json()),
  fetch('/api/posts').then(r => r.json()),
  fetch('/api/comments').then(r => r.json()),
]);
// 3つの中で最も遅いものの時間だけで済む
\`\`\`

## よくある間違い

### 間違い1: awaitを忘れてPromiseオブジェクトを使う

\`\`\`javascript
const data = fetch('/api/user'); // ← awaitがない！
console.log(data); // Promise { <pending> } ← 中身じゃなくてPromiseオブジェクト
\`\`\`

### 間違い2: 並列可能なのに直列で書く

\`\`\`javascript
// 遅い（合計2秒）: 1秒 + 1秒
const a = await fetchA(); // 1秒待つ
const b = await fetchB(); // さらに1秒待つ

// 速い（合計1秒）: 同時に待つ
const [a, b] = await Promise.all([fetchA(), fetchB()]);
\`\`\`

## 類似概念との比較

| 観点 | コールバック | Promise | async/await |
|------|-----------|---------|-------------|
| 可読性 | コールバック地獄 | チェーンが長い | 同期的で読みやすい |
| エラー処理 | 各コールバックで | .catch() | try/catch |
| 並列実行 | 手動管理 | Promise.all() | Promise.all() + await |
| デバッグ | 困難 | やや困難 | スタックトレースが明確 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["コールバック"] --> B["Promise"]
    B --> C["async/await ★"]
    C --> D["並列パターン\\nPromise.all/race/allSettled"]
    D --> E["エラーハンドリング戦略"]

    style C fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】async/awaitとPromiseの関係を「レストランのベル」のアナロジーで説明してみよう
2. 【弁別】\`.then().catch()\` と \`try/catch\` の違いは構文だけ？それとも動作も違う？
3. 【転移】3つの独立したAPIリクエストを最速で実行するコードを書けますか？

> 説明に詰まった部分があれば、そこが理解を深めるポイントです。
> 能動想起メモに自分の言葉で書いてみましょう。`
});

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Updated 4 entries with cognitive framework v2 (8-step)");
