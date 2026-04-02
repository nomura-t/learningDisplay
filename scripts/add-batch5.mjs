#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";

const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 1. Rust学習ロードマップ =====
add({ question: "Rust学習ロードマップ：どの順番で学べばいいか", tags: ["学習ロードマップ", "学習順序", "概念マップ"], categoryPath: ["Rust", "ロードマップ"],
answer: `# Rust学習ロードマップ

## なぜロードマップが重要か

Rustは**学習曲線が急**と言われるが、**正しい順番**で学べば壁を越えられる。逆に、順番を間違えると「所有権がわからない→ライフタイムがわからない→全部わからない」の連鎖になる。

> **一文まとめ: Rustは「基本構文→所有権→借用→ライフタイム」の順に壁があり、各壁を越えるたびに見える世界が変わる閾概念の連鎖です。**

## 全体マップ

\`\`\`mermaid
flowchart TD
    subgraph Phase1["Phase 1: 基本構文"]
        A1["変数と型"] --> A2["関数と戻り値"]
        A2 --> A3["構造体とEnum"]
        A3 --> A4["パターンマッチ"]
    end

    subgraph Phase2["Phase 2: 所有権 🔑"]
        B1["スタックとヒープ"] --> B2["スコープ"]
        B2 --> B3["所有権とムーブ"]
        B3 --> B4["参照と借用"]
        B4 --> B5["ライフタイム"]
    end

    subgraph Phase3["Phase 3: 型システム"]
        C1["トレイト"] --> C2["ジェネリクス"]
        C2 --> C3["トレイト境界"]
        C3 --> C4["トレイトオブジェクト"]
    end

    subgraph Phase4["Phase 4: 実践"]
        D1["エラーハンドリング"] --> D2["コレクション"]
        D2 --> D3["イテレータ"]
        D3 --> D4["クロージャ"]
        D4 --> D5["モジュールとCargo"]
    end

    subgraph Phase5["Phase 5: 発展"]
        E1["スマートポインタ"] --> E2["async/await"]
        E2 --> E3["マクロ"]
        E3 --> E4["unsafe"]
    end

    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 --> Phase4
    Phase4 --> Phase5

    style B3 fill:#ef5350,color:#fff
    style B5 fill:#ef5350,color:#fff
    style C1 fill:#ff8a65,color:#000
\`\`\`

## 各フェーズの閾概念

| フェーズ | 閾概念 | 超えると何が変わるか |
|---------|--------|------------------|
| Phase 2 | **所有権** | コンパイルエラーの意味がわかる |
| Phase 2 | **ライフタイム** | 参照のエラーが怖くなくなる |
| Phase 3 | **トレイト** | 「Rustらしい設計」が見えてくる |
| Phase 4 | **イテレータ+クロージャ** | forループを書かなくなる |

## 今どこにいるかの自己診断

| できること | フェーズ |
|-----------|---------|
| Hello Worldが書ける | Phase 1前半 |
| 構造体とEnumを定義できる | Phase 1完了 |
| 所有権のエラーを自分で直せる | **Phase 2完了** |
| トレイトを自作できる | Phase 3完了 |
| Result/?演算子でエラー処理できる | Phase 4完了 |
| Boxやasyncを使いこなせる | Phase 5 |

## 確認してみよう

1. 【再生】Phase 1〜5を順に説明してみよう
2. 【弁別】所有権の前にトレイトを学ぶとなぜ難しくなる？
3. 【転移】自分は今どのフェーズにいる？次に何を学ぶべき？

> 振り返り: このロードマップ自体が学習マップの「位置づけ」です。迷ったら戻ってきてください`
});

// ===== 2. フロントエンド学習ロードマップ =====
add({ question: "フロントエンド学習ロードマップ：JS/TS/Reactの学習順序", tags: ["学習ロードマップ", "フロントエンド", "学習順序"], categoryPath: ["JavaScript", "ロードマップ"],
answer: `# フロントエンド学習ロードマップ

## なぜロードマップが重要か

フロントエンドは技術の選択肢が多すぎて**何から学べばいいかわからない**問題が深刻。

> **一文まとめ: フロントエンドは「HTML/CSS→JavaScript→TypeScript→フレームワーク」の順で、各段階で前の知識が基盤になります。**

## 全体マップ

\`\`\`mermaid
flowchart TD
    subgraph P1["Phase 1: Web基礎"]
        A1["HTML"] --> A2["CSS"]
        A2 --> A3["JavaScript基礎"]
    end

    subgraph P2["Phase 2: JS深掘り 🔑"]
        B1["this/スコープ/クロージャ"] --> B2["非同期処理\\nPromise/async-await"]
        B2 --> B3["イベントループ"]
        B3 --> B4["ES6+構文\\nデストラクチャリング等"]
    end

    subgraph P3["Phase 3: TypeScript"]
        C1["型注釈と型推論"] --> C2["ジェネリクス"]
        C2 --> C3["Utility Types"]
        C3 --> C4["型ガード/Discriminated Union"]
    end

    subgraph P4["Phase 4: フレームワーク"]
        D1["React/Vue/Svelte"] --> D2["状態管理"]
        D2 --> D3["ルーティング"]
        D3 --> D4["API連携"]
    end

    subgraph P5["Phase 5: 実践"]
        E1["テスト"] --> E2["パフォーマンス"]
        E2 --> E3["アクセシビリティ"]
        E3 --> E4["デプロイ"]
    end

    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5

    style B1 fill:#ff8a65,color:#000
    style C2 fill:#ff8a65,color:#000
\`\`\`

## このアプリにあるコンテンツの対応

| フェーズ | 対応するエントリ |
|---------|---------------|
| Phase 2 | this, イベントループ, Promise/async-await, デストラクチャリング |
| Phase 3 | 型定義, ジェネリクス, Utility Types, 型ガード, Discriminated Union |
| 横断 | HTTP/REST/JSON, 不変性, 関数合成 |

## 確認してみよう

1. 自分は今どのフェーズにいる？
2. 次に学ぶべきエントリはどれ？

> 振り返り: 全部を一度に学ぼうとしないこと。1フェーズずつ確実に`
});

// ===== 3. Rust所有権の全体像 =====
add({ question: "Rust所有権システムの全体像：所有権・借用・ライフタイムの統合理解", tags: ["所有権全体像", "統合理解", "メンタルモデル"], categoryPath: ["Rust", "メモリ管理", "所有権全体像"],
answer: `# Rust所有権システムの全体像

## なぜ統合理解が重要か

所有権、借用、ライフタイムは**別々に理解しても使いこなせない**。3つが協調して動く全体像を掴むと、コンパイラのエラーが「ヒント」に変わる。

> **一文まとめ: 所有権（誰が解放する？）+ 借用（解放せずにアクセスするには？）+ ライフタイム（いつまで有効？）の3つが連携して、GCなしのメモリ安全を実現します。**

## 全体像

\`\`\`mermaid
flowchart TD
    Q["データを使いたい"] --> Q1{所有権を渡していい？}
    Q1 -->|Yes| A["ムーブ\\nfn take(s: String)"]
    Q1 -->|No| Q2{変更する？}
    Q2 -->|No| B["不変借用\\nfn read(s: &String)"]
    Q2 -->|Yes| C["可変借用\\nfn modify(s: &mut String)"]

    B --> L["ライフタイム\\n参照が有効な期間"]
    C --> L

    A --> D["所有者がスコープを抜ける → 自動解放"]
    L --> E["借用チェッカーが\\nコンパイル時に検証"]

    style A fill:#ef5350,color:#fff
    style B fill:#42a5f5,color:#fff
    style C fill:#ff8a65,color:#000
    style E fill:#66bb6a,color:#fff
\`\`\`

## 3つのルールの関係

| 概念 | 問い | ルール |
|------|------|--------|
| **所有権** | 誰が解放する？ | 所有者は1人。スコープ終了で解放 |
| **借用** | 解放せずにどうアクセス？ | 不変参照は複数OK。可変参照は1つだけ |
| **ライフタイム** | いつまで有効？ | 参照は参照先より長く生きてはいけない |

### 借用のルール（データ競合の防止）

\`\`\`mermaid
flowchart LR
    subgraph OK["許可される"]
        A1["&T + &T + &T\\n不変参照は何個でもOK"]
        A2["&mut T（1つだけ）\\n可変参照は排他的"]
    end

    subgraph NG["禁止される"]
        B1["&T + &mut T\\n不変と可変は共存不可"]
        B2["&mut T + &mut T\\n可変が2つも不可"]
    end

    style A1 fill:#66bb6a,color:#fff
    style A2 fill:#66bb6a,color:#fff
    style B1 fill:#ef5350,color:#fff
    style B2 fill:#ef5350,color:#fff
\`\`\`

\`\`\`rust
let mut s = String::from("hello");

// OK: 不変参照は複数
let r1 = &s;
let r2 = &s;
println!("{r1} {r2}");

// OK: 不変参照が終わった後に可変参照
let r3 = &mut s;
r3.push_str(" world");

// NG: 不変参照と可変参照の共存
// let r4 = &s;
// let r5 = &mut s; // エラー！r4がまだ使われている
\`\`\`

## よくあるパターンと解決策

| 状況 | エラー | 解決策 |
|------|--------|--------|
| 関数に渡した後も使いたい | "value moved" | \`&T\`で借用 or \`.clone()\` |
| ループ中に変更したい | "cannot borrow as mutable" | インデックスで操作 or \`iter_mut()\` |
| 構造体から参照を返したい | "lifetime may not live long enough" | ライフタイム注釈を追加 |
| 2つの可変参照が欲しい | "cannot borrow twice" | スコープを分ける or \`RefCell\` |

## 確認してみよう

1. 【再生】所有権・借用・ライフタイムの関係を1つの文で説明してみよう
2. 【弁別】\`&T\`と\`&mut T\`が共存できない理由は？
3. 【転移】「2つの可変参照が欲しい」場合の解決策を3つ挙げてみよう
4. 【穴埋め】「___参照は複数OK、___参照は___的（1つだけ）」

> 🔑 閾概念: この全体像が掴めると、Rustのコンパイルエラーが「敵」ではなく「ガイド」に変わります`
});

// ===== 4. エラーメッセージの読み方 =====
add({ question: "Rustコンパイルエラーの読み方：エラーメッセージは最高の教師", tags: ["エラーメッセージ", "コンパイルエラー", "借用チェッカー", "デバッグ"], categoryPath: ["Rust", "実践スキル", "エラーの読み方"],
answer: `# Rustコンパイルエラーの読み方

## なぜこれが重要か

**意外な事実**: Rustのコンパイラエラーは**世界で最も親切なエラーメッセージ**と評価されている。エラーの原因だけでなく、**修正方法まで提案**してくれる。

> **一文まとめ: Rustのエラーメッセージは「何が問題か」「どこで起きたか」「どう直すか」の3つを含んでおり、読み方を知ると最高の学習ツールになります。**

## エラーメッセージの構造

\`\`\`
error[E0382]: borrow of moved value: \`s1\`   ← ❶ エラーコード + 説明
 --> src/main.rs:4:20                         ← ❷ ファイル名:行:列
  |
3 |     let s2 = s1;                          ← ❸ 原因の行
  |              -- value moved here          ← ❹ 何が起きたか
4 |     println!("{}", s1);                    ← ❸ エラーの行
  |                    ^^ value borrowed here  ← ❹ 問題の箇所
  |                       after move
  |
  = help: consider cloning the value          ← ❺ 修正の提案
\`\`\`

### 読む順序

\`\`\`mermaid
flowchart TD
    A["❶ エラーコード\\nE0382 = ムーブ後の使用"] --> B["❷ 場所\\nどのファイルの何行目？"]
    B --> C["❸ コードの該当行\\n何を書いた？"]
    C --> D["❹ 説明\\nvalue moved here → ここで移動した"]
    D --> E["❺ help/hint\\n修正方法の提案"]

    style E fill:#66bb6a,color:#fff
\`\`\`

## よくあるエラーTOP 5

| エラーコード | 意味 | 典型的な修正 |
|------------|------|------------|
| **E0382** | ムーブ後の使用 | \`.clone()\` or 借用\`&\` |
| **E0502** | 不変借用と可変借用の共存 | スコープを分ける |
| **E0499** | 可変借用が2つ | スコープを分ける |
| **E0106** | ライフタイム注釈が必要 | \`'a\`を追加 |
| **E0308** | 型の不一致 | 型を変換 |

### 実例: E0502の解決

\`\`\`rust
let mut v = vec![1, 2, 3];
let first = &v[0];     // 不変借用
v.push(4);              // エラー！可変借用しようとしている
println!("{first}");    // firstがまだ使われている

// 解決: firstの使用を先に終わらせる
let mut v = vec![1, 2, 3];
let first = v[0];       // コピー（借用ではない）
v.push(4);              // OK!
println!("{first}");
\`\`\`

## 確認してみよう

1. 【再生】エラーメッセージの5つの要素を順に説明してみよう
2. 【弁別】E0382とE0502の違いは？
3. 【転移】次にコンパイルエラーが出たら、helpの提案をまず読んでみよう

> 振り返り: 「エラーを恐れる」から「エラーから学ぶ」に変わると、Rustの学習速度が劇的に上がります`
});

// ===== 5. Webアプリの全体像 =====
add({ question: "Webアプリの全体像：フロントエンド・バックエンド・DBの関係", tags: ["Webアプリ全体像", "フロントエンド", "バックエンド", "アーキテクチャ"], categoryPath: ["プログラミング", "Web基礎", "Webアプリ全体像"],
answer: `# Webアプリの全体像

## なぜ全体像が重要か

**意外な事実**: 多くの初学者が「フロントエンドだけ」「バックエンドだけ」学んで、**全体がどう繋がるかわからない**まま実務に入る。

> **一文まとめ: Webアプリは「ブラウザ（フロントエンド）がHTTPでサーバー（バックエンド）に問い合わせ、サーバーがDB/APIからデータを取得して返す」3層構造です。**

## 全体像

\`\`\`mermaid
flowchart LR
    subgraph Browser["ブラウザ（フロントエンド）"]
        U["ユーザー"] --> R["React/Vue\\nUI描画"]
        R --> F["fetch/axios\\nHTTPリクエスト"]
    end

    subgraph Server["サーバー（バックエンド）"]
        API["REST API\\nルーティング"] --> BL["ビジネスロジック"]
        BL --> DB["データベース\\nPostgreSQL等"]
    end

    F -->|"HTTP\\nJSON"| API
    API -->|"JSON\\nレスポンス"| F

    style U fill:#42a5f5,color:#fff
    style DB fill:#66bb6a,color:#fff
\`\`\`

## 各層の役割

| 層 | 技術例 | 責任 |
|-----|-------|------|
| **フロントエンド** | React, Vue, TypeScript | UI描画、ユーザー入力、APIリクエスト |
| **バックエンド** | Rust(Axum), Node.js, Python | ビジネスロジック、認証、データ加工 |
| **データベース** | PostgreSQL, MySQL, MongoDB | データの永続化、検索 |
| **インフラ** | AWS, Docker, Nginx | サーバー運用、デプロイ |

### データの流れ（ログイン例）

\`\`\`mermaid
sequenceDiagram
    participant U as ユーザー
    participant FE as フロントエンド
    participant BE as バックエンド
    participant DB as データベース

    U->>FE: メール/パスワード入力
    FE->>BE: POST /api/login (JSON)
    BE->>DB: SELECT * FROM users WHERE email=?
    DB->>BE: ユーザーデータ
    BE->>BE: パスワード検証
    BE->>FE: { token: "jwt..." } or { error: "..." }
    FE->>U: ダッシュボードへ移動 or エラー表示
\`\`\`

## ts-rsとの関連

\`\`\`mermaid
flowchart TD
    RS["Rust バックエンド\\nstruct User"] -->|ts-rs| TS["TypeScript型定義\\ntype User"]
    TS --> FE["フロントエンド\\nfetch で User 型を使う"]

    style RS fill:#deb887,color:#000
    style TS fill:#3178c6,color:#fff
\`\`\`

**このアプリで学んでいるts-rsは、まさにこの「バックエンドとフロントエンドの型の橋渡し」。**

## 確認してみよう

1. 【再生】Webアプリの3層を「レストラン」のアナロジーで説明してみよう（客→ウェイター→キッチン）
2. 【弁別】フロントエンドとバックエンドの責任の境界はどこ？
3. 【転移】このLearning Displayアプリの構造を3層で説明してみよう

> 振り返り: 全体像を掴むと「今自分がどの層を学んでいるか」が明確になります`
});

// ===== 6. リファクタリング =====
add({ question: "リファクタリングとは？動作を変えずにコードを改善する技術", tags: ["リファクタリング", "コード改善", "技術的負債", "可読性"], categoryPath: ["プログラミング", "実践スキル", "リファクタリング"],
answer: `# リファクタリング

## 前提知識
- 何かしらのプログラミング経験
- **アナロジー**: リファクタリングは「部屋の模様替え」。家具（機能）は同じだが、配置（コードの構造）を変えて使いやすくする

## なぜこれが重要か

**意外な事実**: Martin Fowler（リファクタリングの提唱者）いわく「まず動くコードを書き、それからきれいにする」。**最初から完璧なコードを書こうとするのは間違い。**

> **一文まとめ: リファクタリングとは「外から見た動作を変えずに内部構造を改善する」技術であり、コードの保守性・可読性を向上させます。**

## まず考えてみよう 🤔

同じ処理が3箇所にコピペされている。「動いているから触らない」が正解？

---

## 仕組みを理解する

### リファクタリングのサイクル

\`\`\`mermaid
flowchart TD
    A["1. テストがあることを確認"] --> B["2. 小さな変更を行う"]
    B --> C["3. テストを実行"]
    C --> D{通った？}
    D -->|Yes| E["4. コミット"]
    D -->|No| F["変更を取り消す"]
    F --> B
    E --> G["次の改善へ"]

    style A fill:#42a5f5,color:#fff
    style D fill:#66bb6a,color:#fff
\`\`\`

### よく使うリファクタリング手法

| 手法 | Before | After | いつ使う |
|------|--------|-------|---------|
| **関数の抽出** | 20行の処理 | 5行×4関数 | 処理が長い |
| **変数名の改善** | \`x\`, \`tmp\` | \`userAge\`, \`filteredItems\` | 意図が不明 |
| **早期リターン** | ネストしたif | ガード節+フラット | ネストが深い |
| **マジックナンバー排除** | \`if (status === 3)\` | \`if (status === Status.ACTIVE)\` | 数値の意味が不明 |

### 実例: 早期リターン

\`\`\`typescript
// Before: ネストが深い
function processUser(user: User | null) {
  if (user !== null) {
    if (user.isActive) {
      if (user.age >= 18) {
        // 実際の処理...
      }
    }
  }
}

// After: ガード節で早期リターン
function processUser(user: User | null) {
  if (!user) return;
  if (!user.isActive) return;
  if (user.age < 18) return;
  // 実際の処理...（ネストなし！）
}
\`\`\`

## よくある間違い

### 間違い1: テストなしでリファクタリング
動作が変わっていないことを**テストで証明**できなければ、リファクタリングではなく**リスク**。

### 間違い2: 大規模に一気に変える
小さな変更を積み重ねる。1回の変更でテストが通ることを確認しながら進める。

## 変化で理解する

| 変更 | 効果 |
|------|------|
| 変数名だけ改善 | 可読性↑、バグリスク変わらず |
| 関数を分割 | テスタビリティ↑、再利用性↑ |
| 共通処理を抽出 | DRY↑、ただし過剰注意 |

## 確認してみよう

1. 【再生】リファクタリングを「部屋の模様替え」で説明してみよう
2. 【弁別】リファクタリングとバグ修正の違いは？
3. 【転移】今書いているコードで「関数の抽出」が適用できる箇所は？

> 振り返り: リファクタリングは「後からやること」ではなく「常にやること」。書く→テスト→きれいにする→コミットのサイクルを回し続ける`
});

// ===== 7. テスト戦略 =====
add({ question: "テスト戦略：単体テスト・結合テスト・E2Eテストの使い分け", tags: ["テスト戦略", "単体テスト", "結合テスト", "テストピラミッド"], categoryPath: ["プログラミング", "実践スキル", "テスト戦略"],
answer: `# テスト戦略

## 前提知識
- テストの基本（#[test]やassert!を書いた経験）
- **アナロジー**: テストは「健康診断」
  - 単体テスト = 血圧測定（個別の数値チェック）
  - 結合テスト = 心電図（複数の組み合わせチェック）
  - E2Eテスト = 人間ドック（全体の動作確認）

## なぜこれが重要か

**意外な事実**: テストピラミッドの提唱者 Mike Cohnによると、**E2Eテストだけに頼るプロジェクトは遅くて壊れやすい**。最適な比率がある。

> **一文まとめ: テスト戦略とは「単体テスト（多い・速い）→ 結合テスト（中間）→ E2Eテスト（少ない・遅い）」のピラミッド構造で品質を効率的に保証する設計です。**

## テストピラミッド

\`\`\`mermaid
flowchart TD
    E["E2Eテスト\\n少ない・遅い・高コスト"]
    I["結合テスト\\n中間"]
    U["単体テスト\\n多い・速い・低コスト"]

    style E fill:#ef5350,color:#fff
    style I fill:#ff8a65,color:#000
    style U fill:#66bb6a,color:#fff
\`\`\`

| 種類 | テスト対象 | 速度 | 信頼性 | 例 |
|------|----------|------|--------|-----|
| **単体テスト** | 関数1つ | ◎ 秒 | 高い | \`add(2,3) == 5\` |
| **結合テスト** | モジュール間 | ○ 秒〜分 | 中間 | API→DB→レスポンス |
| **E2Eテスト** | システム全体 | △ 分〜 | 壊れやすい | ブラウザでログイン |

### 書くべき比率

\`\`\`
E2E:    10%  — 最も重要なユーザーフローのみ
結合:    20%  — API/DB連携の主要パス
単体:    70%  — ビジネスロジックの全パターン
\`\`\`

## よくある間違い

### 間違い1: E2Eテストだけ書く
遅い、壊れやすい、原因特定が困難。バグの場所がわからない。

### 間違い2: 実装の詳細をテストする
\`\`\`typescript
// ❌ 実装の詳細（内部状態をテスト）
expect(component.state.count).toBe(1);

// ✅ 振る舞い（ユーザーが見る結果をテスト）
expect(screen.getByText("Count: 1")).toBeInTheDocument();
\`\`\`

## 確認してみよう

1. 【再生】テストピラミッドを「健康診断」で説明してみよう
2. 【弁別】単体テストと結合テストの境界はどこ？
3. 【転移】このLearning Displayアプリのテストを書くなら、どの層を優先する？

> 振り返り: 「テストを書く時間がない」のではなく「テストを書かないからバグ修正に時間が取られる」`
});

// ===== 8. 設計パターン3選 =====
add({ question: "実用的な設計パターン3選：Strategy, Observer, Factory", tags: ["設計パターン", "Strategy", "Observer", "Factory"], categoryPath: ["プログラミング", "原則", "設計パターン"],
answer: `# 実用的な設計パターン3選

## 前提知識
- クラス/構造体、トレイト/インターフェースの基本
- **アナロジー**: 設計パターンは「建築の定石」。柱の配置パターン（構造）のように、ソフトウェアにもよく出る問題の定石がある

## なぜこれが重要か

GoFの23パターン全部を覚える必要はない。**実務で頻出する3つ**を押さえれば十分。

> **一文まとめ: 設計パターンとは「よくある設計問題に対する再利用可能な解決策」であり、Strategy（振る舞いの差し替え）、Observer（通知）、Factory（生成の隠蔽）が最も実用的です。**

## 3つのパターン

### 1. Strategy — 振る舞いを差し替える

\`\`\`mermaid
flowchart LR
    C["Context"] --> S{Strategy}
    S --> A["SortByName"]
    S --> B["SortByAge"]
    S --> D["SortByDate"]

    style S fill:#42a5f5,color:#fff
\`\`\`

\`\`\`typescript
// 思考: 「ソート方法を後から差し替えたい → 関数として渡す」
type SortStrategy<T> = (a: T, b: T) => number;

function sortUsers(users: User[], strategy: SortStrategy<User>) {
  return [...users].sort(strategy);
}

sortUsers(users, (a, b) => a.name.localeCompare(b.name)); // 名前順
sortUsers(users, (a, b) => a.age - b.age);                 // 年齢順
\`\`\`

**Rustのトレイト境界やクロージャは、まさにStrategyパターン。**

### 2. Observer — 変化を通知する

\`\`\`typescript
// 思考: 「データが変わったら、関心のある全員に通知したい」
class EventEmitter<T> {
  private listeners: ((data: T) => void)[] = [];
  on(fn: (data: T) => void) { this.listeners.push(fn); }
  emit(data: T) { this.listeners.forEach(fn => fn(data)); }
}

const bus = new EventEmitter<string>();
bus.on(msg => console.log("Logger:", msg));
bus.on(msg => sendEmail(msg));
bus.emit("ユーザー登録完了"); // 両方に通知される
\`\`\`

**ReactのuseState、イベントリスナー、Pub/Subは全てObserverパターン。**

### 3. Factory — 生成を隠蔽する

\`\`\`typescript
// 思考: 「どの型を作るかの判断を1箇所にまとめたい」
function createNotification(type: "email" | "sms" | "push") {
  switch (type) {
    case "email": return new EmailNotification();
    case "sms": return new SMSNotification();
    case "push": return new PushNotification();
  }
}
\`\`\`

## よくある間違い

### 間違い1: パターンのためにパターンを使う
10行のコードに設計パターンを適用 → 50行の抽象化地獄。**YAGNI原則とバランスを取る。**

### 間違い2: 全てのパターンを覚えようとする
23パターン中、実務で使うのは5-6個。残りは**必要になった時に学ぶ**。

## 確認してみよう

1. 【再生】3つのパターンをそれぞれ一文で説明してみよう
2. 【弁別】Strategyパターンとif文の分岐の違いは？
3. 【転移】Rustのトレイトはどのパターンに対応する？

> 振り返り: パターンは「名前を知っている」だけで、チームのコミュニケーション効率が上がります`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 5: Added 8 entries. Total:", data.entries.length);
