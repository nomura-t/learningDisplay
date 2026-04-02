#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 1. ビッグO記法 =====
add({ question: "ビッグO記法とは？アルゴリズムの速さを測る物差し", tags: ["ビッグO記法", "計算量", "時間計算量", "空間計算量"], categoryPath: ["プログラミング", "基礎理論", "ビッグO記法"],
answer: `# ビッグO記法

## 前提知識
- for文やループの基本
- **アナロジー**: ビッグO記法は「配送の見積もり時間」。荷物が10個→100個→10万個に増えた時、配送時間がどう増えるかの予測

## なぜこれが重要か

**意外な事実**: 100万件のデータから要素を探す時、O(n)の線形探索は最大100万回、O(log n)の二分探索はたった**20回**で見つかる。

> **一文まとめ: ビッグO記法とは「データ量が増えた時に処理時間がどう増えるか」を表す記法であり、アルゴリズム選択の判断基準です。**

## まず考えてみよう 🤔

100万件のソート済み配列から特定の値を探す。以下のどちらが速い？
A: 先頭から順に見る / B: 真ん中で半分に分けて探す

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    subgraph 速い
        A["O(1) 定数"] --> B["O(log n) 対数"]
    end
    subgraph 普通
        B --> C["O(n) 線形"]
    end
    subgraph 遅い
        C --> D["O(n²) 二乗"]
        D --> E["O(2ⁿ) 指数"]
    end

    style A fill:#66bb6a,color:#fff
    style E fill:#ef5350,color:#fff
\`\`\`

| 記法 | 名前 | n=1000の時 | 例 |
|------|------|-----------|-----|
| O(1) | 定数 | 1回 | 配列のインデックスアクセス |
| O(log n) | 対数 | 10回 | 二分探索 |
| O(n) | 線形 | 1000回 | 線形探索 |
| O(n log n) | 準線形 | 10000回 | 効率的なソート |
| O(n²) | 二乗 | 1000000回 | ネストしたループ |

\`\`\`python
# O(1) — データ量に関係なく一定
def get_first(arr): return arr[0]

# O(n) — データ量に比例
def find(arr, target):
    for x in arr:          # n回ループ
        if x == target: return True

# O(n²) — データ量の二乗に比例
def has_duplicate(arr):
    for i in range(len(arr)):      # n回
        for j in range(len(arr)):  # × n回 = n²回
            if i != j and arr[i] == arr[j]: return True
\`\`\`

## よくある間違い

### 間違い1: 定数係数を気にしすぎる
O(100n)もO(n)も同じO(n)。ビッグOは**成長率**を見る。

### 間違い2: 常にO(1)を目指す
HashMapのO(1)検索のためにメモリを大量に使うのは本末転倒な場合もある。

## 変化で理解する

| 変更 | 計算量 |
|------|--------|
| 線形探索 → 二分探索 | O(n) → O(log n) |
| ネストループ → HashMap | O(n²) → O(n) |
| ソートしてから探索 | O(n log n + log n) ≈ O(n log n) |

## 確認してみよう

1. 【再生】O(n)とO(n²)の違いを具体的な数字で説明してみよう
2. 【弁別】O(n log n)とO(n²)、100万件の時の差は？
3. 【転移】自分のコードでO(n²)になっている箇所を見つけてO(n)にできないか考えてみよう
4. 【穴埋め】「二分探索はソート済み配列でO(___)、線形探索はO(___)」

> 🔑 閾概念: ビッグOを理解すると「なぜこのデータ構造を使うのか」が論理的に判断できるようになります`
});

// ===== 2. データ構造の選び方 =====
add({ question: "データ構造の選び方：配列, HashMap, ツリーの使い分け", tags: ["データ構造", "配列", "HashMap", "計算量トレードオフ"], categoryPath: ["プログラミング", "基礎理論", "データ構造"],
answer: `# データ構造の選び方

## 前提知識
- ビッグO記法の基本
- **アナロジー**: データ構造は「収納家具」。本棚（配列：順番に並べる）、引き出し（HashMap：ラベルで探す）、ファイリングキャビネット（ツリー：階層で整理）

## なぜこれが重要か

**意外な事実**: 「とりあえず配列」で書いたコードのボトルネックの多くは、HashMapに変えるだけで**100倍以上**速くなる。

> **一文まとめ: データ構造の選択は「どの操作が多いか」で決まり、検索が多ければHashMap、順序が重要なら配列、階層ならツリーが最適です。**

## まず考えてみよう 🤔

ユーザーIDから名前を高速に検索したい。配列とHashMap、どちらが適切？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["どの操作が多い？"] --> B{検索が多い？}
    B -->|Yes| C{キーで検索？}
    C -->|Yes| D["HashMap\\nO(1)検索"]
    C -->|No: 順序で検索| E["ソート済み配列\\nO(log n)二分探索"]
    B -->|No| F{順序が重要？}
    F -->|Yes| G["Vec/配列\\nO(1)インデックス"]
    F -->|No| H{重複排除？}
    H -->|Yes| I["HashSet"]
    H -->|No| D

    style D fill:#42a5f5,color:#fff
    style G fill:#66bb6a,color:#fff
\`\`\`

### 操作別の計算量比較

| 操作 | 配列(Vec) | HashMap | BTreeMap |
|------|----------|---------|----------|
| 末尾追加 | O(1) | - | - |
| 検索 | O(n) | **O(1)** | O(log n) |
| 挿入 | O(n) | **O(1)** | O(log n) |
| 順序保持 | **✅** | ❌ | **✅** |
| メモリ効率 | **最良** | 多め | 中間 |

## よくある間違い

### 間違い1: 何でもVecで書く
\`\`\`rust
// ❌ O(n)の検索を何度も繰り返す
let users: Vec<User> = vec![...];
let found = users.iter().find(|u| u.id == target_id); // 毎回全探索

// ✅ HashMapならO(1)
let users: HashMap<u64, User> = ...;
let found = users.get(&target_id); // 一発
\`\`\`

### 間違い2: 小さなデータにHashMapを使う
要素が20個以下なら、Vecの線形探索の方がHashMapより**速い**（ハッシュ計算のオーバーヘッドが不要）。

## 確認してみよう

1. 【再生】配列・HashMap・ツリーの使い分けを「収納家具」で説明してみよう
2. 【弁別】HashMapとBTreeMapの違いは？いつBTreeMapを選ぶ？
3. 【転移】今のプロジェクトで「Vecだけど本当はHashMapの方が速い」箇所はある？

> 振り返り: データ構造の選択はパフォーマンスの9割を決めます`
});

// ===== 3. 再帰 =====
add({ question: "再帰とは？自分自身を呼ぶ関数の仕組みと使い所", tags: ["再帰", "ベースケース", "コールスタック", "末尾再帰"], categoryPath: ["プログラミング", "基礎理論", "再帰"],
answer: `# 再帰

## 前提知識
- 関数の呼び出しとスタックの概念
- **アナロジー**: 再帰は「マトリョーシカ人形」。外側を開けると中にもう一つ同じ形の人形がいて、最後の一番小さい人形（ベースケース）にたどり着くと止まる

## なぜこれが重要か

ツリー構造の探索、JSONのパース、ファイルシステムの走査 — これらは**再帰なしでは非常に書きにくい**。

> **一文まとめ: 再帰とは「問題を同じ構造の小さな問題に分割し、最小の場合（ベースケース）に到達するまで自分自身を呼び出す」手法です。**

## まず考えてみよう 🤔

\`\`\`javascript
function countdown(n) {
  if (n <= 0) return;
  console.log(n);
  countdown(n - 1);
}
countdown(3); // 何が出力される？
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["factorial(3)"] --> B["3 × factorial(2)"]
    B --> C["2 × factorial(1)"]
    C --> D["1 × factorial(0)"]
    D --> E["ベースケース: return 1"]
    E --> F["1 × 1 = 1"]
    F --> G["2 × 1 = 2"]
    G --> H["3 × 2 = 6"]

    style E fill:#66bb6a,color:#fff
    style H fill:#42a5f5,color:#fff
\`\`\`

\`\`\`javascript
function factorial(n) {
  if (n <= 1) return 1;       // ベースケース（止まる条件）
  return n * factorial(n - 1); // 再帰ケース（自分を呼ぶ）
}
// 思考: 「n! = n × (n-1)!」という数学的定義をそのままコードにしている
\`\`\`

### 再帰が自然な場面

\`\`\`javascript
// ツリー構造の探索（ファイルシステム等）
function listFiles(dir) {
  for (const item of readDir(dir)) {
    if (item.isDir) listFiles(item.path); // 再帰！
    else console.log(item.path);
  }
}
\`\`\`

## よくある間違い

### 間違い1: ベースケースを忘れる
\`\`\`javascript
function infinite(n) { return infinite(n - 1); } // 止まらない → スタックオーバーフロー
\`\`\`

### 間違い2: 再帰が常にベストと思う
単純なループで書ける場合は再帰より**ループの方が速くてメモリ効率が良い**。

## 変化で理解する

| 変更 | 結果 |
|------|------|
| ベースケースを削除 | 無限再帰→スタックオーバーフロー |
| 再帰→ループに変換 | 同じ結果、メモリ効率が改善 |
| 再帰→メモ化再帰 | 重複計算を排除、高速化 |

## 確認してみよう

1. 【再生】再帰の2つの要素（ベースケースと再帰ケース）をマトリョーシカで説明してみよう
2. 【弁別】再帰とループ、どちらが適切かの判断基準は？
3. 【生成】配列の合計を再帰で計算する関数を書いてみよう

> 振り返り: 再帰的思考は「複雑な問題を分割する」能力の基盤です`
});

// ===== 4. SOLID原則 =====
add({ question: "SOLID原則とは？保守しやすいコードの5原則", tags: ["SOLID", "単一責任", "開放閉鎖", "依存性逆転"], categoryPath: ["プログラミング", "原則", "SOLID"],
answer: `# SOLID原則

## 前提知識
- クラスやモジュールの基本
- **アナロジー**: SOLIDは「組織運営の5原則」
  - S: 一人が一つの役割（単一責任）
  - O: 既存の仕組みを壊さず拡張（開放閉鎖）
  - L: 代役が務まる（リスコフの置換）
  - I: 不要な仕事を押し付けない（インターフェース分離）
  - D: 上が下に依存しない（依存性逆転）

## なぜこれが重要か

**意外な事実**: 「動くコード」を書くのは開発時間の20%。残り80%は**保守と変更**。SOLID原則は変更に強いコードの設計指針。

> **一文まとめ: SOLID原則とは「変更・拡張・テストがしやすいコード」を設計するための5つの原則であり、複雑さの増大を防ぐガードレールです。**

## まず考えてみよう 🤔

1つのクラスに「ユーザー認証」「メール送信」「ログ出力」が全部入っている。何が問題？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    S["S: 単一責任\\n1クラス = 1つの理由で変更"] --> O["O: 開放閉鎖\\n拡張に開き、修正に閉じる"]
    O --> L["L: リスコフの置換\\n派生型は基底型と置換可能"]
    L --> I["I: インターフェース分離\\n必要なメソッドだけ公開"]
    I --> D["D: 依存性逆転\\n抽象に依存、具象に依存しない"]
\`\`\`

### 最も重要な2つ

**S — 単一責任原則**: 変更する理由が1つだけ
\`\`\`typescript
// ❌ 3つの理由で変更される
class UserService {
  authenticate() { }  // 認証ロジック変更時
  sendEmail() { }      // メール仕様変更時
  writeLog() { }       // ログ形式変更時
}

// ✅ 責任を分離
class AuthService { authenticate() { } }
class EmailService { sendEmail() { } }
class Logger { writeLog() { } }
\`\`\`

**D — 依存性逆転**: 「具体」ではなく「抽象」に依存する
\`\`\`typescript
// ❌ 具体に依存（MySQLに縛られる）
class UserService {
  db = new MySQLDatabase();
}

// ✅ 抽象に依存（DBを差し替え可能）
class UserService {
  constructor(private db: Database) { } // interfaceに依存
}
\`\`\`

## よくある間違い

### 間違い1: 過剰適用
10行のスクリプトにSOLIDを適用 → 50行の抽象化地獄。**規模に応じて適用**する。

### 間違い2: 単一責任 = 1メソッド1クラスと思う
「1つの変更理由」が基準。関連するメソッドは1クラスにまとめてよい。

## 確認してみよう

1. 【再生】SOLIDの5原則を「組織運営」のアナロジーで説明してみよう
2. 【弁別】DRYとSOLIDが矛盾する場面はある？どう判断する？
3. 【転移】今のプロジェクトで単一責任原則に違反しているクラスはある？

> 振り返り: SOLIDは「ルール」ではなく「判断の指針」。完璧に守る必要はなく、トレードオフを意識することが重要です`
});

// ===== 5. 関数合成 =====
add({ question: "関数合成とパイプラインパターン：データ変換を繋げる", tags: ["関数合成", "パイプライン", "メソッドチェーン", "純粋関数"], categoryPath: ["プログラミング", "原則", "関数合成"],
answer: `# 関数合成とパイプラインパターン

## 前提知識
- 関数の基本、高階関数（関数を引数に取る関数）
- **アナロジー**: 関数合成は「工場の組立ライン」。各工程（関数）が1つの加工を行い、次の工程にデータを渡す

## なぜこれが重要か

**意外な事実**: Unix哲学の「1つのことをうまくやるプログラムを、パイプで繋げる」は関数合成そのもの。\`cat file | grep error | sort | uniq -c\`

> **一文まとめ: 関数合成とは「小さな関数を繋げて複雑な処理を構築する」パターンであり、各関数が独立しているためテスト・再利用・理解が容易になります。**

## まず考えてみよう 🤔

「ユーザーリストから、20歳以上の名前を大文字にしてカンマ区切りにする」を1つの関数で書く？それとも分ける？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["データ"] --> B["filter\\n条件で絞る"]
    B --> C["map\\n変換する"]
    C --> D["join\\n結合する"]
    D --> E["結果"]

    style B fill:#42a5f5,color:#fff
    style C fill:#66bb6a,color:#fff
    style D fill:#ff8a65,color:#000
\`\`\`

### JavaScript/TypeScript

\`\`\`typescript
const result = users
  .filter(u => u.age >= 20)        // 20歳以上を抽出
  .map(u => u.name.toUpperCase())  // 名前を大文字に
  .join(", ");                      // カンマ区切りに

// 思考: 各ステップが「1つのことだけ」をする。テストも独立にできる
\`\`\`

### Rust

\`\`\`rust
let result: String = users.iter()
    .filter(|u| u.age >= 20)
    .map(|u| u.name.to_uppercase())
    .collect::<Vec<_>>()
    .join(", ");
// Rustのイテレータは遅延評価 — 最後のcollectまで実行されない
\`\`\`

## よくある間違い

### 間違い1: 1つのmapに全部詰め込む
\`\`\`javascript
// ❌ 読めない
users.map(u => u.age >= 20 ? u.name.toUpperCase() : null).filter(Boolean).join(",")

// ✅ 段階的に
users.filter(u => u.age >= 20).map(u => u.name.toUpperCase()).join(",")
\`\`\`

### 間違い2: 副作用を混ぜる
パイプライン内の関数は純粋関数（副作用なし）が理想。途中でAPIを呼んだりしない。

## 確認してみよう

1. 【再生】関数合成を「工場の組立ライン」で説明してみよう
2. 【弁別】forループで書く場合と比べた利点・欠点は？
3. 【生成】数値配列から「偶数だけ取り出し、2倍にして、合計する」パイプラインを書いてみよう

> 振り返り: filter→map→reduceの3つを覚えれば、ほとんどのデータ変換が書けます`
});

// ===== 6. discriminated union =====
add({ question: "TypeScriptのDiscriminated Union：型安全な条件分岐", tags: ["判別可能ユニオン", "タグ付きユニオン", "網羅性チェック", "never"], categoryPath: ["TypeScript", "型システム", "Discriminated Union"],
answer: `# Discriminated Union（判別可能ユニオン）

## 前提知識
- TypeScriptのユニオン型（\`A | B\`）
- **アナロジー**: 「仕分け用の色シール」。荷物（データ）に色シール（タグ）を貼っておけば、中身を開けなくても何が入っているかわかる

## なぜこれが重要か

**意外な事実**: Discriminated Unionを使うと、新しいケースを追加した時に**対応し忘れた箇所をコンパイラが全部教えてくれる**。

> **一文まとめ: Discriminated Unionとは「共通のプロパティ（判別子）を持つユニオン型」であり、switchで型安全に分岐し、網羅性をコンパイル時にチェックできます。**

## まず考えてみよう 🤔

\`\`\`typescript
type Shape = Circle | Rectangle;
type Circle = { kind: "circle"; radius: number };
type Rectangle = { kind: "rectangle"; width: number; height: number };

function area(s: Shape) { /* switch(s.kind)で分岐 */ }
\`\`\`

新しく\`Triangle\`を追加したら、\`area\`関数の修正忘れをどう検出する？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["Shape型のデータ"] --> B{s.kind は？}
    B -->|"circle"| C["Circle型として扱える\\nradiusにアクセス可能"]
    B -->|"rectangle"| D["Rectangle型として扱える\\nwidth, heightにアクセス可能"]
    B -->|その他| E["never型 → コンパイルエラー"]

    style C fill:#42a5f5,color:#fff
    style D fill:#66bb6a,color:#fff
    style E fill:#ef5350,color:#fff
\`\`\`

\`\`\`typescript
function area(s: Shape): number {
  switch (s.kind) {
    case "circle":
      return Math.PI * s.radius ** 2; // sはCircle型に絞られる
    case "rectangle":
      return s.width * s.height;       // sはRectangle型に絞られる
    default:
      const _exhaustive: never = s;    // 網羅性チェック！
      return _exhaustive;
  }
}
// Triangleを追加してここを更新し忘れると → コンパイルエラー
\`\`\`

### APIレスポンスでの実践

\`\`\`typescript
type ApiResult =
  | { status: "success"; data: User }
  | { status: "error"; message: string }
  | { status: "loading" };

function render(result: ApiResult) {
  switch (result.status) {
    case "loading": return "読み込み中...";
    case "error": return result.message; // message にアクセス可能
    case "success": return result.data.name; // data にアクセス可能
  }
}
\`\`\`

## よくある間違い

### 間違い1: 判別子を忘れる
\`\`\`typescript
type Bad = { radius: number } | { width: number };
// ↑ 判別子がない → switchで分岐できない
\`\`\`

### 間違い2: never チェックを省略
網羅性チェックがないと、新しいバリアント追加時にバグが静かに混入する。

## 確認してみよう

1. 【再生】Discriminated Unionを「仕分けシール」で説明してみよう
2. 【弁別】普通のユニオン型とDiscriminated Unionの違いは？
3. 【生成】API結果を\`{ type: "ok", data: T } | { type: "err", error: string }\`で定義してswitchで処理するコードを書いてみよう

> 🔑 閾概念: これを理解すると「型が正しければプログラムは正しい」という型駆動開発の考え方が身につきます`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 3: Added 6 entries. Total:", data.entries.length);
