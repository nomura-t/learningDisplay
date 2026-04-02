#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();

function add(entry) {
  data.entries.push({ ...entry, id: randomUUID(), timestamp: now });
}

// ===== 7. From/Into =====
add({
  question: "RustのFrom/Intoトレイト：型変換を安全に行う",
  tags: ["From", "Into", "型変換", "try_from"],
  categoryPath: ["Rust", "型システム", "From/Into"],
  answer: `# From/Intoトレイト

## 前提知識
- トレイトの基本
- **アナロジー**: Fromは「電圧変換器」。100V→240Vのように、ある型を別の型に安全に変換する

## なぜこれが重要か

キャスト（\`as\`）は危険 — データが切り捨てられる。From/Intoは**型システムが安全性を保証**する変換。

> **一文まとめ: FromはFrom<元の型>を実装して型変換ロジックを定義し、Intoはその逆方向で自動的に使える、安全な型変換の仕組みです。**

## まず考えてみよう 🤔

\`\`\`rust
let s: String = String::from("hello");  // これはFrom
let s: String = "hello".into();          // これはInto
\`\`\`
この2つは同じ結果？それとも違う？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["&str"] -->|"String::from()"| B["String"]
    A -->|".into()"| B
    C["Fromを実装"] -->|自動的に| D["Intoも使える"]

    style C fill:#42a5f5,color:#fff
\`\`\`

**ルール**: \`From<T>\`を実装すれば\`Into<U>\`は自動で使える。Fromだけ書けばOK。

\`\`\`rust
struct Meters(f64);
struct Centimeters(f64);

// Fromを実装（思考: 「センチメートルからメートルへの変換ルールを定義」）
impl From<Centimeters> for Meters {
    fn from(cm: Centimeters) -> Self {
        Meters(cm.0 / 100.0)
    }
}

let cm = Centimeters(150.0);
let m: Meters = cm.into();        // Into（Fromの逆）が自動で使える
let m2 = Meters::from(Centimeters(200.0)); // Fromも使える
\`\`\`

### 失敗する可能性がある変換: TryFrom

\`\`\`rust
use std::convert::TryFrom;

let n: i32 = 256;
let byte = u8::try_from(n); // Err! 256はu8に入らない
\`\`\`

## よくある間違い

### 間違い1: asキャストとFromの混同
\`\`\`rust
let x: i32 = 256;
let y: u8 = x as u8;          // 0になる！静かにデータ切り捨て
let z = u8::try_from(x);      // Err! 安全に失敗を検出
\`\`\`

### 間違い2: Intoを直接実装しようとする
Fromを実装すればIntoは自動。Intoを直接実装する必要はない。

## 変化で理解する

| 変更 | 結果 |
|------|------|
| From → TryFrom | 失敗する可能性を型で表現（Result返却） |
| as キャスト → From | 安全性が保証される |
| From実装あり → なし | .into()がコンパイルエラーに |

## 確認してみよう

1. 【再生】FromとIntoの関係を説明してみよう
2. 【弁別】\`as\`キャストとFromの安全性の違いは？
3. 【穴埋め】「___を実装すれば___は自動で使える」

> 振り返り: From/Intoは「型変換を安全にするためのRustの哲学」そのものです`
});

// ===== 8. dyn Trait =====
add({
  question: "Rustのトレイトオブジェクト(dyn Trait)：動的ディスパッチ",
  tags: ["dyn", "トレイトオブジェクト", "動的ディスパッチ", "vtable"],
  categoryPath: ["Rust", "型システム", "トレイトオブジェクト"],
  answer: `# トレイトオブジェクト（dyn Trait）

## 前提知識
- トレイトとトレイト境界（ジェネリクスでの\`T: Trait\`）
- **アナロジー**: dynは「電源タップ」。コンセントの形（トレイト）さえ合えば、中のデバイスが何かは問わない

## なぜこれが重要か

ジェネリクス（静的ディスパッチ）だと、型ごとにコードがコピーされてバイナリが大きくなる。\`dyn Trait\`は**1つのコードで複数の型を処理**できる。

> **一文まとめ: dyn Traitとは「コンパイル時ではなく実行時にどの型のメソッドを呼ぶか決定する」仕組みであり、異なる型を1つのコレクションで扱う場合に必要です。**

## まず考えてみよう 🤔

\`\`\`rust
trait Animal { fn speak(&self); }
struct Dog; struct Cat;
impl Animal for Dog { fn speak(&self) { println!("Woof!"); } }
impl Animal for Cat { fn speak(&self) { println!("Meow!"); } }

// DogとCatを同じVecに入れたい。これは動く？
let animals: Vec<Animal> = vec![Dog, Cat];
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    subgraph 静的["ジェネリクス（静的ディスパッチ）"]
        G["fn speak T: Animal(a: T)"]
        G --> G1["speak_Dog()を生成"]
        G --> G2["speak_Cat()を生成"]
    end

    subgraph 動的["dyn Trait（動的ディスパッチ）"]
        D["fn speak(a: &dyn Animal)"]
        D --> V["vtable で実行時に判定"]
        V --> D1["Dog::speak()"]
        V --> D2["Cat::speak()"]
    end

    style G1 fill:#66bb6a,color:#fff
    style V fill:#42a5f5,color:#fff
\`\`\`

**クイズの答え**: コンパイルエラー。\`Vec<dyn Animal>\`は直接使えない。\`Vec<Box<dyn Animal>>\`にする必要がある（サイズが不明なためBoxでヒープに置く）。

\`\`\`rust
let animals: Vec<Box<dyn Animal>> = vec![Box::new(Dog), Box::new(Cat)];
for a in &animals {
    a.speak(); // 実行時にDogかCatか判定される
}
\`\`\`

## よくある間違い

### 間違い1: dyn Traitを直接使おうとする
\`\`\`rust
fn f(a: dyn Animal) { } // エラー！サイズ不明
fn f(a: &dyn Animal) { } // OK: 参照ならサイズ固定
fn f(a: Box<dyn Animal>) { } // OK: Boxならサイズ固定
\`\`\`

### 間違い2: 常にdynを使おうとする
ジェネリクスの方が速い（インライン化される）。dynは「異なる型を混ぜる」必要がある時だけ。

## 変化で理解する

| 使い方 | 特徴 |
|--------|------|
| \`fn f<T: Animal>(a: T)\` | 静的。速い。型ごとにコード生成 |
| \`fn f(a: &dyn Animal)\` | 動的。柔軟。vtable経由で少し遅い |
| \`Vec<Box<dyn Animal>>\` | 異なる型を1つのコレクションに |

## 確認してみよう

1. 【再生】静的ディスパッチと動的ディスパッチの違いを説明してみよう
2. 【弁別】\`fn f<T: Animal>(a: T)\`と\`fn f(a: &dyn Animal)\`はいつ使い分ける？
3. 【生成】Box<dyn Trait>を使って異なる型のVecを作るコードを書いてみよう

> 振り返り: 「いつジェネリクス、いつdyn？」が判断できればRustの型設計が一段上がります`
});

// ===== 9. this(JavaScript) =====
add({
  question: "JavaScriptのthisとは？コンテキストに応じて変わる特殊な値",
  tags: ["this", "コンテキスト", "bind/call/apply", "アロー関数"],
  categoryPath: ["JavaScript", "コア概念"],
  answer: `# JavaScriptのthis

## 前提知識
- オブジェクトとメソッドの基本
- **アナロジー**: thisは「電話の発信者番号」。同じ関数でも**誰が呼んだか**によってthisが変わる

## なぜこれが重要か

**意外な事実**: thisのバグは**JavaScriptのバグの中で最も多い**カテゴリの一つ。Reactのクラスコンポーネントでthisを正しくバインドし忘れるバグが頻発したため、Hooksが生まれた。

> **一文まとめ: thisは「この関数を呼び出したオブジェクト」を指す動的な値であり、呼び出し方によって変わるJavaScript最大の落とし穴です。**

## まず考えてみよう 🤔

\`\`\`javascript
const obj = {
  name: "Alice",
  greet() { console.log(this.name); },
};
obj.greet();           // 何が出る？
const fn = obj.greet;
fn();                  // 何が出る？
\`\`\`

---

## 仕組みを理解する

### thisの決定ルール（優先順位順）

\`\`\`mermaid
flowchart TD
    A["thisは何？"] --> B{new で呼んだ？}
    B -->|Yes| C["新しいオブジェクト"]
    B -->|No| D{bind/call/applyした？}
    D -->|Yes| E["指定したオブジェクト"]
    D -->|No| F{メソッドとして呼んだ？\\nobj.method()}
    F -->|Yes| G["そのオブジェクト（obj）"]
    F -->|No| H["グローバル or undefined\\n（strictモード）"]

    style H fill:#ef5350,color:#fff
    style G fill:#66bb6a,color:#fff
\`\`\`

**クイズの答え**: \`obj.greet()\`は"Alice"。\`fn()\`は\`undefined\`（strictモード）。メソッドを変数に代入するとthisのバインドが切れる。

### アロー関数の解決策

\`\`\`javascript
const obj = {
  name: "Alice",
  // アロー関数はthisを「定義時のスコープ」から引き継ぐ
  greet: () => console.log(this.name), // ❌ ここのthisはobjではない
  delayGreet() {
    setTimeout(() => {
      console.log(this.name); // ✅ これはobj.nameを正しく参照
    }, 100);
  }
};
\`\`\`

## よくある間違い

### 間違い1: メソッドにアロー関数を使う
\`\`\`javascript
const obj = { name: "Alice", greet: () => console.log(this.name) };
obj.greet(); // undefined! アロー関数のthisはobjではない
\`\`\`

### 間違い2: コールバックでthisが変わる
\`\`\`javascript
class Button {
  label = "Click";
  handleClick() { console.log(this.label); }
}
const btn = new Button();
element.addEventListener("click", btn.handleClick); // this = element!
element.addEventListener("click", btn.handleClick.bind(btn)); // 修正
\`\`\`

## 確認してみよう

1. 【再生】thisの決定ルールを「発信者番号」のアナロジーで説明してみよう
2. 【弁別】通常の関数とアロー関数でthisの挙動がどう違う？
3. 【転移】ReactのuseCallbackやHooksは、thisの問題をどう解決した？

> 振り返り: thisを理解すると、JavaScriptの「謎の動き」の大半が説明できるようになります`
});

// ===== 10. デストラクチャリング =====
add({
  question: "JavaScriptのデストラクチャリングとスプレッド構文",
  tags: ["デストラクチャリング", "スプレッド構文", "分割代入", "レスト引数"],
  categoryPath: ["JavaScript", "構文"],
  answer: `# デストラクチャリングとスプレッド構文

## 前提知識
- オブジェクトと配列の基本
- **アナロジー**: デストラクチャリングは「荷物の開封」。箱（オブジェクト）から中身を取り出して個別の変数に入れる

## なぜこれが重要か

モダンJavaScript/TypeScriptのコードの**90%以上**でデストラクチャリングが使われている。読めないとコードが読めない。

> **一文まとめ: デストラクチャリングは「データ構造から値を取り出して変数に代入する」構文、スプレッドは「データ構造を展開する」構文です。**

## まず考えてみよう 🤔

\`\`\`javascript
const { a, ...rest } = { a: 1, b: 2, c: 3 };
console.log(rest); // 何が出る？
\`\`\`

---

## 仕組みを理解する

### オブジェクトのデストラクチャリング

\`\`\`javascript
const user = { name: "Alice", age: 30, city: "Tokyo" };

// 従来
const name = user.name;
const age = user.age;

// デストラクチャリング（同じこと）
const { name, age } = user;

// リネーム + デフォルト値
const { name: userName, role = "user" } = user;
\`\`\`

### スプレッド構文

\`\`\`javascript
// オブジェクトの浅いコピー + 更新（不変性パターン！）
const updated = { ...user, age: 31 };

// 配列の結合
const all = [...arr1, ...arr2];

// 関数の可変長引数
function sum(...nums) { return nums.reduce((a, b) => a + b, 0); }
\`\`\`

**クイズの答え**: \`{ b: 2, c: 3 }\`。\`...rest\`は「残り全部」を集める（レストパターン）。

## よくある間違い

### 間違い1: スプレッドは浅いコピー
\`\`\`javascript
const obj = { a: { b: 1 } };
const copy = { ...obj };
copy.a.b = 2;
console.log(obj.a.b); // 2! ネストは参照のまま
\`\`\`

### 間違い2: 配列とオブジェクトのスプレッドを混同
\`\`\`javascript
const obj = { a: 1 };
const arr = [...obj]; // TypeError! オブジェクトは配列に展開できない
\`\`\`

## 確認してみよう

1. 【再生】デストラクチャリングを「荷物の開封」で説明してみよう
2. 【弁別】スプレッドの「浅いコピー」と「深いコピー」の違いは？
3. 【生成】関数の引数でデストラクチャリングを使ったコードを書いてみよう

> 振り返り: デストラクチャリング+スプレッドは「不変性パターン」の実現手段でもあります`
});

// ===== 11. Utility Types =====
add({
  question: "TypeScriptのUtility Types：Partial, Pick, Omit等の使い方",
  tags: ["Partial", "Pick", "Omit", "ユーティリティ型"],
  categoryPath: ["TypeScript", "型システム", "Utility Types"],
  answer: `# TypeScript Utility Types

## 前提知識
- TypeScriptのジェネリクス
- **アナロジー**: Utility Typesは「型の加工ツール」。元の型を削ったり、一部を選んだり、オプショナルにしたり

## なぜこれが重要か

API設計では「全フィールド必須の型」「更新用に全部オプショナルの型」「レスポンス用に一部だけの型」が必要。毎回新しい型を書くのは**DRY違反**。

> **一文まとめ: Utility Typesとは「既存の型から新しい型を作る組み込みのジェネリック型」であり、型の重複定義を排除します。**

## まず考えてみよう 🤔

\`\`\`typescript
type User = { name: string; age: number; email: string; };
\`\`\`
この型から「nameとemailだけの型」を作るには？

---

## 仕組みを理解する

### 主要なUtility Types

\`\`\`mermaid
flowchart TD
    U["User\\n{name, age, email}"]
    U -->|Partial| P["Partial User\\n{name?, age?, email?}"]
    U -->|Required| R["Required User\\n{name, age, email}"]
    U -->|Pick| K["Pick User, 'name'|'email'\\n{name, email}"]
    U -->|Omit| O["Omit User, 'age'\\n{name, email}"]
    U -->|Readonly| RO["Readonly User\\n全て読み取り専用"]
\`\`\`

\`\`\`typescript
type User = { name: string; age: number; email: string };

type UpdateUser = Partial<User>;       // 全部オプショナル（PATCH用）
type UserPreview = Pick<User, "name" | "email">; // nameとemailだけ
type UserNoEmail = Omit<User, "email">; // emailを除外
type ImmutableUser = Readonly<User>;   // 変更不可
\`\`\`

### 実践: API設計での使い分け

| 場面 | Utility Type | 理由 |
|------|-------------|------|
| 新規作成（POST） | そのまま User | 全フィールド必須 |
| 更新（PATCH） | Partial\<User\> | 変更するフィールドだけ送る |
| 一覧表示 | Pick\<User, "name" \\| "email"\> | 必要な情報だけ |
| 内部処理 | Omit\<User, "password"\> | 機密情報を除外 |

## よくある間違い

### 間違い1: Partialのネストは浅い
\`\`\`typescript
type Deep = { a: { b: string } };
type P = Partial<Deep>; // aはオプショナルだが、a.bは必須のまま
\`\`\`

### 間違い2: PickとOmitの混同
**Pick** = 「これだけ選ぶ」。**Omit** = 「これだけ除く」。結果が同じでも意図が違う。

## 確認してみよう

1. 【再生】Partial, Pick, Omitをそれぞれ一文で説明してみよう
2. 【弁別】PickとOmitの使い分けの基準は？
3. 【生成】APIのレスポンス型をUtility Typesで定義してみよう

> 振り返り: Utility Typesを知ると型定義のコード量が半分になります`
});

// ===== 12. Deref/Drop =====
add({
  question: "RustのDerefトレイトとDropトレイト：スマートポインタの仕組み",
  tags: ["Deref", "Drop", "自動参照解決", "デストラクタ"],
  categoryPath: ["Rust", "スマートポインタ", "Deref/Drop"],
  answer: `# DerefトレイトとDropトレイト

## 前提知識
- Box\<T\>の基本、所有権
- **アナロジー**: Derefは「透明な箱」（中身にそのままアクセスできる）、Dropは「自動ゴミ箱」（スコープを抜けたら自動で片付く）

## なぜこれが重要か

\`Box<String>\`に対して\`.len()\`が呼べるのはなぜ？Box自体にlen()メソッドはない。**Derefが自動的に中身に委譲**しているから。

> **一文まとめ: Derefは「スマートポインタの中身に自動アクセスする」トレイト、Dropは「スコープ終了時に自動実行されるクリーンアップ」トレイトです。**

## まず考えてみよう 🤔

\`\`\`rust
let b = Box::new(String::from("hello"));
println!("{}", b.len()); // なぜBox<String>でlen()が呼べる？
\`\`\`

---

## 仕組みを理解する

### Deref — 自動参照解決

\`\`\`mermaid
flowchart LR
    A["b.len()"] --> B["Boxにlen()ある？"]
    B -->|No| C["Derefで中身を取得"]
    C --> D["String.len() → 5"]

    style C fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
use std::ops::Deref;

// Boxの内部実装（簡略化）
impl<T> Deref for Box<T> {
    type Target = T;
    fn deref(&self) -> &T { /* ヒープ上のTへの参照を返す */ }
}
// これにより Box<String> は String のメソッドがすべて使える
\`\`\`

### Drop — 自動クリーンアップ

\`\`\`rust
struct FileHandle { name: String }

impl Drop for FileHandle {
    fn drop(&mut self) {
        println!("ファイル {} を閉じました", self.name);
    }
}

{
    let f = FileHandle { name: "data.txt".into() };
    // fを使う...
} // ← ここで自動的にdrop()が呼ばれる
\`\`\`

## よくある間違い

### 間違い1: drop()を手動で呼ぼうとする
\`\`\`rust
let f = FileHandle { name: "x".into() };
// f.drop(); // エラー！明示的に呼べない
drop(f);     // OK: std::mem::dropを使う
\`\`\`

### 間違い2: Derefの乱用
Derefは「スマートポインタ」のためのもの。一般的な型変換に使うと混乱の元。

## 確認してみよう

1. 【再生】Derefを「透明な箱」で説明してみよう
2. 【弁別】DerefとAsRefの違いは？
3. 【穴埋め】「Dropはスコープを___時に自動的に___が呼ばれる」

> 振り返り: Deref/DropはRustの「ゼロコスト抽象化」の核心です`
});

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Added 6 entries. Total:", data.entries.length);
