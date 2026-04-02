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

// ===== 所有権を11ステップ版で更新 =====
updateEntry("001", {
  tags: ["所有権", "ムーブ", "メモリ安全性", "借用"],
  answer: `# Rustの所有権（Ownership）

## 前提知識
- プログラミングにおける変数とメモリの関係
- **アナロジー**: 所有権は「鍵付きの部屋の鍵」に似ています
  - 共通点: 鍵は1人しか持てない。渡したら自分は入れない。コピー（合鍵）は作れる
  - 相違点: 実際のメモリではデータ自体が移動するわけではなく、「誰が解放責任を持つか」が移る

## なぜこれが重要か

**意外な事実**: Microsoftの調査によると、C/C++のセキュリティ脆弱性の**約70%がメモリ安全性の問題**。Googleの Chromium でも同様の数字が報告されている。

これほどの問題に対して、人類は3つのアプローチを考えた:

| アプローチ | 代表 | トレードオフ |
|-----------|------|------------|
| 「人間が気をつける」 | C/C++ | 速い。でもバグだらけ |
| 「機械に任せる」 | Java/Go/Python | 安全。でもGCが遅くなる |
| **「ルールで証明する」** | **Rust** | **安全 + 速い。でも学習コストが高い** |

> **一文まとめ: 所有権とは「メモリの二重解放を防ぐために、各値の所有者を1人に限定し、所有者がスコープを抜けたら自動破棄する」ルールです。**

## まず考えてみよう 🤔

以下のコードはコンパイルが通るでしょうか？通らないとしたら、何行目で、なぜ？

\`\`\`rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1;
    println!("{} {}", s1, s2);
}
\`\`\`

**3分考えてから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — 鍵の受け渡し

\`\`\`mermaid
flowchart LR
    A["あなたが鍵を持っている"] -->|"渡す = move"| B["友人に渡す"]
    B --> C["あなたはもう入れない"]

    A -->|"合鍵 = clone"| D["コピーを渡す"]
    D --> E["両方入れる"]

    style C fill:#ef5350,color:#fff
    style E fill:#66bb6a,color:#fff
\`\`\`

### パターンを理解する — 3つのルール

\`\`\`rust
fn main() {
    // ルール1: 各値には所有者が1つだけ
    let s1 = String::from("hello"); // s1が所有者

    // ルール3: 所有権は移動できる
    let s2 = s1; // 所有権がs2に移動（move）

    // s1はもう無効 — コンパイラが禁止する
    // println!("{}", s1); // ← エラー！

    println!("{}", s2); // OK: s2が唯一の所有者
} // ルール2: s2がスコープを抜ける → メモリ自動解放
\`\`\`

### なぜムーブが必要なのか — 二重解放の防止

\`\`\`mermaid
flowchart TD
    subgraph 問題["もし両方が所有者だったら"]
        P1["s1 → hello"] & P2["s2 → hello"]
        P1 --> D1["スコープ終了 → 解放"]
        P2 --> D2["スコープ終了 → 二重解放"]
    end

    subgraph 解決["ムーブで所有者は常に1人"]
        S1["s1（無効）"]
        S2["s2 → hello"]
        S2 --> D3["安全に1回だけ解放"]
    end

    style D2 fill:#ef5350,color:#fff
    style D3 fill:#66bb6a,color:#fff
    style S1 fill:#9e9e9e,color:#fff
\`\`\`

### 実践で使う — 借用で解決する

\`\`\`rust
fn print_length(s: &String) { // &は借用 — 所有権を奪わない
    // 考え方: 「鍵を見せてもらうだけ。もらわない」
    println!("長さ: {}", s.len());
} // 借用が終わる。元の所有者に影響なし

fn main() {
    let s = String::from("hello");
    print_length(&s); // 参照を渡す
    println!("{}", s); // OK: sはまだ有効
}
\`\`\`

## よくある間違い

### 間違い1: ムーブ後のアクセス（先ほどのクイズの答え）

3行目の \`println!("{} {}", s1, s2)\` でコンパイルエラー。s1は2行目で所有権を失っている。

**解決**: \`let s2 = s1.clone();\` で明示的にコピー。

### 間違い2: 「i32はムーブしないの？」

\`\`\`rust
let x = 5;
let y = x;
println!("{x}"); // OK！なぜ？
\`\`\`

**反直感的**: \`i32\`はスタックに収まる固定サイズ型で\`Copy\`トレイトが実装されている。**ヒープを使わない型はコピーされる**。Stringはヒープを使うのでムーブされる。

## 変化で理解する

| 変更 | 結果 | なぜ |
|------|------|------|
| \`String\` → \`i32\` | ムーブではなくコピー | Copy traitがある |
| \`let s2 = s1\` → \`let s2 = &s1\` | 借用（所有権は移らない） | 参照を作成 |
| \`let s2 = s1\` → \`let s2 = s1.clone()\` | 深いコピー（両方使える） | 明示的なコピー |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["変数とメモリ"] --> B["所有権 ★"]
    B --> C["借用と参照"]
    C --> D["ライフタイム"]
    D --> E["スマートポインタ"]

    style B fill:#42a5f5,color:#fff
\`\`\`

> 🔑 **閾概念**: 所有権を理解すると、Rustのすべてのエラーメッセージの意味がわかるようになります。「なぜコンパイラがこれを禁止するのか」が見えるようになる転換点です。

## 確認してみよう

1. 【再生】所有権の3つのルールを自分の言葉で説明してみよう
2. 【弁別】\`String\`と\`i32\`で代入時の挙動が違うのはなぜ？
3. 【転移】「関数にデータを渡した後も使いたい」場合、どう解決する？
4. 【生成】所有権のムーブと借用を両方使ったコードを1つ書いてみよう
5. 【穴埋め】「Rustでは各値には___が1つだけ存在し、___を抜けると値は___される」

## 振り返り

> 上の質問で自信を持てなかったものはどれですか？
> → そこが次に深掘りすべきポイントです
> → 能動想起メモに自分の言葉で書いてみましょう
> → あなたが書いたコードで「所有権のエラー」に遭遇した経験はありますか？その時どう解決しましたか？`
});

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Updated ownership entry with 11-step framework");
