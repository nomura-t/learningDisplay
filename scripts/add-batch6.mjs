#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";
const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 1. TypeScript mapped types =====
add({ question: "TypeScriptのMapped TypesとkeyofとtypeofとConditional Types", tags: ["Mapped Types", "keyof", "Conditional Types", "型レベル計算"], categoryPath: ["TypeScript", "型システム", "高度な型"],
answer: `# Mapped Types・keyof・Conditional Types

## 前提知識
- ジェネリクスとUtility Typesの基本
- **アナロジー**: Mapped Typesは「テンプレートエンジン」。元の型をループして、各プロパティに変換ルールを適用する

## なぜこれが重要か

**意外な事実**: TypeScriptの\`Partial<T>\`、\`Readonly<T>\`、\`Pick<T,K>\`は**全てMapped Typesで実装**されている。仕組みを知れば自作もできる。

> **一文まとめ: Mapped Typesは「既存の型のプロパティをループで変換する」仕組み、Conditional Typesは「型レベルのif文」であり、組み合わせると型レベルプログラミングが可能になります。**

## まず考えてみよう 🤔

\`Partial<T>\`の中身を見たことはありますか？想像してみてください。

---

## 仕組みを理解する

### keyof — 型のキーを取得

\`\`\`typescript
type User = { name: string; age: number; email: string };
type UserKeys = keyof User; // "name" | "age" | "email"
\`\`\`

### typeof — 値から型を取得

\`\`\`typescript
const config = { port: 3000, host: "localhost" };
type Config = typeof config; // { port: number; host: string }
\`\`\`

### Mapped Types — プロパティをループ変換

\`\`\`typescript
// Partial<T>の内部実装！
type MyPartial<T> = {
  [K in keyof T]?: T[K]; // 各プロパティをオプショナルに
};

// Readonly<T>の内部実装
type MyReadonly<T> = {
  readonly [K in keyof T]: T[K]; // 各プロパティをreadonlyに
};
\`\`\`

\`\`\`mermaid
flowchart LR
    A["User\\n{name: string, age: number}"] -->|"[K in keyof T]?"| B["Partial User\\n{name?: string, age?: number}"]
    A -->|"readonly [K in keyof T]"| C["Readonly User\\n{readonly name, readonly age}"]

    style A fill:#42a5f5,color:#fff
\`\`\`

### Conditional Types — 型レベルのif文

\`\`\`typescript
// T extends U ? X : Y （Tが Uに代入可能なら X、でなければ Y）
type IsString<T> = T extends string ? "yes" : "no";
type A = IsString<"hello">; // "yes"
type B = IsString<42>;       // "no"

// 実践: 配列の要素型を取り出す
type ElementOf<T> = T extends (infer E)[] ? E : never;
type X = ElementOf<string[]>;  // string
type Y = ElementOf<number[]>;  // number
\`\`\`

## よくある間違い

### 間違い1: keyofとObject.keysの混同
\`keyof\`は**型レベル**（コンパイル時）。\`Object.keys()\`は**値レベル**（実行時）。

### 間違い2: Conditional Typesのdistributive挙動
\`\`\`typescript
type ToArray<T> = T extends unknown ? T[] : never;
type Result = ToArray<string | number>; // string[] | number[] （分配される！）
\`\`\`

## 変化で理解する

| 変更 | 結果 |
|------|------|
| \`[K in keyof T]?\` → \`[K in keyof T]-?\` | Required\<T\>になる |
| \`T[K]\` → \`string\` | 全プロパティがstringに |
| \`extends string\` → \`extends number\` | 数値型の時だけマッチ |

## 確認してみよう

1. 【再生】Mapped Typesを「テンプレートエンジン」で説明してみよう
2. 【弁別】keyofとtypeofは何が違う？
3. 【生成】「全プロパティをstring型に変換する」Mapped Typeを書いてみよう
4. 【穴埋め】「Conditional Typesは型レベルの___文であり、T extends U ? ___ : ___の形式」

> 🔑 閾概念: これを理解すると「型でプログラムを書く」という新しい視点が開けます`
});

// ===== 2. Python辞書とセット =====
add({ question: "Pythonの辞書(dict)とセット(set)：高速な検索と重複排除", tags: ["dict", "set", "ハッシュテーブル", "内包表記"], categoryPath: ["Python", "データ構造", "辞書とセット"],
answer: `# Pythonの辞書(dict)とセット(set)

## 前提知識
- Pythonのリストの基本
- **アナロジー**: 辞書は「電話帳」（名前で番号を引く）、セットは「出席簿」（名前だけ、重複なし）

## なぜこれが重要か

**意外な事実**: リストの\`in\`検索はO(n)、辞書・セットの\`in\`検索は**O(1)**。100万件で1000倍以上の速度差。

> **一文まとめ: 辞書は「キーで値を引く」O(1)のデータ構造、セットは「重複のない集合」であり、検索・存在確認が多い場面でリストより圧倒的に速いです。**

## まず考えてみよう 🤔

100万人のユーザーリストから特定のユーザーを探す。リストと辞書、どちらが速い？

---

## 仕組みを理解する

\`\`\`python
# 辞書（dict）
user = {"name": "Alice", "age": 30, "city": "Tokyo"}
print(user["name"])    # O(1)で取得
user["email"] = "a@b"  # 追加もO(1)

# 辞書内包表記
squares = {x: x**2 for x in range(10)}  # {0:0, 1:1, 2:4, ...}

# セット（set）
fruits = {"apple", "banana", "cherry"}
print("apple" in fruits)  # O(1)で存在確認

# 重複排除
names = ["Alice", "Bob", "Alice", "Charlie", "Bob"]
unique = set(names)  # {"Alice", "Bob", "Charlie"}
\`\`\`

### セットの集合演算

\`\`\`mermaid
flowchart LR
    A["A = {1,2,3}"] --> U["A | B = {1,2,3,4,5}\\n和集合"]
    B["B = {3,4,5}"] --> U
    A --> I["A & B = {3}\\n積集合"]
    B --> I
    A --> D["A - B = {1,2}\\n差集合"]
    B --> D
\`\`\`

\`\`\`python
a = {1, 2, 3}
b = {3, 4, 5}
print(a | b)  # {1, 2, 3, 4, 5} 和集合
print(a & b)  # {3}             積集合
print(a - b)  # {1, 2}          差集合
\`\`\`

## よくある間違い

### 間違い1: 辞書のキーにリストを使う
\`\`\`python
d = {[1,2]: "value"}  # TypeError! リストはハッシュできない
d = {(1,2): "value"}  # OK: タプルは不変なのでキーにできる
\`\`\`

### 間違い2: 存在しないキーにアクセス
\`\`\`python
user = {"name": "Alice"}
user["age"]        # KeyError!
user.get("age", 0) # 0（デフォルト値を指定）
\`\`\`

## 変化で理解する

| 変更 | 結果 |
|------|------|
| list → set | 重複排除 + O(1)検索 |
| list → dict | キーでO(1)検索 |
| dict.get(k) → dict[k] | 存在しないキーでエラー |

## 確認してみよう

1. 【再生】辞書とセットを「電話帳と出席簿」で説明してみよう
2. 【弁別】リスト・辞書・セット、いつどれを使う？
3. 【生成】単語リストから「出現回数の辞書」を作るコードを書いてみよう

> 振り返り: 「データをどう格納するか」の選択がプログラムの速度を決めます`
});

// ===== 3. 関数型vsオブジェクト指向 =====
add({ question: "関数型プログラミングvsオブジェクト指向：2つのパラダイムの本質", tags: ["関数型", "オブジェクト指向", "パラダイム", "副作用"], categoryPath: ["プログラミング", "原則", "パラダイム比較"],
answer: `# 関数型プログラミング vs オブジェクト指向

## 前提知識
- 関数とクラスの基本
- **アナロジー**:
  - OOP = 「ロボット工場」。ロボット（オブジェクト）に命令を送る。ロボットは自分の状態を持つ
  - FP = 「数学の証明」。入力から出力を計算する。状態を持たない

## なぜこれが重要か

**意外な事実**: この2つは対立ではなく**補完関係**。Rustはどちらの要素も持つ。モダンな言語はほぼ全て両方をサポートしている。

> **一文まとめ: OOPは「データと振る舞いをまとめて状態を管理する」思想、FPは「状態を持たず入力から出力を計算する」思想であり、現代のプログラミングは両方を使い分けます。**

## まず考えてみよう 🤔

「ユーザーリストから20歳以上を抽出して名前のリストにする」をOOPとFP、どちらで書く方が自然？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    subgraph OOP["オブジェクト指向"]
        O1["データ + メソッド = オブジェクト"]
        O2["状態を持つ（mutable）"]
        O3["メッセージを送る"]
    end

    subgraph FP["関数型"]
        F1["データと関数は分離"]
        F2["状態を持たない（immutable）"]
        F3["関数を合成する"]
    end
\`\`\`

### 同じ処理を2つのスタイルで

\`\`\`typescript
// OOPスタイル
class UserFilter {
  private users: User[];
  constructor(users: User[]) { this.users = users; }
  getAdultNames(): string[] {
    const result: string[] = [];
    for (const u of this.users) {
      if (u.age >= 20) result.push(u.name);
    }
    return result;
  }
}
new UserFilter(users).getAdultNames();

// FPスタイル（思考: 「データ変換のパイプライン」）
const adultNames = users
  .filter(u => u.age >= 20)
  .map(u => u.name);
\`\`\`

### 使い分けの指針

| 場面 | 適切なスタイル | 理由 |
|------|-------------|------|
| UIコンポーネント | OOP or 両方 | 状態管理が必要 |
| データ変換 | **FP** | パイプラインが自然 |
| ゲームのキャラクター | **OOP** | エンティティが状態を持つ |
| APIレスポンス加工 | **FP** | 副作用のない変換 |
| データベース操作 | 両方 | リポジトリパターン(OOP) + クエリ(FP) |

### Rustの立場

Rustは**OOPでもFPでもない独自のパラダイム**:
- トレイト = インターフェース（OOP的）
- イテレータ + クロージャ = 関数合成（FP的）
- 所有権 = どちらにもない独自概念

## よくある間違い

### 間違い1: 「OOPは古い、FPが新しい」
両方とも1950年代からある。**適材適所**が正解。

### 間違い2: 「クラスを使えばOOP」
クラスに全ロジックを詰め込んだだけでは、OOPの本質（カプセル化、ポリモーフィズム）を活かせていない。

## 確認してみよう

1. 【再生】OOPとFPの本質的な違いを一文ずつで説明してみよう
2. 【弁別】「状態を持つ」と「状態を持たない」は具体的にどう違う？
3. 【転移】今書いているコードの中で、FPスタイルに変えた方が良い箇所は？

> 振り返り: パラダイムは「信仰」ではなく「道具」。状況に応じて使い分けることが重要です`
});

// ===== 4. セキュリティ基礎 =====
add({ question: "Webセキュリティの基礎：XSS, CSRF, SQLインジェクションを理解する", tags: ["XSS", "CSRF", "SQLインジェクション", "セキュリティ"], categoryPath: ["プログラミング", "Web基礎", "セキュリティ"],
answer: `# Webセキュリティの基礎

## 前提知識
- HTML/JavaScript/HTTPの基本
- **アナロジー**: セキュリティは「家の防犯」。玄関（入力フォーム）、窓（Cookie）、郵便受け（API）— それぞれに鍵が必要

## なぜこれが重要か

**意外な事実**: OWASPの調査で、Webアプリの脆弱性TOP3は**10年以上変わっていない**。知っていれば防げる基本的な攻撃ばかり。

> **一文まとめ: XSS（スクリプト注入）、CSRF（リクエスト偽装）、SQLi（クエリ注入）の3つは「ユーザー入力を信頼してしまう」ことが根本原因であり、入力の検証とエスケープで防げます。**

## 3つの攻撃と防御

\`\`\`mermaid
flowchart TD
    A["ユーザー入力"] --> B{適切に処理？}
    B -->|No| C["XSS: スクリプトが実行される"]
    B -->|No| D["SQLi: DBが操作される"]
    B -->|No| E["CSRF: 意図しない操作が実行される"]
    B -->|Yes| F["安全"]

    style C fill:#ef5350,color:#fff
    style D fill:#ef5350,color:#fff
    style E fill:#ef5350,color:#fff
    style F fill:#66bb6a,color:#fff
\`\`\`

### XSS（Cross-Site Scripting）

\`\`\`html
<!-- 攻撃者がフォームに入力 -->
<script>document.cookie送信</script>

<!-- ❌ そのまま表示 → スクリプト実行！ -->
<p>ユーザー名: <script>...</script></p>

<!-- ✅ エスケープして表示 → ただの文字列 -->
<p>ユーザー名: &lt;script&gt;...&lt;/script&gt;</p>
\`\`\`

**防御**: HTMLエスケープ。Reactは自動でエスケープしてくれる（dangerouslySetInnerHTML以外）。

### SQLインジェクション

\`\`\`sql
-- ❌ 文字列結合（危険）
"SELECT * FROM users WHERE name = '" + input + "'"
-- 入力: ' OR '1'='1
-- 結果: SELECT * FROM users WHERE name = '' OR '1'='1' （全件取得！）

-- ✅ プリペアドステートメント（安全）
"SELECT * FROM users WHERE name = ?" -- パラメータとして渡す
\`\`\`

### CSRF（Cross-Site Request Forgery）

攻撃者のサイトに罠リンクを仕込み、ログイン中のユーザーに**意図しない操作**を実行させる。

**防御**: CSRFトークン、SameSite Cookie。

## よくある間違い

### 間違い1: 「フロントエンドでバリデーションすれば安全」
フロントのバリデーションはUX向上のため。**セキュリティはサーバー側で必ずチェック**。

### 間違い2: 「フレームワークが守ってくれる」
多くは守ってくれるが、\`dangerouslySetInnerHTML\`や生SQLなど**エスケープを迂回する方法**を使うと脆弱になる。

## 確認してみよう

1. 【再生】3つの攻撃を「家の防犯」で説明してみよう
2. 【弁別】XSSとCSRFの違いは？攻撃の主体は誰？
3. 【転移】このLearning DisplayアプリのMarkdownRenderer（dangerouslySetInnerHTML使用）にXSSリスクはある？

> 🔑 閾概念: 「ユーザー入力は全て信頼できない」を理解すると、セキュリティの思考が自然に身につきます`
});

// ===== 5. 認知バイアスとプログラミング =====
add({ question: "認知バイアスとプログラミング：なぜバグを見逃すのか", tags: ["認知バイアス", "確証バイアス", "アンカリング", "メタ認知"], categoryPath: ["学習法", "認知科学", "認知バイアス"],
answer: `# 認知バイアスとプログラミング

## 前提知識
- プログラミングでバグに苦しんだ経験
- **アナロジー**: 認知バイアスは「歪んだレンズ」。同じコードを見ても、バイアスというフィルター越しでは問題が見えなくなる

## なぜこれが重要か

**意外な事実**: 研究によると、プログラマーは**自分が書いたコードのバグを発見する確率が他人より30%低い**。これは認知バイアスが原因。

> **一文まとめ: 認知バイアスとは「脳の効率化のための近道」が引き起こす判断の歪みであり、プログラミングではバグの見逃し・誤った設計判断・学習効率の低下を引き起こします。**

## プログラミングに影響する5つのバイアス

\`\`\`mermaid
flowchart TD
    A["認知バイアス"] --> B["確証バイアス\\n自分のコードが正しいと思い込む"]
    A --> C["アンカリング\\n最初の実装案に固執する"]
    A --> D["ダニング=クルーガー効果\\n知識が浅いほど自信過剰"]
    A --> E["サンクコスト\\n時間をかけたコードを捨てられない"]
    A --> F["流暢性の錯覚\\n読めた＝理解したと思い込む"]

    style B fill:#ef5350,color:#fff
    style F fill:#ef5350,color:#fff
\`\`\`

### 1. 確証バイアス — バグを見逃す最大の原因

「このコードは正しいはず」→ 正しいことを確認するテストだけ書く → 異常系を見逃す

**対策**: 「どうしたらこのコードを壊せるか？」と逆に考える

### 2. 流暢性の錯覚 — 学習の最大の敵

コードを読んで「わかった」→ 実際に書けない → 「あれ、わかってなかった」

**対策**: **能動想起**（読んだ後に自分の言葉で書く）。このアプリの「確認してみよう」がまさにこれ。

### 3. アンカリング — 設計を歪める

最初に思いついた設計に引っ張られる。より良い方法があっても見えない。

**対策**: 「最初の案を捨てて、3つ別の方法を考える」

### 4. サンクコスト — リファクタリングを妨げる

「3日かけたコードだから捨てられない」→ 悪いコードが残り続ける

**対策**: 「このコードを今から新しく書くとしたら、同じ設計にするか？」

### 5. ダニング=クルーガー効果 — 自信の罠

\`\`\`mermaid
flowchart LR
    A["知識ゼロ\\n自信ゼロ"] --> B["少し学んだ\\n自信MAX"]
    B --> C["もっと学んだ\\n自信が下がる"]
    C --> D["熟達\\n適切な自信"]

    style B fill:#ef5350,color:#fff
    style D fill:#66bb6a,color:#fff
\`\`\`

## 対策まとめ

| バイアス | 対策 |
|---------|------|
| 確証バイアス | 「壊すテスト」を書く |
| 流暢性の錯覚 | 能動想起メモを書く |
| アンカリング | 3つの代替案を出す |
| サンクコスト | 「今から書くなら？」と問う |
| ダニング=クルーガー | 「知らないことリスト」を作る |

## 確認してみよう

1. 【再生】プログラミングに最も影響する認知バイアスを2つ挙げてみよう
2. 【弁別】「流暢性の錯覚」と「理解」の違いは何か？
3. 【転移】最近書いたコードで「確証バイアス」が働いていた場面はある？
4. 【生成】自分の「認知バイアス対策チェックリスト」を3項目作ってみよう

> 🔑 閾概念: 認知バイアスの存在を知ること自体が、バイアスを軽減する第一歩（メタ認知の活性化）`
});

// ===== 6. フロー状態 =====
add({ question: "フロー状態に入るための条件：集中力を最大化する科学", tags: ["フロー状態", "集中力", "チクセントミハイ", "認知負荷管理"], categoryPath: ["学習法", "認知科学", "フロー状態"],
answer: `# フロー状態に入るための条件

## 前提知識
- 「集中していたら時間が溶けていた」経験
- **アナロジー**: フローは「サーフィンの波乗り」。適切な波（難易度）に乗れると気持ちよく進む。波が大きすぎると溺れ（不安）、小さすぎると退屈

## なぜこれが重要か

**意外な事実**: Csikszentmihalyi（チクセントミハイ）の研究で、フロー状態のプログラマーは通常時の**5倍の生産性**を示した。

> **一文まとめ: フロー状態とは「スキルと挑戦のバランスが取れた時に生じる完全な没入状態」であり、明確な目標・即時フィードバック・適切な難易度の3条件で意図的に誘発できます。**

## フローの3条件

\`\`\`mermaid
flowchart TD
    A["フロー状態"] --> B["1. 明確な目標\\n今何をすべきかわかっている"]
    A --> C["2. 即時フィードバック\\n進捗がすぐわかる"]
    A --> D["3. スキルと挑戦のバランス\\n難しすぎず簡単すぎない"]

    style A fill:#42a5f5,color:#fff
\`\`\`

### スキルと挑戦のバランス

\`\`\`mermaid
quadrantChart
    title スキルvs挑戦
    x-axis "スキル低" --> "スキル高"
    y-axis "挑戦低" --> "挑戦高"
    quadrant-1 "不安・パニック"
    quadrant-2 "フロー ★"
    quadrant-3 "退屈"
    quadrant-4 "リラックス"
\`\`\`

### プログラミングでフローに入る実践

| 条件 | 実践方法 |
|------|---------|
| **明確な目標** | タスクを25分のポモドーロに分割 |
| **即時フィードバック** | テスト駆動開発（書く→テスト→緑） |
| **適切な難易度** | 難しすぎたら分割、簡単すぎたら制約を追加 |

### フローを妨げるもの

| 妨害要因 | 対策 |
|---------|------|
| 通知（Slack、メール） | 集中時間中はオフにする |
| マルチタスク | 1つのタスクに絞る |
| 不明確な仕様 | 着手前に「完了条件」を書く |
| 環境の騒音 | ノイズキャンセリング or 一定の環境音 |

### この学習アプリとフロー

- **明確な目標**: 各エントリの「確認してみよう」がゴール
- **即時フィードバック**: 復習テストの添削結果
- **適切な難易度**: 学習ロードマップで自分のレベルに合った内容を選ぶ

## 確認してみよう

1. 【再生】フローの3条件を「サーフィン」で説明してみよう
2. 【弁別】フロー状態と「ただ集中している」の違いは？
3. 【転移】今日のプログラミングでフローに入るために、何を変えられる？
4. 【生成】自分の「フロー誘発チェックリスト」を作ってみよう

> 振り返り: フロー状態は偶然ではなく**設計できる**。環境と課題を整えることが鍵です`
});

// ===== 7. 並行処理と並列処理 =====
add({ question: "並行処理と並列処理の違い：Concurrency vs Parallelism", tags: ["並行処理", "並列処理", "スレッド", "非同期"], categoryPath: ["プログラミング", "基礎理論", "並行並列"],
answer: `# 並行処理と並列処理

## 前提知識
- 非同期処理の基本概念
- **アナロジー**:
  - 並行（Concurrent）= 「1人のシェフが複数の料理を交互に作る」
  - 並列（Parallel）= 「複数のシェフが同時に別の料理を作る」

## なぜこれが重要か

**意外な事実**: 並行と並列は**全く別の概念**なのに、多くの人が混同している。JavaScriptは並行処理はできるが、（Worker以外は）並列処理はできない。

> **一文まとめ: 並行処理は「複数タスクを交互に進める（1コア）」、並列処理は「複数タスクを同時に進める（複数コア）」であり、目的も使い方も異なります。**

## まず考えてみよう 🤔

JavaScriptで\`Promise.all([fetchA(), fetchB(), fetchC()])\`を実行した時、3つのリクエストは「並列」に実行されている？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    subgraph 並行["並行（Concurrent）"]
        direction LR
        C1["タスクA"] --> C2["タスクB"]
        C2 --> C3["タスクA"]
        C3 --> C4["タスクB"]
    end

    subgraph 並列["並列（Parallel）"]
        direction LR
        P1["コア1: タスクA"]
        P2["コア2: タスクB"]
    end
\`\`\`

| 特徴 | 並行（Concurrent） | 並列（Parallel） |
|------|-------------------|-----------------|
| CPUコア | 1つでも可能 | **複数必要** |
| 同時実行 | 交互に切り替え | 本当に同時 |
| 目的 | I/O待ちの効率化 | CPU処理の高速化 |
| 例 | async/await, goroutine | スレッド, Rayon |
| JS | ✅ イベントループ | ❌（Web Worker以外） |
| Rust | ✅ async/await | ✅ スレッド |

**クイズの答え**: JavaScriptのPromise.allは**並行**処理。I/Oの待ち時間を重ねているだけで、JSのコードは1スレッドで順に動いている。ネットワークI/Oはブラウザ/OSが並列に処理している。

## よくある間違い

### 間違い1: 「非同期 = 並列」と思う
JavaScriptの非同期は**並行**。シングルスレッドで交互に処理しているだけ。

### 間違い2: 並列にすれば常に速いと思う
スレッド間の同期コスト（ロック等）で、**少ないデータでは逆に遅くなる**ことがある。

## 変化で理解する

| 方式 | 言語 | I/O向き | CPU向き |
|------|------|---------|---------|
| async/await | JS, Rust | ✅ | ❌ |
| スレッド | Rust, Java | ✅ | ✅ |
| goroutine | Go | ✅ | ✅ |
| Web Worker | JS | ✅ | ✅ |

## 確認してみよう

1. 【再生】並行と並列を「シェフ」のアナロジーで説明してみよう
2. 【弁別】JavaScriptのPromise.allは並行？並列？なぜ？
3. 【穴埋め】「並行は1コアで___に切り替え、並列は複数コアで___に実行」

> 🔑 閾概念: この区別を理解すると、非同期プログラミングの「なぜ」が全て説明できるようになります`
});

// ===== 8. 正規表現 =====
add({ question: "正規表現(regex)入門：パターンで文字列を検索・置換する", tags: ["正規表現", "regex", "パターンマッチング", "文字列操作"], categoryPath: ["プログラミング", "基礎理論", "正規表現"],
answer: `# 正規表現（Regular Expressions）

## 前提知識
- 文字列の基本操作
- **アナロジー**: 正規表現は「高性能な検索窓」。通常の検索は完全一致だが、正規表現は「パターン」で検索できる

## なぜこれが重要か

**意外な事実**: 正規表現は1956年に数学者 Stephen Kleene が考案。70年以上経った今も**全てのプログラミング言語で使われている**。

> **一文まとめ: 正規表現とは「文字列のパターンを記述する言語」であり、メールアドレスの検証、ログの解析、テキストの置換など「パターンに合う文字列を見つける」全ての場面で使えます。**

## まず考えてみよう 🤔

以下の文字列からメールアドレスだけを抽出したい。どう書く？
\`"Contact us at info@example.com or support@test.co.jp"\`

---

## 仕組みを理解する

### 基本パターン

| パターン | 意味 | マッチ例 |
|---------|------|---------|
| \`.\` | 任意の1文字 | a, 1, @ |
| \`\\d\` | 数字 | 0-9 |
| \`\\w\` | 英数字+_ | a-z, 0-9, _ |
| \`\\s\` | 空白文字 | スペース, タブ |
| \`*\` | 0回以上 | "", "aaa" |
| \`+\` | 1回以上 | "a", "aaa" |
| \`?\` | 0か1回 | "", "a" |
| \`[abc]\` | a,b,cのどれか | "a", "b" |
| \`^...$\` | 先頭と末尾 | 完全一致 |

### 実例

\`\`\`javascript
// 電話番号 (090-1234-5678)
/\\d{3}-\\d{4}-\\d{4}/

// メールアドレス（簡易版）
/[\\w.]+@[\\w.]+\\.[a-z]{2,}/

// 日付 (2024-03-15)
/\\d{4}-\\d{2}-\\d{2}/
\`\`\`

\`\`\`javascript
const text = "Contact info@example.com or support@test.co.jp";
const emails = text.match(/[\\w.]+@[\\w.]+\\.[a-z]{2,}/g);
// ["info@example.com", "support@test.co.jp"]

// 置換
"hello world".replace(/world/, "Rust"); // "hello Rust"
\`\`\`

### Rustでの正規表現

\`\`\`rust
use regex::Regex;
let re = Regex::new(r"\\d{4}-\\d{2}-\\d{2}").unwrap();
let found = re.find("Date: 2024-03-15");
// Some(Match { start: 6, end: 16 })
\`\`\`

## よくある間違い

### 間違い1: 貪欲マッチの罠
\`\`\`javascript
"<b>bold</b>text<b>more</b>".match(/<b>.*<\\/b>/);
// "<b>bold</b>text<b>more</b>" ← 全部マッチ！

"<b>bold</b>text<b>more</b>".match(/<b>.*?<\\/b>/);
// "<b>bold</b>" ← 最短マッチ（?をつける）
\`\`\`

### 間違い2: 正規表現でHTMLをパースしようとする
正規表現はネスト構造を扱えない。HTMLパーサーを使うべき。

## 確認してみよう

1. 【再生】\`\\d+\`の意味を説明してみよう
2. 【弁別】\`*\`と\`+\`の違いは？
3. 【生成】「3桁-4桁の郵便番号」にマッチする正規表現を書いてみよう

> 振り返り: 正規表現は「読めると世界が変わる」スキル。少しずつパターンを覚えていきましょう`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 6: Added 8 entries. Total:", data.entries.length);
