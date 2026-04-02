import { readFileSync, writeFileSync } from 'fs';
import { randomUUID } from 'crypto';

const DATA_PATH = `${process.env.HOME}/.learning-display/data.json`;
const data = JSON.parse(readFileSync(DATA_PATH, 'utf-8'));
const now = new Date().toISOString();

const newEntries = [
  // ===== 1. String vs &str =====
  {
    id: randomUUID(),
    question: 'RustのString vs &strとは？文字列の2つの型を使い分ける',
    answer: `# RustのString vs &str — 文字列の2つの型を使い分ける

## 前提知識
- Rustの所有権と借用を理解していること
- **アナロジー**: Stringは「自分のノートに書いた文章」、&strは「図書館の本にある文章を指さしている状態」
  - 共通点: どちらも文字列データにアクセスできる
  - 相違点: ノート（String）は書き足したり消したりできるが、指さし（&str）は読むだけ。ノートは自分で管理（ヒープ割り当て）、指さしは管理不要

## なぜこれが重要か

**意外な事実**: Rustで \`"hello"\` と書いたとき、それは \`String\` ではなく \`&str\` 型。多くの言語では文字列リテラルと文字列オブジェクトの区別がないが、Rustではこの2つは**まったく別の型**。

| 言語 | 文字列型の数 | 使い分け |
|------|------------|---------|
| Python | 1 (\`str\`) | 不要 |
| JavaScript | 1 (\`string\`) | 不要 |
| Java | 2 (\`String\`, \`char[]\`) | ほぼ\`String\`だけ使う |
| **Rust** | **2以上** | **常に意識が必要** |

> **一文まとめ: Stringはヒープに確保された所有権を持つ可変文字列、&strはどこかの文字列データへの不変な参照（スライス）であり、「所有するか借りるか」で使い分ける。**

## まず考えてみよう 🤔

以下のコード、どれがコンパイルエラーになるでしょうか？

\`\`\`rust
// A
let s: &str = "hello";

// B
let s: String = "hello";

// C
let s: String = String::from("hello");
let r: &str = &s;

// D
let s: &str = "hello";
let owned: String = s;
\`\`\`

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — メモリ上の違い（具体例）

\`\`\`mermaid
flowchart LR
    subgraph スタック
        S1["String\\nptr | len | cap"]
        S2["&str\\nptr | len"]
    end

    subgraph ヒープ
        H1["h | e | l | l | o"]
    end

    subgraph バイナリ
        B1["h | e | l | l | o"]
    end

    S1 --> H1
    S2 --> B1

    style S1 fill:#42a5f5,color:#fff
    style S2 fill:#66bb6a,color:#fff
    style H1 fill:#ef9a9a,color:#000
    style B1 fill:#e0e0e0,color:#000
\`\`\`

\`\`\`rust
fn main() {
    // &str: バイナリに埋め込まれた文字列への参照（所有権なし）
    let greeting: &str = "hello";
    // 思考: リテラルはプログラム全体で有効 → 'static ライフタイム

    // String: ヒープに確保された文字列（所有権あり）
    let mut name = String::from("world");
    // 思考: 変更したい → 所有権が必要 → String を使う
    name.push_str("!");  // OK: Stringは可変
    // greeting.push_str("!"); // エラー: &strは不変
}
\`\`\`

### パターンを理解する — 使い分けのルール（抽象化）

\`\`\`mermaid
flowchart TD
    Q1{"文字列を変更する？"}
    Q1 -->|Yes| S["String を使う"]
    Q1 -->|No| Q2{"所有権が必要？"}
    Q2 -->|Yes| S
    Q2 -->|No| R["&str を使う"]

    Q3{"関数の引数は？"}
    Q3 --> R2["&str を受け取る\\n（より汎用的）"]

    style S fill:#42a5f5,color:#fff
    style R fill:#66bb6a,color:#fff
    style R2 fill:#66bb6a,color:#fff
\`\`\`

**黄金ルール**: 関数の引数は \`&str\` で受け取る。\`String\` も \`&str\` も渡せる。

\`\`\`rust
// 良い: &strを受け取る → String も &str も渡せる
fn greet(name: &str) {
    println!("Hello, {name}!");
}

fn main() {
    let owned = String::from("Alice");
    let borrowed = "Bob";

    greet(&owned);   // String → &str に自動変換（Deref coercion）
    greet(borrowed);  // &str をそのまま渡す
}
\`\`\`

### 実践で使う — 変換（再具体化）

\`\`\`rust
fn main() {
    // &str → String（所有権を作る）
    let s1: String = "hello".to_string();
    let s2: String = String::from("hello");
    let s3: String = "hello".to_owned();

    // String → &str（借用する）
    let r: &str = &s1;        // 参照を取る
    let r2: &str = s1.as_str(); // 明示的に変換
}
\`\`\`

## よくある間違い

### 間違い1: リテラルをStringに直接代入する

\`\`\`rust
let s: String = "hello"; // エラー: &str を String に代入できない
\`\`\`

**なぜ**: \`"hello"\` は \`&str\` 型。\`String\` はヒープ割り当てが必要なので、暗黙変換はしない。
**解決**: \`String::from("hello")\` または \`"hello".to_string()\`

### 間違い2: &strを返そうとしてライフタイムエラー

\`\`\`rust
fn make_greeting(name: &str) -> &str {
    let s = format!("Hello, {name}!"); // Stringが作られる
    &s // エラー: sは関数終了で破棄される
}
\`\`\`

**なぜ**: \`format!\` は \`String\` を返す。関数終了で破棄されるので参照を返せない。
**解決**: \`String\` を返す → \`fn make_greeting(name: &str) -> String\`

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`String\` → \`&str\` | 変更不可、所有権なし | 参照は読み取り専用 |
| \`&str\` → \`String\` | ヒープ割り当てが発生 | 所有権の獲得にはコストがある |
| 関数引数 \`String\` → \`&str\` | より多くの型を受け取れる | 汎用性が上がる |
| \`&String\` → \`&str\` | ほぼ同じだが\`&str\`が推奨 | Deref coercionで自動変換される |

## 類似概念との比較

| 観点 | String | &str | &String |
|------|--------|------|---------|
| 所有権 | あり | なし | なし |
| 可変性 | mut で可変 | 不変 | 不変（参照なので） |
| メモリ | ヒープ | どこでも（スタック/ヒープ/バイナリ） | ヒープのStringへの参照 |
| サイズ | 可変（3ワード） | 固定（2ワード） | 固定（1ワード） |
| 関数引数に推奨 | 所有権が必要な時のみ | **推奨** | 避ける |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["所有権"] --> B["String vs &str ★"]
    B --> C["スライス全般"]
    B --> D["Deref coercion"]
    A --> E["ライフタイム"]
    E -.-> B

    style B fill:#42a5f5,color:#fff
\`\`\`

> 🔑 **閾概念**: String vs &str を理解すると、Rustの「所有するか借りるか」という設計哲学が文字列だけでなく、Vec/スライス、Box/参照など**あらゆる場面に適用されるパターン**だと見えてきます。

## 確認してみよう

1. 【再生】String と &str のメモリ上の違いを、スタックとヒープを使って説明してみよう
2. 【弁別】関数の引数に \`String\` ではなく \`&str\` を使うべき理由は？
3. 【転移】\`Vec<T>\` と \`&[T]\`（スライス）の関係は、String と &str の関係とどう似ている？
4. 【生成】\`&str\` を受け取って \`String\` を返す関数を1つ書いてみよう
5. 【穴埋め】「Stringは___に確保され___を持つ。&strは文字列データへの___で___権を持たない」

## 振り返り

> 💡 **SOLO自己評価**:
> - String と &str の定義を言える → L2
> - それぞれの特徴を列挙できる → L3
> - なぜ2つの型が必要かを所有権システムとの関係で説明できる → **L4（目標）**
> - Vec/&[T] やBox/&Tに同じパターンを適用できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['String', '&str', '文字列スライス', 'ヒープ割り当て'],
    categoryPath: ['Rust', '型システム', '文字列型'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 2. Vec<T> =====
  {
    id: randomUUID(),
    question: 'RustのVec<T>とは？可変長配列の仕組み',
    answer: `# RustのVec<T> — 可変長配列の仕組み

## 前提知識
- Rustの所有権とヒープ割り当ての基本を理解していること
- String型の仕組みを知っていると理解が早い
- **アナロジー**: Vecは「伸び縮みするファイルボックス」。書類（要素）を追加できるし、最後の書類を取り出せる。容量が足りなくなったら、より大きなボックスに引っ越す
  - 共通点: 動的にサイズが変わるコレクション
  - 相違点: ファイルボックスの引っ越しは手動だが、Vecは自動で再割り当てされる

## なぜこれが重要か

**意外な事実**: \`String\` は内部的に \`Vec<u8>\` で実装されている。Vecを理解すれば、Stringの振る舞いの大部分も理解できる。

固定長配列 \`[T; N]\` はサイズがコンパイル時に決まるので、実行時にデータを追加できない。Webアプリでユーザーのリストを扱ったり、ファイルから行を読み込んだり — **実行時にサイズが変わるデータ**にはVecが必要。

> **一文まとめ: Vec<T>はヒープに確保される可変長の配列であり、要素の追加・削除を所有権ルールに従いながら安全に行えるRustの最も基本的なコレクション型。**

## まず考えてみよう 🤔

\`\`\`rust
let mut v = Vec::new();
v.push(1);
v.push(2);
v.push(3);
let first = &v[0];
v.push(4);
println!("{first}");
\`\`\`

このコードはコンパイルが通るでしょうか？通らないとしたら、なぜ？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — メモリレイアウト（具体例）

\`\`\`mermaid
flowchart LR
    subgraph スタック
        V["Vec\\nptr | len: 3 | cap: 4"]
    end

    subgraph ヒープ
        H["10 | 20 | 30 | _空き_"]
    end

    V --> H

    style V fill:#42a5f5,color:#fff
    style H fill:#ef9a9a,color:#000
\`\`\`

\`\`\`rust
fn main() {
    // 作成方法1: Vec::new() + push
    let mut v = Vec::new();
    // 思考: 型推論 → 最初のpushで型が決まる
    v.push(10);
    v.push(20);
    v.push(30);

    // 作成方法2: vec! マクロ（便利）
    let v2 = vec![10, 20, 30];
    // 思考: 要素がわかっている場合はこちらが簡潔
}
\`\`\`

### パターンを理解する — 3つの数値（抽象化）

Vecは3つの値でメモリを管理する:

| 値 | 意味 | 例 |
|-----|------|-----|
| ptr | ヒープ上のデータへのポインタ | 0x7f... |
| len | 現在の要素数 | 3 |
| cap | 確保済みの容量 | 4 |

**容量が足りなくなったら**: 新しいメモリを確保（通常2倍）→ データをコピー → 古いメモリを解放

\`\`\`mermaid
flowchart TD
    A["push(40)"] --> B{"len < cap?"}
    B -->|Yes| C["そのまま追加\\nlen += 1"]
    B -->|No| D["新しいメモリ確保\\n（容量2倍）"]
    D --> E["データをコピー"]
    E --> F["古いメモリを解放"]
    F --> G["新しい場所に追加"]

    style D fill:#ef5350,color:#fff
    style F fill:#ef5350,color:#fff
\`\`\`

### 実践で使う — アクセスとイテレーション（再具体化）

\`\`\`rust
fn main() {
    let mut v = vec![10, 20, 30, 40, 50];

    // インデックスアクセス（パニックの可能性あり）
    let third = v[2]; // 30
    // 思考: 範囲外アクセスはパニック → 安全にしたいならget()

    // 安全なアクセス（Option<&T>を返す）
    match v.get(10) {
        Some(val) => println!("値: {val}"),
        None => println!("範囲外"),  // こちらが実行される
    }

    // イテレーション
    for item in &v {
        // 思考: &v で参照のイテレーション → 所有権を奪わない
        println!("{item}");
    }

    // 可変イテレーション
    for item in &mut v {
        *item += 100; // 各要素に100を足す
    }
}
\`\`\`

## よくある間違い

### 間違い1: 参照を保持したまま変更する（クイズの答え）

\`\`\`rust
let mut v = vec![1, 2, 3];
let first = &v[0];  // 不変参照を取得
v.push(4);           // エラー！可変借用と不変借用の同時使用
println!("{first}");
\`\`\`

**なぜ**: \`push\` で再割り当てが起きると、\`first\` が無効なメモリを指す可能性がある。借用チェッカーがこれを防ぐ。
**解決**: 参照の使用を終えてから \`push\` する。

### 間違い2: 所有権を奪うイテレーションの後にVecを使う

\`\`\`rust
let v = vec![String::from("a"), String::from("b")];
for s in v {        // 所有権がループ変数に移動
    println!("{s}");
}
// println!("{:?}", v); // エラー！vは使えない
\`\`\`

**解決**: \`for s in &v\` で参照イテレーションにする。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`v[0]\` → \`v.get(0)\` | パニックなし、Option返却 | 安全なアクセス |
| \`for s in v\` → \`for s in &v\` | 所有権を奪わない | 借用イテレーション |
| \`Vec::new()\` → \`Vec::with_capacity(100)\` | 再割り当てを減らせる | パフォーマンス最適化 |
| \`Vec<i32>\` → \`Vec<String>\` | 要素のムーブセマンティクスが変わる | Copy型 vs 非Copy型 |

## 類似概念との比較

| 観点 | Vec<T> | [T; N]（配列） | &[T]（スライス） |
|------|--------|---------------|-----------------|
| サイズ | 可変 | 固定（コンパイル時決定） | 固定（実行時決定） |
| メモリ | ヒープ | スタック | どこでも |
| 所有権 | あり | あり | なし（借用） |
| 追加・削除 | 可能 | 不可能 | 不可能 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["所有権"] --> B["String / &str"]
    A --> C["Vec<T> ★"]
    C --> D["スライス &[T]"]
    C --> E["HashMap"]
    C --> F["イテレータ"]
    B -.->|"構造が同じ"| C

    style C fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】Vecの3つの内部値（ptr, len, cap）をそれぞれ説明してみよう
2. 【弁別】\`v[0]\` と \`v.get(0)\` の違いは？どちらをいつ使う？
3. 【転移】StringがVec<u8>で実装されていることを踏まえ、\`String::push_str\` で何が起きているか推測してみよう
4. 【生成】Vec<String>を受け取り、各要素を大文字にした新しいVecを返す関数を書いてみよう
5. 【穴埋め】「Vecは要素数が___を超えると、___倍の容量の新しいメモリを___に確保し、データを___する」

## 振り返り

> 💡 **SOLO自己評価**:
> - Vecの定義が言える → L2
> - push, get, イテレーションの使い方を列挙できる → L3
> - 再割り当てと借用チェッカーの関係を説明できる → **L4（目標）**
> - String/Vec/スライスの統一的なパターンを説明できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['Vec', '可変長配列', 'push/pop', 'ヒープ割り当て'],
    categoryPath: ['Rust', 'コレクション', 'Vec'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 3. HashMap =====
  {
    id: randomUUID(),
    question: 'RustのHashMapとは？キーと値のペアを管理する',
    answer: `# RustのHashMap — キーと値のペアを管理する

## 前提知識
- Vec<T>の基本を理解していること
- 所有権の移動（ムーブ）を理解していること
- **アナロジー**: HashMapは「ロッカー」。番号（キー）を指定するとすぐに中身（値）が取り出せる。棚を端から探すVecと違い、番号から直接アクセスできる
  - 共通点: データを保存して後から取り出す
  - 相違点: ロッカーは番号順に並んでいるが、HashMapの内部は順序が保証されない

## なぜこれが重要か

**意外な事実**: HashMapの検索は**平均O(1)**。100万件のデータがあっても、1件のデータがあっても、検索にかかる時間はほぼ同じ。Vecの線形検索O(n)と比べると、データが増えるほど差は歴然。

> **一文まとめ: HashMapはキーをハッシュ関数で変換してインデックスを求めることで、任意のキーから値をO(1)で検索・挿入・削除できるコレクション型。**

## まず考えてみよう 🤔

\`\`\`rust
use std::collections::HashMap;

let mut scores = HashMap::new();
let team = String::from("Blue");
scores.insert(team, 10);
println!("{team}");
\`\`\`

このコードはコンパイルが通るでしょうか？通らないとしたら、なぜ？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — ハッシュの仕組み（具体例）

\`\`\`mermaid
flowchart LR
    K1["key: \\"Blue\\""] --> H["ハッシュ関数"]
    H --> I["インデックス: 3"]
    I --> B["バケット[3]\\nBlue → 10"]

    K2["key: \\"Red\\""] --> H2["ハッシュ関数"]
    H2 --> I2["インデックス: 7"]
    I2 --> B2["バケット[7]\\nRed → 25"]

    style H fill:#42a5f5,color:#fff
    style H2 fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
use std::collections::HashMap;

fn main() {
    let mut scores = HashMap::new();
    // 思考: キーと値のペアを挿入。型はinsertで推論される
    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Red"), 25);

    // 思考: getはOption<&V>を返す → キーがない場合に安全
    let blue_score = scores.get("Blue");
    match blue_score {
        Some(score) => println!("Blue: {score}"),
        None => println!("チームが見つからない"),
    }
}
\`\`\`

### パターンを理解する — entry API（抽象化）

HashMapの最も強力な機能は \`entry\` API。「キーがあれば取得、なければ挿入」をエレガントに書ける。

\`\`\`rust
use std::collections::HashMap;

fn main() {
    let text = "hello world wonderful world";
    let mut word_count = HashMap::new();

    for word in text.split_whitespace() {
        // 思考: entryでキーの存在チェックと挿入を一度に行う
        // or_insert: キーがなければデフォルト値を挿入し、&mut Vを返す
        let count = word_count.entry(word).or_insert(0);
        *count += 1;
    }
    // {"hello": 1, "world": 2, "wonderful": 1}
}
\`\`\`

\`\`\`mermaid
flowchart TD
    A["entry(key)"] --> B{"キーが存在する？"}
    B -->|Yes| C["OccupiedEntry\\n既存の値への&mut V"]
    B -->|No| D["VacantEntry"]
    D --> E["or_insert(default)\\nデフォルト値を挿入して&mut V"]
    D --> F["or_insert_with(|| ...)\\nクロージャで値を計算"]

    style A fill:#42a5f5,color:#fff
    style C fill:#66bb6a,color:#fff
    style E fill:#66bb6a,color:#fff
\`\`\`

### 実践で使う（再具体化）

\`\`\`rust
use std::collections::HashMap;

fn main() {
    let mut config: HashMap<&str, &str> = HashMap::new();
    config.insert("host", "localhost");
    config.insert("port", "8080");

    // イテレーション（順序は不定）
    for (key, value) in &config {
        println!("{key}: {value}");
    }

    // 値の上書き
    config.insert("port", "3000"); // 既存のキーに挿入 → 上書き

    // キーがない場合のみ挿入
    config.entry("port").or_insert("9999"); // portは既にある → 無視
    config.entry("debug").or_insert("true"); // debugはない → 挿入
}
\`\`\`

## よくある間違い

### 間違い1: Stringキーの所有権を奪われる（クイズの答え）

\`\`\`rust
let mut scores = HashMap::new();
let team = String::from("Blue");
scores.insert(team, 10);  // teamの所有権がHashMapに移動
// println!("{team}"); // エラー！teamは使えない
\`\`\`

**なぜ**: \`insert\` はキーの所有権を奪う。String（ヒープ割り当て型）はムーブされる。
**解決**: \`team.clone()\` でコピーするか、\`&str\` をキーに使う。

### 間違い2: getの戻り値がOption<&V>であることを忘れる

\`\`\`rust
let score = scores.get("Blue");
let doubled = score * 2; // エラー！scoreはOption<&i32>
\`\`\`

**解決**: \`scores.get("Blue").copied().unwrap_or(0)\` や \`match\` で処理する。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`insert\` 2回（同じキー） | 値が上書きされる | 同一キーは1つだけ |
| \`entry().or_insert()\` | キーがない時だけ挿入 | 条件付き挿入 |
| キー型 \`String\` → \`&str\` | 所有権を奪わない | 借用キーは軽量 |
| \`HashMap\` → \`BTreeMap\` | キーがソート順に並ぶ | 順序保証が必要な場合 |

## 類似概念との比較

| 観点 | HashMap<K,V> | Vec<T> | BTreeMap<K,V> |
|------|-------------|--------|--------------|
| 検索 | O(1) 平均 | O(n) | O(log n) |
| 順序 | なし | インデックス順 | キーのソート順 |
| キー型 | Hash + Eq必須 | なし（インデックス） | Ord必須 |
| 用途 | キーバリュー検索 | 順序付きリスト | ソート済み検索 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Vec<T>"] --> B["HashMap<K,V> ★"]
    B --> C["BTreeMap"]
    B --> D["HashSet"]
    A --> E["イテレータ"]
    E -.-> B

    style B fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】HashMapが検索O(1)を実現する仕組みを「ハッシュ関数」「バケット」を使って説明してみよう
2. 【弁別】\`insert\` と \`entry().or_insert()\` の違いは？
3. 【転移】JavaScriptのMapオブジェクトとRustのHashMapの所有権の扱いの違いは？
4. 【生成】文字列のVecを受け取り、各文字列の出現回数を数えるHashMapを返す関数を書いてみよう
5. 【穴埋め】「HashMapのinsertはキーの___を奪う。getは___を返すのでパターンマッチか___で処理する」

## 振り返り

> 💡 **SOLO自己評価**:
> - HashMapの定義が言える → L2
> - insert, get, entry の使い方を列挙できる → L3
> - 所有権の移動とentry APIの利点を因果関係で説明できる → **L4（目標）**
> - 他の言語のMapとの構造的差異を説明できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['HashMap', 'キーバリュー', 'entry API', 'ハッシュ関数'],
    categoryPath: ['Rust', 'コレクション', 'HashMap'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 4. エラーハンドリング =====
  {
    id: randomUUID(),
    question: 'Rustのエラーハンドリング：unwrap, expect, ?演算子の使い分け',
    answer: `# Rustのエラーハンドリング — unwrap, expect, ?演算子の使い分け

## 前提知識
- Result<T, E> と Option<T> の基本的な構造を知っていること
- パターンマッチ（match）の基本を理解していること
- **アナロジー**: エラーハンドリングは「荷物の受け取り方」
  - \`match\`: 自分で箱を開けて中身を確認する（最も丁寧）
  - \`unwrap\`: 「中身があるはず！」と箱を引きちぎる（なかったらパニック）
  - \`expect\`: 「中身があるはず！なかったらこの理由で問題」と引きちぎる
  - \`?\`: 「中身がなかったら上司（呼び出し元）に報告」と委任する
  - 共通点: すべてResult/Optionから値を取り出す手段
  - 相違点: エラー時の振る舞いが違う（パニック vs 伝播 vs 処理）

## なぜこれが重要か

**意外な事実**: Rustにはtry-catch構文が**存在しない**。多くの言語で当たり前のtry-catchの代わりに、Rustは\`Result\`型と\`?\`演算子でエラーを「値」として扱う。これによりエラーの見落としがコンパイル時に検出される。

> **一文まとめ: unwrapはプロトタイプ用の「失敗したらパニック」、expectは理由付きパニック、?演算子は「失敗したら呼び出し元に返す」エラー伝播であり、本番コードでは?演算子を使うのが正しい作法。**

## まず考えてみよう 🤔

以下の3つのコード、本番のWebサーバーに使うべきなのはどれ？

\`\`\`rust
// A
let file = File::open("config.toml").unwrap();

// B
let file = File::open("config.toml").expect("設定ファイルが見つかりません");

// C
let file = File::open("config.toml")?;
\`\`\`

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — エラー処理の段階（具体例）

\`\`\`mermaid
flowchart TD
    R["Result<T, E>"] --> M{"どう処理する？"}
    M -->|"丁寧に処理"| MATCH["match で分岐"]
    M -->|"失敗=バグ"| UNWRAP["unwrap()\\nパニック"]
    M -->|"失敗=バグ+理由"| EXPECT["expect(msg)\\nメッセージ付きパニック"]
    M -->|"呼び出し元に委任"| QUESTION["? 演算子\\nエラー伝播"]

    MATCH --> OK1["Ok(v) → vを使う"]
    MATCH --> ERR1["Err(e) → エラー処理"]

    UNWRAP --> OK2["Ok(v) → vを返す"]
    UNWRAP --> PANIC1["Err(_) → パニック！"]

    QUESTION --> OK3["Ok(v) → vを返す"]
    QUESTION --> RETURN["Err(e) → return Err(e)"]

    style PANIC1 fill:#ef5350,color:#fff
    style RETURN fill:#f9a825,color:#000
    style OK1 fill:#66bb6a,color:#fff
\`\`\`

\`\`\`rust
use std::fs::File;
use std::io::Read;

fn main() {
    // 1. match: 最も丁寧（すべてのケースを明示的に処理）
    let file = match File::open("config.toml") {
        Ok(f) => f,
        Err(e) => {
            eprintln!("ファイルを開けません: {e}");
            return;
        }
    };

    // 2. unwrap: 成功を確信している場合（失敗 = プログラムのバグ）
    // 思考: テストやプロトタイプでは便利、本番では避ける
    let file = File::open("config.toml").unwrap();

    // 3. expect: unwrapにエラーメッセージを追加
    // 思考: デバッグ時に「何が失敗したか」がわかりやすい
    let file = File::open("config.toml")
        .expect("config.tomlが必要です");
}
\`\`\`

### パターンを理解する — ?演算子（抽象化）

\`\`\`rust
use std::fs;
use std::io;

// 思考: 戻り値がResult<T, E>の関数でのみ ? が使える
fn read_config() -> Result<String, io::Error> {
    // ? は以下のmatchの省略形:
    // match File::open("config.toml") {
    //     Ok(f) => f,
    //     Err(e) => return Err(e),  // 即座にエラーを返す
    // }
    let content = fs::read_to_string("config.toml")?;
    Ok(content)
}
\`\`\`

**?演算子のチェーン**: 複数のエラーが起きうる処理を簡潔に書ける。

\`\`\`rust
fn read_and_parse() -> Result<Config, Box<dyn std::error::Error>> {
    // 思考: 各行で失敗したら即座にエラーを呼び出し元に返す
    let content = fs::read_to_string("config.toml")?;  // IO エラー
    let config: Config = toml::from_str(&content)?;      // パースエラー
    Ok(config)
}
\`\`\`

### 実践で使う — 使い分けガイド（再具体化）

\`\`\`mermaid
flowchart TD
    Q1{"このコードはどこで動く？"}
    Q1 -->|"テスト/プロトタイプ"| A["unwrap / expect"]
    Q1 -->|"本番コード"| Q2{"エラーを処理できる？"}
    Q2 -->|"はい"| B["match / if let"]
    Q2 -->|"いいえ（上に伝播）"| C["? 演算子"]
    Q2 -->|"エラー=バグ（起きてはいけない）"| D["expect + 理由"]

    style A fill:#f9a825,color:#000
    style B fill:#66bb6a,color:#fff
    style C fill:#42a5f5,color:#fff
    style D fill:#ef5350,color:#fff
\`\`\`

## よくある間違い

### 間違い1: main関数で?演算子を使おうとする（古いRust）

\`\`\`rust
fn main() {
    let content = fs::read_to_string("file.txt")?; // 古いRustではエラー
}
\`\`\`

**解決**: mainの戻り値を \`Result\` にする。

\`\`\`rust
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let content = fs::read_to_string("file.txt")?;
    Ok(())
}
\`\`\`

### 間違い2: 本番コードでunwrapを多用する

\`\`\`rust
// 悪い: ユーザー入力に対してunwrap
let age: i32 = input.parse().unwrap(); // "abc"でパニック！
\`\`\`

**なぜ問題か**: ユーザー入力は信頼できない。パニックはプログラム全体を停止させる。
**解決**: matchや\`?\`でエラーを適切に処理する。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`unwrap()\` → \`expect("理由")\` | エラーメッセージが具体的に | デバッグ容易性 |
| \`unwrap()\` → \`?\` | パニックではなく伝播 | 回復可能なエラー処理 |
| \`?\` → \`match\` | エラーの詳細な分岐処理 | きめ細かい制御 |
| \`Result\` → \`Option\` | \`?\`はNoneをそのまま返す | 同じ演算子で両方使える |

## 類似概念との比較

| 観点 | unwrap | expect | ? 演算子 | match |
|------|--------|--------|---------|-------|
| エラー時 | パニック | メッセージ付きパニック | 呼び出し元に返す | 自分で処理 |
| 簡潔さ | ★★★ | ★★★ | ★★★ | ★ |
| 安全性 | ★ | ★ | ★★★ | ★★★ |
| 用途 | テスト/確実な場面 | バグ表明 | 本番のエラー伝播 | 詳細な分岐 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Result / Option"] --> B["unwrap/expect/?演算子 ★"]
    B --> C["カスタムエラー型"]
    C --> D["thiserror / anyhow"]
    A --> E["パターンマッチ"]
    E -.-> B

    style B fill:#42a5f5,color:#fff
\`\`\`

> 🔑 **閾概念**: ?演算子を理解すると、Rustの「エラーは例外ではなく値」という設計哲学が見え、try-catchベースの言語とは根本的に異なるエラーモデルだと気づきます。

## 確認してみよう

1. 【再生】unwrap, expect, ?演算子のエラー時の振る舞いをそれぞれ説明してみよう
2. 【弁別】unwrapとexpectの違いは？expectを使うべき場面は？
3. 【転移】JavaScriptのtry-catchとRustの?演算子、どちらが「エラーを見落としにくい」か、理由とともに説明してみよう
4. 【生成】ファイルを読んで行数を返す関数を?演算子を使って書いてみよう
5. 【穴埋め】「?演算子はResult型のOkなら___を取り出し、Errなら___に___する省略構文」

## 振り返り

> 💡 **SOLO自己評価**:
> - 各メソッドの定義が言える → L2
> - unwrap/expect/?の使い分けを列挙できる → L3
> - なぜ本番で?が推奨されるか因果関係を説明できる → **L4（目標）**
> - 他言語のエラーモデル（try-catch）と構造的に比較できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['unwrap', 'expect', '?演算子', 'エラー伝播'],
    categoryPath: ['Rust', 'エラーハンドリング'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 5. Box<T> =====
  {
    id: randomUUID(),
    question: 'RustのBox<T>とは？ヒープにデータを置く最もシンプルな方法',
    answer: `# RustのBox<T> — ヒープにデータを置く最もシンプルな方法

## 前提知識
- スタックとヒープの違いを知っていること
- 所有権とムーブの基本を理解していること
- **アナロジー**: Boxは「宅配ボックス」。大きな家具（データ）をそのまま手渡し（スタック）するのは大変なので、宅配ボックス（Box）に入れて倉庫（ヒープ）に保管し、伝票（ポインタ）だけ渡す
  - 共通点: 大きなものを効率的に扱うための間接化
  - 相違点: 宅配ボックスは返却可能だが、Box<T>はドロップ時にデータごと解放される（所有権がある）

## なぜこれが重要か

**意外な事実**: 再帰的なデータ構造（リンクリスト、木構造）はBoxなしではRustで定義できない。なぜなら、コンパイラは型のサイズをコンパイル時に知る必要があるが、再帰的な型は**無限のサイズ**になってしまうから。

\`\`\`rust
// これはコンパイルエラー！サイズが無限
enum List {
    Cons(i32, List),  // List の中に List → List の中に List → ...
    Nil,
}
\`\`\`

> **一文まとめ: Box<T>はデータをヒープに確保する最もシンプルなスマートポインタであり、再帰的型の定義やサイズの大きいデータの効率的な受け渡しに使う。**

## まず考えてみよう 🤔

\`\`\`rust
enum List {
    Cons(i32, List),
    Nil,
}
\`\`\`

このコードのコンパイルエラーを、Boxを使ってどう解決する？\`List\`の中の\`List\`をどう変えれば、サイズが有限になる？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — メモリレイアウト（具体例）

\`\`\`mermaid
flowchart LR
    subgraph スタック
        B["Box<T>\\nptr（8バイト固定）"]
    end

    subgraph ヒープ
        D["T のデータ\\n（任意のサイズ）"]
    end

    B --> D

    style B fill:#42a5f5,color:#fff
    style D fill:#ef9a9a,color:#000
\`\`\`

\`\`\`rust
fn main() {
    // 思考: Box::newでヒープにデータを確保
    let b = Box::new(5);
    // bはスタック上のポインタ（8バイト）
    // 5はヒープ上にある

    // 思考: Deref により通常の値と同じように使える
    println!("b = {b}"); // 自動的にDerefされる
} // ← bがドロップ → ヒープのデータも解放される
\`\`\`

### パターンを理解する — 再帰的型の解決（抽象化）

\`\`\`rust
enum List {
    // 思考: Box<List>は固定サイズのポインタ → コンパイラがサイズを計算できる
    Cons(i32, Box<List>),
    Nil,
}

fn main() {
    // リスト: 1 → 2 → 3 → Nil
    let list = List::Cons(1,
        Box::new(List::Cons(2,
            Box::new(List::Cons(3,
                Box::new(List::Nil))))));
}
\`\`\`

\`\`\`mermaid
flowchart LR
    C1["Cons(1, ·)"] -->|Box| C2["Cons(2, ·)"]
    C2 -->|Box| C3["Cons(3, ·)"]
    C3 -->|Box| N["Nil"]

    style C1 fill:#42a5f5,color:#fff
    style C2 fill:#42a5f5,color:#fff
    style C3 fill:#42a5f5,color:#fff
    style N fill:#9e9e9e,color:#fff
\`\`\`

### 実践で使う（再具体化）

\`\`\`rust
// ユースケース1: 大きなデータをムーブのコストなく渡す
struct BigData {
    payload: [u8; 1_000_000], // 1MBのデータ
}

fn process(data: Box<BigData>) {
    // 思考: Box<BigData>のムーブはポインタ（8バイト）のコピーだけ
    // BigDataを直接渡すと1MBのコピーが発生する
    println!("処理中...");
}

// ユースケース2: トレイトオブジェクト
fn make_printer() -> Box<dyn std::fmt::Display> {
    // 思考: dyn Traitはサイズ不明 → Boxで包む必要がある
    Box::new(42)
}
\`\`\`

## よくある間違い

### 間違い1: 不必要にBoxを使う

\`\`\`rust
// 悪い: 小さなデータにBoxは不要（オーバーヘッドになる）
let x = Box::new(5);  // i32(4バイト)をわざわざヒープに置く意味がない

// 良い: そのまま使う
let x = 5;
\`\`\`

**ルール**: Boxが必要なのは (1)再帰的型、(2)大きなデータ、(3)トレイトオブジェクトの場合。

### 間違い2: BoxとRcを混同する

\`\`\`rust
let a = Box::new(5);
let b = a;   // 所有権がbに移動（ムーブ）
// let c = a; // エラー！aは使えない
\`\`\`

**Box = 単一所有者**。複数の所有者が必要なら \`Rc<T>\` を使う。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`Box::new(5)\` → \`5\` | スタックに直接置かれる | 小さいデータはBoxが不要 |
| \`Box<T>\` → \`Rc<T>\` | 複数箇所から所有できる | 共有所有権 |
| \`Box<T>\` → \`&T\` | 所有権なし、借用のみ | 参照は所有しない |
| \`Box<dyn Trait>\` → \`impl Trait\` | 静的ディスパッチ | コンパイル時に型が決まる |

## 類似概念との比較

| 観点 | Box<T> | &T | Rc<T> | Arc<T> |
|------|--------|-----|-------|--------|
| 所有権 | あり（単一） | なし | あり（共有） | あり（共有+スレッド安全） |
| メモリ | ヒープ | どこでも | ヒープ | ヒープ |
| コスト | 割り当て1回 | ゼロコスト | 参照カウント | アトミック参照カウント |
| 用途 | 再帰型/大データ | 一時的な借用 | 共有グラフ構造 | マルチスレッド共有 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["所有権"] --> B["Box<T> ★"]
    B --> C["Rc<T> / Arc<T>"]
    B --> D["トレイトオブジェクト"]
    A --> E["借用 &T"]

    style B fill:#42a5f5,color:#fff
\`\`\`

> 🔑 **閾概念**: Box<T>を理解すると、「スタックに置けないものはポインタ経由でヒープに置く」というパターンが、Rc、Arc、さらにはトレイトオブジェクト（\`dyn Trait\`）全体に共通する原則だと見えてきます。

## 確認してみよう

1. 【再生】Box<T>が必要な3つの場面を挙げてみよう
2. 【弁別】Box<T>と&Tの違いは？所有権の観点で説明してみよう
3. 【転移】C++のstd::unique_ptrとBox<T>の共通点と相違点は？
4. 【生成】Boxを使って二分木（BinaryTree）のデータ構造を定義してみよう
5. 【穴埋め】「Box<T>はデータを___に確保し、スタックには___サイズの___だけを置く」

## 振り返り

> 💡 **SOLO自己評価**:
> - Boxの定義が言える → L2
> - 再帰型、大データ、トレイトオブジェクトの用途を列挙できる → L3
> - なぜ再帰型にBoxが必要かをメモリレイアウトで説明できる → **L4（目標）**
> - Box/Rc/Arc/&Tの統一的なパターン（間接化）を説明できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['Box', 'スマートポインタ', 'ヒープ割り当て', '再帰的型'],
    categoryPath: ['Rust', 'スマートポインタ', 'Box'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 6. Rc<T> / Arc<T> =====
  {
    id: randomUUID(),
    question: 'RustのRc<T>とArc<T>とは？複数の所有者を持つ方法',
    answer: `# RustのRc<T>とArc<T> — 複数の所有者を持つ方法

## 前提知識
- 所有権の基本（各値には所有者が1人だけ）を理解していること
- Box<T>がヒープに単一所有者のデータを置くことを知っていること
- **アナロジー**: Rc<T>は「共有ドキュメント」。Google Docsのリンクを複数人に共有できる。最後の人がリンクを削除したらドキュメントが消える
  - 共通点: 複数の参照者がいて、最後の参照者がいなくなったら破棄される
  - 相違点: Google Docsは同時編集可能だが、Rc<T>はデフォルトで読み取り専用（不変）

## なぜこれが重要か

**意外な事実**: Rustの所有権ルール「各値には所有者が1人」は、グラフ構造のようなデータでは障壁になる。ノードAからもノードBからも同じノードCを参照したい場合、所有権ルールだけでは表現できない。

\`\`\`mermaid
flowchart TD
    A["ノードA"] --> C["ノードC"]
    B["ノードB"] --> C
    style C fill:#ef5350,color:#fff
\`\`\`

「ノードCの所有者は誰？」→ AもBも所有者でなければならない → **共有所有権が必要**

> **一文まとめ: Rc<T>は参照カウントで複数の所有者を実現するシングルスレッド用スマートポインタ、Arc<T>はそのマルチスレッド安全版であり、所有権を共有する必要がある場面で使う。**

## まず考えてみよう 🤔

\`\`\`rust
use std::rc::Rc;

let a = Rc::new(vec![1, 2, 3]);
let b = Rc::clone(&a);
let c = Rc::clone(&a);
\`\`\`

\`Rc::clone\` は \`Vec::clone\` と同じくデータ全体をコピーするでしょうか？メモリ上には \`vec![1, 2, 3]\` が何個存在する？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — 参照カウント（具体例）

\`\`\`mermaid
flowchart LR
    subgraph スタック
        A["a: Rc"]
        B["b: Rc"]
        C["c: Rc"]
    end

    subgraph ヒープ
        D["count: 3\\nvec![1, 2, 3]"]
    end

    A --> D
    B --> D
    C --> D

    style D fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2, 3]);
    // 思考: Rc::cloneはデータをコピーしない！参照カウントを+1するだけ
    let b = Rc::clone(&a);  // count: 2
    let c = Rc::clone(&a);  // count: 3

    println!("参照カウント: {}", Rc::strong_count(&a)); // 3

    // 思考: a, b, c は同じヒープ上のデータを指している
    // メモリ上にvec![1,2,3]は1つだけ！
}
// c がドロップ → count: 2
// b がドロップ → count: 1
// a がドロップ → count: 0 → データが解放される
\`\`\`

### パターンを理解する — RcとArcの違い（抽象化）

\`\`\`mermaid
flowchart TD
    Q{"マルチスレッドで共有する？"}
    Q -->|No| RC["Rc<T>\\n（シングルスレッド）"]
    Q -->|Yes| ARC["Arc<T>\\n（マルチスレッド安全）"]

    RC --> NOTE1["カウント操作が高速\\n（アトミック操作不要）"]
    ARC --> NOTE2["カウント操作がアトミック\\n（スレッド安全だが少し遅い）"]

    style RC fill:#42a5f5,color:#fff
    style ARC fill:#66bb6a,color:#fff
\`\`\`

\`\`\`rust
use std::sync::Arc;
use std::thread;

fn main() {
    let data = Arc::new(vec![1, 2, 3]);

    let handles: Vec<_> = (0..3).map(|i| {
        let data = Arc::clone(&data); // 思考: 各スレッドにArcのクローンを渡す
        thread::spawn(move || {
            println!("スレッド{i}: {:?}", data);
        })
    }).collect();

    for h in handles {
        h.join().unwrap();
    }
}
\`\`\`

### 実践で使う（再具体化）

\`\`\`rust
use std::rc::Rc;

// 共有されるデータ（グラフのノード）
#[derive(Debug)]
struct Node {
    value: i32,
    children: Vec<Rc<Node>>,
}

fn main() {
    // 共有ノード: leafはbranch1とbranch2の両方から参照される
    let leaf = Rc::new(Node { value: 3, children: vec![] });

    let branch1 = Rc::new(Node {
        value: 1,
        children: vec![Rc::clone(&leaf)],
    });

    let branch2 = Rc::new(Node {
        value: 2,
        children: vec![Rc::clone(&leaf)],
    });

    // leafの参照カウント: 3（leaf + branch1 + branch2）
    println!("leaf count: {}", Rc::strong_count(&leaf));
}
\`\`\`

## よくある間違い

### 間違い1: Rc<T>をスレッド間で共有しようとする

\`\`\`rust
use std::rc::Rc;
use std::thread;

let data = Rc::new(5);
let data2 = Rc::clone(&data);
thread::spawn(move || {
    println!("{data2}"); // エラー！Rc<T>はSendを実装していない
});
\`\`\`

**なぜ**: Rc<T>の参照カウント操作はアトミックではなく、スレッド安全ではない。
**解決**: \`Arc<T>\` を使う。

### 間違い2: Rc<T>で循環参照を作ってメモリリーク

\`\`\`rust
// A → B → A の循環参照 → 参照カウントが0にならない → メモリリーク！
\`\`\`

**解決**: 循環参照の一方を \`Weak<T>\`（弱い参照）にする。Weakはカウントに含まれない。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`Box<T>\` → \`Rc<T>\` | 共有所有権 | 複数箇所から所有 |
| \`Rc<T>\` → \`Arc<T>\` | スレッド安全 | アトミックカウント |
| \`Rc<T>\` → \`Rc<RefCell<T>>\` | 内部可変性 | 共有+変更可能 |
| \`Rc::clone\` → \`.clone()\` | 同じ動作だが意図が不明瞭 | Rc::cloneが推奨 |

## 類似概念との比較

| 観点 | Box<T> | Rc<T> | Arc<T> | &T |
|------|--------|-------|--------|-----|
| 所有者 | 1人 | 複数 | 複数 | 0人（借用） |
| スレッド安全 | - | ✗ | ✓ | ✓（Sync時） |
| オーバーヘッド | 割り当て | カウント管理 | アトミックカウント | なし |
| 可変性 | 可能 | RefCell併用 | Mutex併用 | 不変 |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["所有権（単一所有者）"] --> B["Box<T>"]
    B --> C["Rc<T> / Arc<T> ★"]
    C --> D["Weak<T>（循環参照防止）"]
    C --> E["RefCell / Mutex（内部可変性）"]

    style C fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】Rc::cloneがデータをコピーしない仕組みを「参照カウント」で説明してみよう
2. 【弁別】RcとArcの違いは？なぜ2つ必要なのか？
3. 【転移】C++のshared_ptrとRc<T>の共通点は？Rustが循環参照にGCを使わない理由は？
4. 【生成】2つのVecが同じデータを共有するコードをRcで書いてみよう
5. 【穴埋め】「Rc<T>は___をカウントし、カウントが___になるとデータを___する。スレッド間では___を使う」

## 振り返り

> 💡 **SOLO自己評価**:
> - Rc/Arcの定義が言える → L2
> - 参照カウントの増減メカニズムを列挙できる → L3
> - なぜBoxではなくRcが必要な場面があるかを図で説明できる → **L4（目標）**
> - shared_ptr/GCとの構造的比較ができる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['Rc', 'Arc', '参照カウント', '共有所有権'],
    categoryPath: ['Rust', 'スマートポインタ', 'Rc/Arc'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 7. モジュールシステム =====
  {
    id: randomUUID(),
    question: 'Rustのモジュールシステム：mod, use, pubの使い方',
    answer: `# Rustのモジュールシステム — mod, use, pubの使い方

## 前提知識
- Rustのプロジェクト構造（src/main.rsまたはsrc/lib.rs）を知っていること
- **アナロジー**: モジュールシステムは「会社の組織図」
  - \`mod\`: 部署を作る（名前空間の定義）
  - \`pub\`: 外部に公開する窓口（パブリックAPI）
  - \`use\`: よく使う部署にショートカットを作る（インポート）
  - 共通点: 階層構造で整理し、アクセス制御する
  - 相違点: 会社は部署間の自由なやり取りが可能だが、Rustはデフォルトでプライベート

## なぜこれが重要か

**意外な事実**: Rustのモジュールは**デフォルトですべてプライベート**。他の多くの言語（Python, JavaScript）ではデフォルトで公開だが、Rustでは明示的に\`pub\`をつけない限り、親モジュールからさえアクセスできない。

> **一文まとめ: Rustのモジュールシステムは mod で名前空間を定義し、pub でアクセス制御し、use でパスを短縮する仕組みであり、デフォルトプライベートの原則で意図しない公開を防ぐ。**

## まず考えてみよう 🤔

\`\`\`rust
mod garden {
    fn grow() {
        println!("Growing!");
    }
}

fn main() {
    garden::grow();
}
\`\`\`

このコードはコンパイルが通るでしょうか？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — ファイル構造とモジュールの対応（具体例）

\`\`\`mermaid
flowchart TD
    subgraph "ファイル構造"
        F1["src/main.rs"]
        F2["src/garden.rs"]
        F3["src/garden/vegetables.rs"]
    end

    subgraph "モジュールツリー"
        M1["crate（ルート）"]
        M2["garden"]
        M3["vegetables"]
        M1 --> M2
        M2 --> M3
    end

    F1 -.-> M1
    F2 -.-> M2
    F3 -.-> M3

    style M1 fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
// src/main.rs
mod garden;  // 思考: 「gardenモジュールはsrc/garden.rsにある」と宣言

fn main() {
    garden::grow();  // 公開された関数を使う
}

// src/garden.rs
pub fn grow() {  // 思考: pubをつけないと外から呼べない！
    println!("Growing!");
}

pub mod vegetables {  // 思考: サブモジュールもpubで公開
    pub fn plant() {
        println!("Planting!");
    }
}
\`\`\`

### パターンを理解する — アクセス制御（抽象化）

\`\`\`mermaid
flowchart TD
    subgraph "可視性ルール"
        R1["pub: どこからでもアクセス可"]
        R2["pub(crate): 同じクレート内のみ"]
        R3["pub(super): 親モジュールのみ"]
        R4["なし: 同じモジュール内のみ"]
    end

    R1 --- R2 --- R3 --- R4

    style R1 fill:#66bb6a,color:#fff
    style R4 fill:#ef5350,color:#fff
\`\`\`

\`\`\`rust
mod outer {
    pub mod inner {
        pub fn public_fn() {}       // 誰でもアクセス可
        pub(crate) fn crate_fn() {} // クレート内のみ
        pub(super) fn super_fn() {} // outerモジュールのみ
        fn private_fn() {}          // innerモジュール内のみ
    }

    pub fn call() {
        inner::public_fn();  // OK
        inner::crate_fn();   // OK（同じクレート内）
        inner::super_fn();   // OK（親モジュール）
        // inner::private_fn(); // エラー！
    }
}
\`\`\`

### 実践で使う — use によるパス短縮（再具体化）

\`\`\`rust
// 長い: 毎回フルパスを書く
std::collections::HashMap::new();

// useでインポート
use std::collections::HashMap;
let map = HashMap::new();  // 短くなった

// 複数インポート
use std::collections::{HashMap, HashSet, BTreeMap};

// 別名をつける（名前衝突時に便利）
use std::fmt::Result as FmtResult;
use std::io::Result as IoResult;

// モジュール自体をインポート（推奨パターン）
use std::collections;
let map = collections::HashMap::<String, i32>::new();
// 思考: どこから来た型かが明確になる
\`\`\`

## よくある間違い

### 間違い1: pubをつけ忘れる（クイズの答え）

\`\`\`rust
mod garden {
    fn grow() {} // pubがない → プライベート
}
garden::grow(); // エラー！
\`\`\`

**解決**: \`pub fn grow()\` にする。**Rustはデフォルトプライベート**が原則。

### 間違い2: ファイル名とモジュール宣言の不一致

\`\`\`
src/
  main.rs     // mod garden; と書いた
  my_garden.rs  // ファイル名が違う → 見つからない！
\`\`\`

**ルール**: \`mod garden;\` は \`src/garden.rs\` または \`src/garden/mod.rs\` を探す。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`fn f()\` → \`pub fn f()\` | 外部からアクセス可能に | 可視性の制御 |
| \`pub\` → \`pub(crate)\` | クレート内限定に | より厳密なアクセス制御 |
| \`use std::collections::HashMap\` → \`use std::collections\` | モジュール単位でインポート | 出所が明確になる |
| \`garden.rs\` → \`garden/mod.rs\` | サブモジュールが追加可能に | ディレクトリベースの構造 |

## 類似概念との比較

| 観点 | Rust (mod/pub) | JavaScript (import/export) | Python (import) |
|------|---------------|--------------------------|----------------|
| デフォルト | プライベート | プライベート（ESM） | パブリック |
| 公開方法 | pub | export | _ prefix で慣習的に非公開 |
| インポート | use | import | import |
| 名前空間 | mod（階層的） | ファイル単位 | パッケージ/ファイル |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Cargo / crate"] --> B["モジュール ★"]
    B --> C["pub / 可視性"]
    B --> D["use / パス"]
    B --> E["トレイト公開設計"]

    style B fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】mod, pub, use のそれぞれの役割を一言で説明してみよう
2. 【弁別】\`pub\` と \`pub(crate)\` の違いは？ライブラリ作成時にどう使い分ける？
3. 【転移】JavaScriptの \`export/import\` と Rustの \`pub/use\` の対応関係は？最も異なる点は？
4. 【生成】\`math\` モジュールに \`add\` と \`multiply\` 関数を定義し、main.rsから使うコードを書いてみよう
5. 【穴埋め】「Rustのモジュールはデフォルトで___。外部に公開するには___キーワードが必要。___で長いパスを短縮できる」

## 振り返り

> 💡 **SOLO自己評価**:
> - mod/pub/useの定義が言える → L2
> - 各可視性レベルの使い分けを列挙できる → L3
> - デフォルトプライベートの設計意図とファイル構造の対応を説明できる → **L4（目標）**
> - 他言語のモジュールシステムと構造的に比較できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['mod', 'use', 'pub', 'モジュールシステム'],
    categoryPath: ['Rust', 'モジュール'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 8. Cargo / Crate =====
  {
    id: randomUUID(),
    question: 'CargoとCrateとは？Rustのパッケージ管理を理解する',
    answer: `# CargoとCrate — Rustのパッケージ管理を理解する

## 前提知識
- npmやpipなど他の言語のパッケージマネージャを使ったことがあると理解が早い
- **アナロジー**: Cargoは「物流センター」、crateは「出荷する箱」
  - Cargo = npm/pip にあたるビルド+パッケージ管理ツール
  - crate = npm package / pip package にあたるライブラリ単位
  - Cargo.toml = package.json / pyproject.toml にあたる設定ファイル
  - 共通点: 依存関係の管理、ビルド、公開の一連の流れ
  - 相違点: Cargoはビルドシステムとパッケージマネージャが統合されている（npm + webpack が一体化したイメージ）

## なぜこれが重要か

**意外な事実**: Cargoはビルドシステム + パッケージマネージャ + テストランナー + ドキュメント生成 + ベンチマーク実行の**5つの機能を1つのツール**に統合している。C/C++ではこれらすべてに別のツール（CMake, Conan, Google Test, Doxygen, Google Benchmark）が必要。

> **一文まとめ: CargoはRustの統合ビルドツールであり、Cargo.tomlに依存関係とメタデータを記述するだけで、ビルド・テスト・依存解決・公開まで一貫して管理できる。**

## まず考えてみよう 🤔

\`\`\`toml
[dependencies]
serde = "1.0"
\`\`\`

この \`"1.0"\` は「バージョン1.0.0ぴったり」を意味するでしょうか？それとも別の意味？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — プロジェクト構造（具体例）

\`\`\`mermaid
flowchart TD
    subgraph "Cargoプロジェクト"
        CT["Cargo.toml\\n（設定ファイル）"]
        CL["Cargo.lock\\n（ロックファイル）"]
        SM["src/main.rs\\n（バイナリクレート）"]
        SL["src/lib.rs\\n（ライブラリクレート）"]
        ST["tests/\\n（統合テスト）"]
    end

    CT -->|"依存解決"| CL
    CT -->|"ビルド設定"| SM
    CT -->|"ビルド設定"| SL

    style CT fill:#42a5f5,color:#fff
    style CL fill:#66bb6a,color:#fff
\`\`\`

\`\`\`bash
# プロジェクト作成
cargo new my_project      # バイナリプロジェクト
cargo new my_lib --lib     # ライブラリプロジェクト

# 主要コマンド
cargo build               # コンパイル
cargo run                  # コンパイル + 実行
cargo test                 # テスト実行
cargo check                # コンパイルチェック（バイナリ生成なし、高速）
cargo doc --open           # ドキュメント生成 + ブラウザで開く
\`\`\`

### パターンを理解する — Cargo.tomlの構造（抽象化）

\`\`\`toml
[package]
name = "my_project"       # クレート名
version = "0.1.0"         # SemVer
edition = "2021"          # Rustエディション

[dependencies]
serde = "1.0"             # crates.ioから取得
serde_json = "1.0"
tokio = { version = "1", features = ["full"] } # フィーチャー指定

[dev-dependencies]        # テスト時のみの依存
rand = "0.8"
\`\`\`

**バージョン指定の意味**（クイズの答え）:

| 指定 | 意味 | 範囲 |
|------|------|------|
| \`"1.0"\` | ^1.0 と同じ | >=1.0.0, <2.0.0 |
| \`"=1.0.5"\` | ぴったり | 1.0.5のみ |
| \`">=1.0, <1.5"\` | 範囲指定 | 1.0.0〜1.4.x |

\`"1.0"\` は「1.0.0ぴったり」ではなく「1.x.xの最新互換バージョン」を意味する（SemVerの互換性保証）。

### 実践で使う — クレートの種類（再具体化）

\`\`\`mermaid
flowchart LR
    subgraph "バイナリクレート"
        BM["src/main.rs\\n→ 実行可能ファイル"]
    end

    subgraph "ライブラリクレート"
        LB["src/lib.rs\\n→ 他のプロジェクトが使えるライブラリ"]
    end

    subgraph "両方持てる"
        BOTH["src/main.rs + src/lib.rs\\n→ CLIツール + ライブラリ"]
    end

    style BM fill:#42a5f5,color:#fff
    style LB fill:#66bb6a,color:#fff
    style BOTH fill:#f9a825,color:#000
\`\`\`

\`\`\`rust
// src/lib.rs（ライブラリとして公開する部分）
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

// src/main.rs（CLIとして実行する部分）
use my_project::add;  // 思考: 自分のライブラリクレートを使う

fn main() {
    println!("{}", add(1, 2));
}
\`\`\`

## よくある間違い

### 間違い1: Cargo.lockをgitignoreに入れてしまう（バイナリプロジェクト）

**ルール**:
- **バイナリプロジェクト**: Cargo.lock を**コミットする**（再現可能なビルドのため）
- **ライブラリプロジェクト**: Cargo.lock を**gitignoreに入れる**（依存先が柔軟に解決すべき）

### 間違い2: cargo buildの遅さに驚く（初回ビルド）

初回ビルドはすべての依存をコンパイルするため遅い。2回目以降はインクリメンタルビルドで高速。
**tip**: \`cargo check\` はバイナリを生成しないのでさらに高速。開発中はこちらを使う。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`cargo build\` → \`cargo build --release\` | 最適化ビルド（遅いが速い実行ファイル） | デバッグ vs リリース |
| \`cargo build\` → \`cargo check\` | バイナリ生成なし | コンパイルチェックだけ |
| \`[dependencies]\` → \`[dev-dependencies]\` | テスト時のみ使用 | 本番に含まれない |
| \`"1.0"\` → \`"=1.0.5"\` | 正確なバージョン固定 | 互換性 vs 再現性 |

## 類似概念との比較

| 観点 | Cargo (Rust) | npm (JS) | pip (Python) |
|------|-------------|----------|-------------|
| 設定ファイル | Cargo.toml | package.json | pyproject.toml |
| ロックファイル | Cargo.lock | package-lock.json | requirements.txt |
| レジストリ | crates.io | npmjs.com | PyPI |
| ビルド統合 | あり（一体化） | なし（別ツール必要） | なし |
| テスト統合 | あり（cargo test） | あり（npm test） | なし（pytest等） |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Cargo / crate ★"] --> B["モジュールシステム"]
    A --> C["crates.io\\n（外部ライブラリ）"]
    B --> D["pub / 可視性"]
    A --> E["Cargoワークスペース"]

    style A fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】CargoがRust開発で担う5つの役割を挙げてみよう
2. 【弁別】\`cargo build\` と \`cargo check\` の違いは？開発中はどちらを使う？
3. 【転移】npmの \`package.json\` と Cargo の \`Cargo.toml\` の構造的な共通点と違いは？
4. 【生成】新しいライブラリプロジェクトを作り、serde を依存に追加する手順を書いてみよう
5. 【穴埋め】「Cargo.tomlの\`"1.0"\`は___を意味し、互換性のある___バージョンまで自動更新される。ロックファイルは___プロジェクトではコミットする」

## 振り返り

> 💡 **SOLO自己評価**:
> - Cargoとcrateの定義が言える → L2
> - 主要なコマンドと設定項目を列挙できる → L3
> - SemVerの互換性ルールとロックファイルの関係を説明できる → **L4（目標）**
> - 他言語のパッケージ管理と構造的に比較できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['Cargo', 'crate', 'Cargo.toml', 'パッケージ管理'],
    categoryPath: ['Rust', 'ツール', 'Cargo'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 9. テスト =====
  {
    id: randomUUID(),
    question: 'Rustのテストの書き方：#[test]とassert!マクロ',
    answer: `# Rustのテストの書き方 — #[test]とassert!マクロ

## 前提知識
- Rustの関数定義とモジュールの基本を理解していること
- Cargo の基本的なコマンド（\`cargo build\`, \`cargo run\`）を知っていること
- **アナロジー**: テストは「品質検査員」。出荷前に製品（コード）が仕様通りか確認する
  - \`#[test]\`: 「この関数は検査項目です」というラベル
  - \`assert!\`: 「この条件を満たさなければ不合格」というチェック
  - 共通点: 期待する結果と実際の結果を比較する
  - 相違点: 製品検査は目視だが、テストは自動で繰り返し実行できる

## なぜこれが重要か

**意外な事実**: Rustのテスト機能は言語とツールチェーンに**組み込まれている**。外部テストフレームワーク（JestやPyTest）を別途インストールする必要がない。\`#[test]\` をつけて \`cargo test\` するだけ。

> **一文まとめ: #[test]属性でテスト関数を宣言し、assert!マクロで条件を検証し、cargo testで実行する。Rustではテストが言語に統合されているため、別途ツールを導入せずにテスト駆動開発ができる。**

## まず考えてみよう 🤔

\`\`\`rust
#[test]
fn test_add() {
    assert_eq!(add(2, 3), 6);
}
\`\`\`

このテストを \`cargo test\` で実行すると、出力はどうなる？
（ヒント: 2 + 3 = 5 であって 6 ではない）

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — 最小のテスト（具体例）

\`\`\`rust
// src/lib.rs
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

// テストモジュール（同じファイル内に書ける）
#[cfg(test)]  // 思考: この属性により、テスト時のみコンパイルされる
mod tests {
    use super::*;  // 思考: 親モジュールの関数をインポート

    #[test]  // 思考: この関数はテストケース
    fn test_add() {
        assert_eq!(add(2, 3), 5);  // 2+3が5であることを確認
    }

    #[test]
    fn test_add_negative() {
        assert_eq!(add(-1, 1), 0);
    }
}
\`\`\`

\`\`\`bash
$ cargo test
running 2 tests
test tests::test_add ... ok
test tests::test_add_negative ... ok

test result: ok. 2 passed; 0 failed
\`\`\`

### パターンを理解する — assertマクロ群（抽象化）

\`\`\`mermaid
flowchart TD
    A["assertマクロ群"] --> B["assert!(condition)\\n条件がtrueか"]
    A --> C["assert_eq!(left, right)\\n2つの値が等しいか"]
    A --> D["assert_ne!(left, right)\\n2つの値が異なるか"]

    B --> B1["失敗時: assertion failed"]
    C --> C1["失敗時: left と right を表示"]
    D --> D1["失敗時: 同じ値だったことを表示"]

    style C fill:#42a5f5,color:#fff
\`\`\`

\`\`\`rust
#[test]
fn test_asserts() {
    // assert!: bool条件
    assert!(1 + 1 == 2);
    assert!(true);

    // assert_eq!: 等値比較（失敗時に両方の値を表示）
    assert_eq!(4, 2 + 2);

    // assert_ne!: 非等値
    assert_ne!(4, 2 + 3);

    // カスタムメッセージ付き
    assert_eq!(4, 2 + 2, "2+2は4のはず！実際は{}", 2 + 2);
}
\`\`\`

### 実践で使う — パニックのテストとテスト構造（再具体化）

\`\`\`rust
pub fn divide(a: f64, b: f64) -> f64 {
    if b == 0.0 {
        panic!("0で割ることはできません");
    }
    a / b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_divide() {
        assert_eq!(divide(10.0, 2.0), 5.0);
    }

    // 思考: should_panic → パニックすることが正しい動作のテスト
    #[test]
    #[should_panic(expected = "0で割る")]
    fn test_divide_by_zero() {
        divide(10.0, 0.0);  // パニックしなかったらテスト失敗
    }

    // 思考: Result を返すテスト → ?演算子が使える
    #[test]
    fn test_with_result() -> Result<(), String> {
        let result = add(2, 3);
        if result == 5 {
            Ok(())
        } else {
            Err(format!("期待値5、実際{result}"))
        }
    }
}
\`\`\`

\`\`\`bash
# 特定のテストだけ実行
cargo test test_add

# テスト名にパターンマッチ
cargo test divide

# 出力を表示（通常はキャプチャされる）
cargo test -- --show-output
\`\`\`

## よくある間違い

### 間違い1: #[cfg(test)]をつけ忘れる

\`\`\`rust
// 悪い: cfg(test)がないとテストコードが本番ビルドに含まれる
mod tests {
    #[test]
    fn test_something() {}
}
\`\`\`

**解決**: \`#[cfg(test)]\` をテストモジュールにつける。本番バイナリが無駄に大きくならない。

### 間違い2: assert_eq!でDebugトレイトがない型を比較

\`\`\`rust
struct Point { x: i32, y: i32 }

#[test]
fn test_point() {
    let p = Point { x: 1, y: 2 };
    assert_eq!(p, Point { x: 1, y: 2 }); // エラー！PartialEqとDebugが必要
}
\`\`\`

**解決**: \`#[derive(Debug, PartialEq)]\` を構造体に追加。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`assert!\` → \`assert_eq!\` | 失敗時に値が表示される | デバッグ情報の充実 |
| \`#[test]\` → \`#[test] #[ignore]\` | デフォルトでスキップ | 遅いテストの管理 |
| 単体テスト → 統合テスト(\`tests/\`) | 外部からの公開APIテスト | テストの粒度 |
| \`#[should_panic]\` → Result返却 | より柔軟なエラー検証 | パニック vs エラーハンドリング |

## 類似概念との比較

| 観点 | Rust (#[test]) | JavaScript (Jest) | Python (pytest) |
|------|---------------|-------------------|----------------|
| セットアップ | 不要（組み込み） | npm install | pip install |
| テスト宣言 | #[test] 属性 | test() / it() | def test_xxx() |
| アサーション | assert_eq! | expect().toBe() | assert |
| 実行 | cargo test | npm test | pytest |
| モック | 外部クレート | 組み込み | 外部ライブラリ |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["Cargo"] --> B["#[test] / assert! ★"]
    B --> C["統合テスト（tests/）"]
    B --> D["ベンチマーク"]
    B --> E["プロパティテスト"]
    A --> F["cargo check"]

    style B fill:#42a5f5,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】#[test], #[cfg(test)], assert_eq! のそれぞれの役割を説明してみよう
2. 【弁別】\`assert!\` と \`assert_eq!\` の違いは？テスト失敗時に何が変わる？
3. 【転移】JavaScriptのJestでは \`expect(add(2,3)).toBe(5)\` と書く。Rustの \`assert_eq!(add(2,3), 5)\` との構造的な違いは？
4. 【生成】文字列を反転する関数とそのテストを3ケース書いてみよう
5. 【穴埋め】「Rustのテストは___属性で宣言し、___コマンドで実行する。テストモジュールには___をつけて本番ビルドから除外する」

## 振り返り

> 💡 **SOLO自己評価**:
> - テストの書き方が言える → L2
> - assert!/assert_eq!/should_panicの使い分けを列挙できる → L3
> - cfg(test)の目的とテスト構造設計の理由を説明できる → **L4（目標）**
> - 他言語のテストフレームワークと構造的に比較できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['テスト', '#[test]', 'assert', 'テスト駆動開発'],
    categoryPath: ['Rust', 'テスト'],
    timestamp: now,
    lastUpdated: now
  },

  // ===== 10. TypeScript 型ガード =====
  {
    id: randomUUID(),
    question: 'TypeScriptの型ガードとは？実行時に型を安全に絞り込む',
    answer: `# TypeScriptの型ガード — 実行時に型を安全に絞り込む

## 前提知識
- TypeScriptのユニオン型（\`string | number\`）を知っていること
- JavaScriptの \`typeof\` 演算子を知っていること
- **アナロジー**: 型ガードは「空港のセキュリティゲート」。パスポート（型チェック）を通過したら、以降は「認証済み旅客」として扱える
  - 共通点: チェックを通過した後、より多くのことが許可される
  - 相違点: 空港では物理的にゲートを通るが、型ガードはコンパイラへのヒントであり実行時の分岐

## なぜこれが重要か

**意外な事実**: TypeScriptの型は**コンパイル時に消える**（型消去）。JavaScriptの実行時にはinterface やtypeの情報は存在しない。では「このオブジェクトはUser型か？」を実行時にどう判断する？ — ここに型ガードの存在意義がある。

\`\`\`typescript
interface Cat { meow(): void; }
interface Dog { bark(): void; }

function handle(animal: Cat | Dog) {
    // animal.meow(); // エラー！Dogかもしれない
    // → どうやって安全に呼び分ける？
}
\`\`\`

> **一文まとめ: 型ガードは実行時の条件チェックを通じてTypeScriptコンパイラにユニオン型の絞り込みを伝え、以降のコードブロックで型安全なアクセスを可能にする仕組み。**

## まず考えてみよう 🤔

\`\`\`typescript
function process(value: string | number) {
    if (typeof value === "string") {
        console.log(value.toUpperCase());
    } else {
        console.log(value.toFixed(2));
    }
}
\`\`\`

このコードの \`if\` ブロック内で \`value.toUpperCase()\` が型エラーにならない理由は？TypeScriptコンパイラは何をしている？

**予測してから続きを読んでください。**

---

## 仕組みを理解する

### 直感をつかむ — 型の絞り込みの流れ（具体例）

\`\`\`mermaid
flowchart TD
    V["value: string | number"]
    V --> CHECK{"typeof value === 'string'?"}
    CHECK -->|true| S["value: string\\n→ .toUpperCase() OK"]
    CHECK -->|false| N["value: number\\n→ .toFixed() OK"]

    style V fill:#f9a825,color:#000
    style S fill:#42a5f5,color:#fff
    style N fill:#66bb6a,color:#fff
\`\`\`

\`\`\`typescript
function describe(value: string | number | boolean) {
    // 思考: typeof で型をチェック → コンパイラが型を絞り込む
    if (typeof value === "string") {
        // ここでは value: string として扱える
        return \`文字列: \${value.toUpperCase()}\`;
    }
    if (typeof value === "number") {
        // ここでは value: number
        return \`数値: \${value.toFixed(2)}\`;
    }
    // ここでは value: boolean（残りの型）
    return \`真偽値: \${value}\`;
}
\`\`\`

### パターンを理解する — 4種類の型ガード（抽象化）

\`\`\`mermaid
flowchart TD
    TG["型ガードの種類"] --> A["typeof\\nプリミティブ型"]
    TG --> B["instanceof\\nクラスインスタンス"]
    TG --> C["in\\nプロパティの存在"]
    TG --> D["ユーザー定義\\nis 述語"]

    A --> A1["typeof x === 'string'"]
    B --> B1["x instanceof Date"]
    C --> C1["'meow' in animal"]
    D --> D1["function isCat(a): a is Cat"]

    style D fill:#42a5f5,color:#fff
\`\`\`

\`\`\`typescript
// 1. typeof ガード（プリミティブ）
function isString(x: unknown): boolean {
    return typeof x === "string";
}

// 2. instanceof ガード（クラス）
function formatDate(value: string | Date) {
    if (value instanceof Date) {
        return value.toISOString(); // value: Date
    }
    return value; // value: string
}

// 3. in ガード（プロパティ存在チェック）
interface Cat { meow(): void; }
interface Dog { bark(): void; }

function speak(animal: Cat | Dog) {
    if ("meow" in animal) {
        animal.meow(); // animal: Cat
    } else {
        animal.bark(); // animal: Dog
    }
}

// 4. ユーザー定義型ガード（最も強力）
function isCat(animal: Cat | Dog): animal is Cat {
    // 思考: 戻り値の型が "animal is Cat" → コンパイラへのヒント
    return "meow" in animal;
}

function handle(animal: Cat | Dog) {
    if (isCat(animal)) {
        animal.meow(); // 型が Cat に絞り込まれる！
    }
}
\`\`\`

### 実践で使う — APIレスポンスの型安全な処理（再具体化）

\`\`\`typescript
// APIレスポンスの型
interface SuccessResponse {
    status: "success";
    data: { id: number; name: string };
}

interface ErrorResponse {
    status: "error";
    message: string;
}

type ApiResponse = SuccessResponse | ErrorResponse;

// 思考: 判別共用体（Discriminated Union）→ 共通フィールドで判別
function isSuccess(res: ApiResponse): res is SuccessResponse {
    return res.status === "success";
}

async function fetchUser() {
    const res: ApiResponse = await callApi();

    if (isSuccess(res)) {
        // res: SuccessResponse → res.data に安全にアクセス
        console.log(res.data.name);
    } else {
        // res: ErrorResponse → res.message に安全にアクセス
        console.error(res.message);
    }
}
\`\`\`

## よくある間違い

### 間違い1: typeof で null を判定しようとする

\`\`\`typescript
function process(value: string | null) {
    if (typeof value === "object") {
        // 注意！nullもtypeof "object"になる！
        // value: string | null のまま（絞り込めていない）
    }
}

// 解決: nullは直接チェック
if (value !== null) {
    value.toUpperCase(); // value: string
}
\`\`\`

### 間違い2: ユーザー定義型ガードで嘘をつく

\`\`\`typescript
// 危険: 常にtrueを返す嘘の型ガード
function isString(x: unknown): x is string {
    return true; // 実行時チェックをしていない！
}

const num = 42;
if (isString(num)) {
    num.toUpperCase(); // コンパイルは通るが実行時エラー！
}
\`\`\`

**教訓**: 型ガードの \`is\` 述語は「コンパイラへの約束」。嘘をつくと型安全性が崩壊する。

## 変化で理解する

| 変更 | 結果 | 本質 |
|------|------|------|
| \`typeof\` → \`instanceof\` | クラス判定に | プリミティブ vs オブジェクト |
| \`typeof\` → ユーザー定義 | 任意のロジックで判定可能 | 柔軟性と責任 |
| \`: boolean\` → \`: x is Type\` | コンパイラが型を絞り込む | 型の絞り込み情報を伝達 |
| \`if (x)\` → \`if (x !== null)\` | nullとundefinedの正確な除外 | truthy vs null check |

## 類似概念との比較

| 観点 | typeof | instanceof | in | ユーザー定義 (is) |
|------|--------|-----------|-----|-----------------|
| 対象 | プリミティブ | クラス | プロパティ | 任意 |
| 安全性 | 高い | 高い | 中（typo注意） | 実装者に依存 |
| 柔軟性 | 低い | 中 | 中 | 高い |
| null判定 | ✗（objectになる） | ✗ | ✗ | ✓ |

## この概念の位置づけ

\`\`\`mermaid
flowchart LR
    A["ユニオン型"] --> B["型ガード ★"]
    B --> C["判別共用体"]
    A --> D["ジェネリクス"]
    B --> E["Exhaustive Check\\n（網羅性チェック）"]

    style B fill:#42a5f5,color:#fff
\`\`\`

> 🔑 **閾概念**: 型ガードを理解すると、TypeScriptの型システムが「コンパイル時の静的な型」と「実行時の動的な値」の**橋渡し**をする仕組みだと見え、ユニオン型と判別共用体を使った安全なコード設計ができるようになります。

## 確認してみよう

1. 【再生】4種類の型ガード（typeof, instanceof, in, ユーザー定義）をそれぞれ説明してみよう
2. 【弁別】\`function isX(v): boolean\` と \`function isX(v): v is X\` の違いは？
3. 【転移】Rustの \`match\` によるenum分岐とTypeScriptの型ガードは構造的にどう似ている？
4. 【生成】Shape型（Circle | Rectangle）の面積を計算する関数を、型ガードを使って書いてみよう
5. 【穴埋め】「ユーザー定義型ガードの戻り値型 \`param is Type\` は___への___であり、trueを返した場合にパラメータの型が___に絞り込まれる」

## 振り返り

> 💡 **SOLO自己評価**:
> - 型ガードの定義が言える → L2
> - 4種類の使い分けを列挙できる → L3
> - なぜ型消去のある言語で型ガードが必要かを説明できる → **L4（目標）**
> - Rustのパターンマッチと構造的に比較できる → **L5（発展）**
>
> 自信がなかった質問はどれ？ → そこが次に深掘りすべきポイント。
> 能動想起メモに書いてみましょう。`,
    tags: ['型ガード', 'type guard', '型の絞り込み', 'is演算子'],
    categoryPath: ['TypeScript', '型システム', '型ガード'],
    timestamp: now,
    lastUpdated: now
  }
];

// Add new entries
data.entries.push(...newEntries);
data.lastUpdated = now;

writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + '\n', 'utf-8');

console.log(`Added ${newEntries.length} entries. Total: ${data.entries.length}`);
console.log('New entry IDs:');
newEntries.forEach((e, i) => {
  console.log(`  ${i + 1}. ${e.id} | ${e.question.slice(0, 50)}`);
});
