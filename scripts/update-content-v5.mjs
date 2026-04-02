#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));

function updateEntry(id, updates) {
  const entry = data.entries.find(e => e.id === id);
  if (entry) Object.assign(entry, updates);
}

// ===== 所有権 — メタ設計原理適用版 =====
updateEntry("001", {
  answer: `# Rustの所有権（Ownership）

## 前提知識
- プログラミングにおける変数とメモリの関係
- **アナロジー**: 所有権は「鍵付きの部屋の鍵」
  - 共通点: 鍵は1人しか持てない。渡したら自分は入れない。合鍵（clone）は作れる
  - 相違点: 実際には「誰が解放責任を持つか」が移る

## なぜこれが重要か

**意外な事実（認知的不均衡レベル1）**: Microsoftの調査で、C/C++のセキュリティ脆弱性の**約70%がメモリ安全性の問題**。

**ストーリー**: Rustの開発者 Graydon Hoare は、自宅のエレベーターがソフトウェアバグで故障した経験が動機の一つ。「安全なソフトウェアが書ける言語」を追求した。

| 世代 | 思想 | 代表 | 結果 |
|------|------|------|------|
| 第1世代 | 人間を信じる | C/C++ | 速いが、バグの温床 |
| 第2世代 | 機械に任せる | Java/Go | 安全だが、GCが遅い |
| **第3世代** | **ルールで証明する** | **Rust** | **安全 + 速い** |

> **一文まとめ: 所有権とは「メモリの二重解放を防ぐために、各値の所有者を1人に限定し、所有者がスコープを抜けたら自動破棄する」ルールです。**

覚え方: **「一人・消える・動かせる」**

## まず考えてみよう 🤔

**（認知的不均衡レベル2 — 予測が外れる設計）**

以下の2つのコード、どちらがコンパイルエラーになるでしょうか？

\`\`\`rust
// コードA
let s1 = String::from("hello");
let s2 = s1;
println!("{}", s1);

// コードB
let x = 5;
let y = x;
println!("{}", x);
\`\`\`

「両方エラー」「両方OK」「Aだけエラー」「Bだけエラー」？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — 鍵の受け渡し（具体）

\`\`\`mermaid
flowchart LR
    A["あなたが鍵を持つ"] -->|"渡す = move"| B["友人が受け取る"]
    B --> C["あなたは入れない"]

    A -->|"合鍵 = clone"| D["コピーを渡す"]
    D --> E["両方入れる"]

    style C fill:#ef5350,color:#fff
    style E fill:#66bb6a,color:#fff
\`\`\`

### パターンを理解する — 3つのルール（抽象化）

\`\`\`rust
fn main() {
    let s1 = String::from("hello"); // ルール1: s1が唯一の所有者
    let s2 = s1;                     // ルール3: 所有権がs2に移動（move）
    // 思考プロセス: 「s1とs2が同じメモリを指したら二重解放になる → だからs1を無効にする」
    println!("{}", s2);              // OK
} // ルール2: s2がスコープを抜ける → 自動解放
\`\`\`

### なぜムーブが必要か — 二重解放の防止

\`\`\`mermaid
flowchart TD
    subgraph 問題["両方が所有者だったら"]
        P1["s1"] & P2["s2"] --> M["hello"]
        M --> X["二重解放"]
    end

    subgraph 解決["ムーブで所有者は1人"]
        S1["s1（無効）"] -.-> M2["hello"]
        S2["s2（所有者）"] --> M2
        M2 --> Y["安全に1回だけ解放"]
    end

    style X fill:#ef5350,color:#fff
    style Y fill:#66bb6a,color:#fff
    style S1 fill:#9e9e9e,color:#fff
\`\`\`

### 実践で使う — 借用（再具体化）

\`\`\`rust
fn borrow(s: &String) { // 思考: 「所有権を渡したくない → &で参照だけ渡す」
    println!("{s}");
}

fn main() {
    let s = String::from("hello");
    borrow(&s);        // 参照を渡す
    println!("{s}");   // OK: 所有権は移っていない
}
\`\`\`

## よくある間違い

### 間違い1: ムーブ後のアクセス（クイズの答え）

**答え: Aだけエラー。** Bは通る。

なぜ？→ \`String\`はヒープにデータがあるのでムーブ。\`i32\`はスタック上の固定サイズなのでコピー（\`Copy\`トレイト）。

**「ヒープを使うかどうか」が分かれ目。**

### 間違い2: 関数に渡して所有権を失う

\`\`\`rust
fn take(s: String) { println!("{s}"); } // 所有権を奪う

let s = String::from("hello");
take(s);
// println!("{s}"); // エラー！
\`\`\`

**解決**: \`fn take(s: &String)\` に変えて借用にする。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`String\` → \`i32\` | コピーされる | ヒープ不使用 = Copy |
| \`let s2 = s1\` → \`let s2 = &s1\` | 借用 | 所有権は移らない |
| \`let s2 = s1\` → \`let s2 = s1.clone()\` | 深いコピー | 両方使える |
| \`fn f(s: String)\` → \`fn f(s: &String)\` | 借用に変更 | 所有権を奪わない |

## 他のリソース管理との構造的類似（転移のために）

所有権の本質 = **「リソースの責任を一元化する」パターン（RAII）**

| 場面 | 所有者 | 解放 |
|------|--------|------|
| Rustのメモリ | 変数 | スコープ終了でdrop |
| C++のスマートポインタ | unique_ptr | デストラクタ |
| ファイルハンドル | openした関数 | close |
| DBコネクション | 取得したスレッド | 返却 |

## 精緻化ネットワーク（4種類の結節点）

\`\`\`mermaid
flowchart TD
    UP["メモリ管理（上位概念）"]
    UP --> OWN["所有権 ★"]
    UP --> GC["GC（並列概念）"]
    UP --> MANUAL["手動管理（並列概念）"]
    OWN --> MOVE["ムーブ（下位概念）"]
    OWN --> BORROW["借用（下位概念）"]
    OWN --> CLONE["Clone（下位概念）"]
    OWN -.-> RAII["RAII（類推 C++）"]
    OWN --> LT["ライフタイム（発展）"]

    style OWN fill:#42a5f5,color:#fff
    style RAII fill:#ab47bc,color:#fff
\`\`\`

> 🔑 **閾概念**: 所有権を理解すると、Rustのすべてのコンパイルエラーが「コンパイラが何を守ろうとしているか」として読めるようになります。

## 確認してみよう

1. 【再生】所有権の3つのルールを「一人・消える・動かせる」で説明してみよう
2. 【弁別】\`String\`と\`i32\`の代入で何が違う？「ヒープ」で説明してみよう
3. 【転移】ファイルハンドルの管理と所有権のRAIIパターンの共通点は？
4. 【生成】借用を使って関数にStringを渡した後も使い続けるコードを書いてみよう
5. 【穴埋め】「Rustでは各値には___が1つだけ存在し、___を抜けると値は___される」
6. 【混合】「ライフタイム」が所有権の何を拡張しているか、推測してみよう（次の概念への橋渡し）

## 振り返り

> 💡 **SOLO自己評価**:
> - 所有権の定義を言える → L2
> - 3つのルールを列挙できる → L3
> - なぜムーブが必要か因果関係を説明できる → **L4（目標）**
> - RAIIパターンとして他の言語に適用できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。あなたのコードで所有権エラーに遭遇した経験はありますか？`
});

data.lastUpdated = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Updated ownership with meta-design principles");
