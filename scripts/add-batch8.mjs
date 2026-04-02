#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";
const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 1. Rust moveクロージャとFnトレイト =====
add({ question: "Rustのmoveクロージャ：所有権とクロージャの交差点", tags: ["moveクロージャ", "Fn", "FnMut", "FnOnce"], categoryPath: ["Rust", "型システム", "moveクロージャ"],
answer: `# moveクロージャとFnトレイト

## 前提知識
- クロージャの基本、所有権と借用
- **アナロジー**: クロージャの環境キャプチャは「写真撮影」。通常は景色を見る（借用）だけ。moveは景色ごと持ち帰る（所有権を奪う）

## なぜこれが重要か

**意外な事実**: \`thread::spawn\`に渡すクロージャは**必ずmove**が必要。スレッドが元のスコープより長く生きる可能性があるため、借用では安全を保証できない。

> **一文まとめ: moveクロージャとは「外部変数の所有権をクロージャ内に移動させる」仕組みであり、スレッドや非同期処理で「データの寿命を保証する」ために必要です。**

## まず考えてみよう 🤔

\`\`\`rust
let name = String::from("Alice");
let greet = || println!("Hello, {name}"); // ①
let greet = move || println!("Hello, {name}"); // ②
// ①と②の後、nameはまだ使える？
\`\`\`

---

## 仕組みを理解する

### 3つのFnトレイト

\`\`\`mermaid
flowchart TD
    A["クロージャが環境をどう使う？"] --> B{読むだけ？}
    B -->|Yes| C["Fn\\n&selfで呼べる\\n何度でも呼べる"]
    B -->|No| D{変更する？}
    D -->|Yes| E["FnMut\\n&mut selfで呼べる\\n何度でも呼べる"]
    D -->|No: 消費する| F["FnOnce\\nselfで呼べる\\n1回だけ"]

    style C fill:#66bb6a,color:#fff
    style E fill:#ff8a65,color:#000
    style F fill:#ef5350,color:#fff
\`\`\`

\`\`\`rust
// Fn: 環境を不変借用（何度でも呼べる）
let name = String::from("Alice");
let greet = || println!("{name}"); // nameを&で借用
greet(); greet(); // OK

// FnMut: 環境を可変借用
let mut count = 0;
let mut inc = || { count += 1; }; // countを&mutで借用
inc(); inc();

// FnOnce: 環境を消費（1回だけ）
let name = String::from("Alice");
let consume = move || { drop(name); }; // nameの所有権を奪う
consume(); // OK
// consume(); // エラー！nameは既にdropされた
\`\`\`

### moveが必要な場面

\`\`\`rust
use std::thread;

let name = String::from("Alice");
// moveなしだとエラー: nameの借用がスレッドの寿命を超える可能性
let handle = thread::spawn(move || {
    println!("Hello from thread, {name}");
});
// println!("{name}"); // エラー！nameはスレッドに移動済み
handle.join().unwrap();
\`\`\`

## よくある間違い

### 間違い1: moveなしでthread::spawnに渡す
\`\`\`rust
let data = vec![1, 2, 3];
thread::spawn(|| println!("{:?}", data)); // エラー！
thread::spawn(move || println!("{:?}", data)); // OK
\`\`\`

### 間違い2: moveしたらFnOnceだと思う
moveは所有権の**移動方法**。Fnトレイトの種類はクロージャ内での**使い方**で決まる。moveしても読むだけならFn。

## 変化で理解する

| クロージャの使い方 | Fnトレイト | 呼べる回数 |
|-----------------|----------|----------|
| 環境を読むだけ | Fn | 何度でも |
| 環境を変更する | FnMut | 何度でも |
| 環境を消費する | FnOnce | 1回だけ |

## 確認してみよう

1. 【再生】Fn, FnMut, FnOnceの違いを説明してみよう
2. 【弁別】moveとFnOnceの違いは？
3. 【転移】async関数内のクロージャでmoveが必要になる場面は？
4. 【穴埋め】「thread::spawnにはmoveが必要。理由は___が___より長く生きる可能性があるから」

> 🔑 閾概念: moveクロージャを理解すると、スレッドと非同期の所有権問題が自然に解ける`
});

// ===== 2. JS エラーハンドリング =====
add({ question: "JavaScriptのエラーハンドリング：try/catch/finallyと設計パターン", tags: ["try/catch", "Error", "エラー設計", "カスタムエラー"], categoryPath: ["JavaScript", "コア概念", "エラーハンドリング"],
answer: `# JavaScriptのエラーハンドリング

## 前提知識
- 関数とasync/awaitの基本
- **アナロジー**: エラーハンドリングは「安全ネット」。サーカスの空中ブランコ（コード実行）で落ちた時、ネット（catch）が受け止める

## なぜこれが重要か

**意外な事実**: 未処理のPromise rejectionはNode.js v15以降で**プロセスをクラッシュ**させる。「catchしなくても動く」時代は終わった。

> **一文まとめ: try/catch/finallyは「エラーが起きうるコードを囲んで安全に処理する」仕組みであり、async/awaitと組み合わせて非同期エラーも統一的に扱えます。**

## まず考えてみよう 🤔

\`\`\`javascript
try {
  throw new Error("oops");
} catch (e) {
  console.log("caught");
  throw e; // 再スロー
} finally {
  console.log("finally");
}
\`\`\`
出力順序は？finallyは実行される？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["try ブロック実行"] --> B{エラー発生？}
    B -->|Yes| C["catch でエラー処理"]
    B -->|No| D["正常完了"]
    C --> E["finally（必ず実行）"]
    D --> E

    style C fill:#ef5350,color:#fff
    style E fill:#42a5f5,color:#fff
\`\`\`

**答え**: "caught" → "finally" → 未処理エラー。**finallyは常に実行される**（catchで再スローしても）。

### 同期 vs 非同期のエラー

\`\`\`javascript
// 同期エラー
try {
  JSON.parse("invalid json");
} catch (e) {
  console.error("Parse error:", e.message);
}

// 非同期エラー（async/awaitなら同じ書き方でOK）
async function fetchUser() {
  try {
    const res = await fetch("/api/user");
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return await res.json();
  } catch (e) {
    console.error("Fetch failed:", e.message);
    return null; // フォールバック値
  }
}
\`\`\`

### カスタムエラー

\`\`\`typescript
// 思考: 「エラーの種類を型で区別したい」
class NotFoundError extends Error {
  constructor(resource: string) {
    super(\`\${resource} not found\`);
    this.name = "NotFoundError";
  }
}

class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

// 使い分け
try { /* ... */ }
catch (e) {
  if (e instanceof NotFoundError) { /* 404処理 */ }
  else if (e instanceof ValidationError) { /* バリデーション処理 */ }
  else throw e; // 未知のエラーは再スロー
}
\`\`\`

## よくある間違い

### 間違い1: catchで全部握りつぶす
\`\`\`javascript
try { /* ... */ }
catch (e) { } // ❌ エラーを無視 → バグが隠れる
\`\`\`

### 間違い2: Promiseのcatch忘れ
\`\`\`javascript
fetch("/api").then(r => r.json()); // ❌ catchがない
fetch("/api").then(r => r.json()).catch(e => console.error(e)); // ✅
\`\`\`

## RustのResult型との比較

| 特徴 | JS try/catch | Rust Result |
|------|-------------|-------------|
| エラーの型 | any（型安全でない） | \`E\`（型安全） |
| 強制力 | catchしなくてもコンパイル通る | Resultを処理しないと警告 |
| 伝播 | throwで自動伝播 | \`?\`演算子で明示的伝播 |

## 確認してみよう

1. 【再生】try/catch/finallyの実行順序を説明してみよう
2. 【弁別】catchで握りつぶすのと再スローの違いは？
3. 【生成】カスタムエラークラスを1つ作ってみよう

> 振り返り: エラーハンドリングは「正常系と同じくらい重要」。むしろエラー処理の品質がアプリの信頼性を決める`
});

// ===== 3. GraphQL =====
add({ question: "GraphQLとは？RESTの課題を解決するAPIクエリ言語", tags: ["GraphQL", "クエリ言語", "API設計", "オーバーフェッチ"], categoryPath: ["プログラミング", "Web基礎", "GraphQL"],
answer: `# GraphQL

## 前提知識
- REST APIの基本（HTTP, JSON）
- **アナロジー**: RESTは「定食メニュー」（決まったセットが出る）、GraphQLは「バイキング」（欲しいものだけ取る）

## なぜこれが重要か

**意外な事実**: Facebookが2012年にモバイルアプリのパフォーマンス問題を解決するために開発。REST APIでは**不要なデータまで取得する（オーバーフェッチ）**問題が深刻だった。

> **一文まとめ: GraphQLとは「クライアントが必要なデータの形を指定して取得する」APIクエリ言語であり、オーバーフェッチ・アンダーフェッチを解消します。**

## まず考えてみよう 🤔

ユーザーの名前とメールだけ欲しいのに、REST APIは住所、電話番号、注文履歴まで返してくる。この無駄をどう解決する？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    subgraph REST
        R1["GET /api/users/1\\n→全フィールド返却"]
        R2["GET /api/users/1/posts\\n→2回目のリクエスト"]
    end

    subgraph GraphQL
        G1["POST /graphql\\nquery { user(id:1) {\\n  name\\n  email\\n  posts { title }\\n} }"]
        G2["→ 必要なデータだけ\\n1回で取得"]
    end

    style R1 fill:#ff8a65,color:#000
    style G2 fill:#66bb6a,color:#fff
\`\`\`

### REST vs GraphQL

\`\`\`javascript
// REST: 2回リクエスト + 不要なデータ
const user = await fetch("/api/users/1").then(r => r.json());
// → { name, email, address, phone, ... } 全部来る
const posts = await fetch("/api/users/1/posts").then(r => r.json());

// GraphQL: 1回で必要なものだけ
const { data } = await fetch("/graphql", {
  method: "POST",
  body: JSON.stringify({
    query: \`{
      user(id: 1) {
        name
        email
        posts { title createdAt }
      }
    }\`
  })
}).then(r => r.json());
\`\`\`

| 特徴 | REST | GraphQL |
|------|------|---------|
| エンドポイント | リソースごとに複数 | **1つだけ** |
| データ量 | サーバーが決定 | **クライアントが決定** |
| 型安全性 | OpenAPI/Swaggerが必要 | **スキーマが組み込み** |
| キャッシュ | HTTPキャッシュが使える | 工夫が必要 |
| 学習コスト | 低い | やや高い |

## よくある間違い

### 間違い1: 常にGraphQLが優れていると思う
シンプルなCRUD APIにはRESTで十分。GraphQLは**関係が複雑なデータ**で真価を発揮する。

### 間違い2: N+1問題を見逃す
\`\`\`graphql
{ users { posts { comments } } }
\`\`\`
ユーザー100人 × 投稿 × コメントで**何千回もDBクエリ**が走る。DataLoaderで解決。

## 確認してみよう

1. 【再生】GraphQLを「バイキング」、RESTを「定食」で説明してみよう
2. 【弁別】RESTとGraphQL、どちらが適切な場面をそれぞれ挙げてみよう
3. 【穴埋め】「GraphQLでは___が必要なデータの___を指定して取得する」

> 振り返り: RESTとGraphQLは対立ではなく、問題に応じた選択肢`
});

// ===== 4. WebSocket =====
add({ question: "WebSocketとは？リアルタイム双方向通信の仕組み", tags: ["WebSocket", "リアルタイム通信", "双方向通信", "ws://"], categoryPath: ["プログラミング", "Web基礎", "WebSocket"],
answer: `# WebSocket

## 前提知識
- HTTPの基本（リクエスト→レスポンスの一方向通信）
- **アナロジー**: HTTPは「手紙」（送って返事を待つ）、WebSocketは「電話」（繋がったら双方向でいつでも話せる）

## なぜこれが重要か

**意外な事実**: チャットアプリ、株価チャート、マルチプレイヤーゲーム — リアルタイムアプリのほぼ全てがWebSocketを使っている。HTTPのポーリングでは遅延とサーバー負荷が問題。

> **一文まとめ: WebSocketとは「HTTPでハンドシェイクした後、持続的な双方向通信チャネルを維持する」プロトコルであり、サーバーからクライアントにプッシュ通知できます。**

## まず考えてみよう 🤔

チャットアプリで新しいメッセージをリアルタイムに表示したい。HTTP APIでは？
- A: 1秒ごとにGET /messagesをポーリング
- B: WebSocketで常時接続
どちらが効率的？

---

## 仕組みを理解する

\`\`\`mermaid
sequenceDiagram
    participant C as クライアント
    participant S as サーバー

    Note over C,S: HTTPポーリング（非効率）
    loop 毎秒
        C->>S: GET /messages
        S->>C: 新着なし（無駄）
    end

    Note over C,S: WebSocket（効率的）
    C->>S: HTTP Upgrade（ハンドシェイク）
    S->>C: 101 Switching Protocols
    Note over C,S: 双方向チャネル確立
    C->>S: メッセージ送信
    S->>C: メッセージ受信（サーバーから即座にプッシュ）
    S->>C: 別のユーザーのメッセージも即座に
\`\`\`

\`\`\`javascript
// クライアント側
const ws = new WebSocket("ws://localhost:8080");

ws.onopen = () => {
  ws.send(JSON.stringify({ type: "chat", text: "Hello!" }));
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  console.log("Received:", msg); // サーバーからのプッシュ
};

ws.onclose = () => console.log("Disconnected");
\`\`\`

### HTTPとの比較

| 特徴 | HTTP | WebSocket |
|------|------|-----------|
| 通信方向 | クライアント→サーバー | **双方向** |
| 接続 | リクエストごとに接続/切断 | **持続的** |
| サーバーからプッシュ | 不可（ポーリング必要） | **可能** |
| オーバーヘッド | ヘッダーが毎回（数百バイト） | **数バイト** |
| 用途 | CRUD API | リアルタイム通信 |

## よくある間違い

### 間違い1: 全てをWebSocketにする
CRUD操作にWebSocketは不要。REST APIの方がキャッシュ・ステータスコード等が使えて適切。

### 間違い2: 再接続を考慮しない
ネットワーク断で切れる。自動再接続ロジックが必須。

## 確認してみよう

1. 【再生】WebSocketを「電話」、HTTPを「手紙」で説明してみよう
2. 【弁別】ポーリングとWebSocketのサーバー負荷の違いは？
3. 【転移】このLearning Displayアプリのファイル監視をWebSocketに置き換えるとどうなる？

> 振り返り: リアルタイム性が必要かどうかでHTTPとWebSocketを使い分ける`
});

// ===== 5. Pythonコンテキストマネージャ =====
add({ question: "Pythonのwith文とコンテキストマネージャ：リソースを安全に管理する", tags: ["with文", "コンテキストマネージャ", "__enter__/__exit__", "リソース管理"], categoryPath: ["Python", "言語機能", "コンテキストマネージャ"],
answer: `# with文とコンテキストマネージャ

## 前提知識
- ファイル操作の基本
- **アナロジー**: with文は「自動ドアのエアコン」。部屋に入ると自動でON、出ると自動でOFF。つけ忘れ（リソースリーク）が起きない

## なぜこれが重要か

**意外な事実**: ファイルを開いて閉じ忘れると、OSのファイルディスクリプタが枯渇して**プロセス全体がクラッシュ**する。with文はこれを**構文レベルで防止**する。

> **一文まとめ: with文とは「リソースの取得と解放を自動化する」構文であり、ファイル・DB接続・ロック等の「必ず後始末が必要な処理」を安全に書けます。**

## まず考えてみよう 🤔

\`\`\`python
f = open("data.txt")
data = f.read()
process(data)  # ここで例外が起きたら？
f.close()      # ← 実行されない！
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["with open('file') as f:"] --> B["__enter__()\\nファイルを開く"]
    B --> C["ブロック内の処理"]
    C --> D{例外発生？}
    D -->|Yes| E["__exit__()\\nファイルを閉じる"]
    D -->|No| E
    E --> F["安全に終了"]

    style E fill:#66bb6a,color:#fff
\`\`\`

\`\`\`python
# ❌ 危険: 例外でclose()がスキップされる
f = open("data.txt")
try:
    data = f.read()
finally:
    f.close()

# ✅ 安全: withが自動でclose()を呼ぶ
with open("data.txt") as f:
    data = f.read()
# ← ここでf.close()が自動実行される（例外時も）
\`\`\`

### 自作コンテキストマネージャ

\`\`\`python
from contextlib import contextmanager

@contextmanager
def timer(label):
    import time
    start = time.time()
    yield  # ← ここでwithブロックの中身が実行される
    print(f"{label}: {time.time()-start:.3f}s")

with timer("処理"):
    heavy_computation()
# 処理: 1.234s
\`\`\`

### Rustとの比較

| 概念 | Python | Rust |
|------|--------|------|
| リソース管理 | with文（明示的） | Drop（自動、スコープ終了時） |
| 忘れる可能性 | withを使わなければ忘れる | **忘れない**（Dropが自動） |

## よくある間違い

### 間違い1: withの外でファイルを使う
\`\`\`python
with open("data.txt") as f:
    pass
f.read()  # エラー！ファイルは閉じられている
\`\`\`

### 間違い2: 何でもwithにする
後始末が不要なオブジェクトにwithは不要。

## 確認してみよう

1. 【再生】with文を「自動ドア」で説明してみよう
2. 【弁別】try/finallyとwith文の違いは？
3. 【転移】RustのDropトレイトとPythonのwith文の共通点は？

> 振り返り: 「リソースの後始末」を人間に任せるとバグる。言語の仕組みに任せるのが正解`
});

// ===== 6. TS .d.ts型定義ファイル =====
add({ question: "TypeScriptの型定義ファイル(.d.ts)：JavaScriptライブラリに型をつける", tags: [".d.ts", "型定義ファイル", "DefinitelyTyped", "@types"], categoryPath: ["TypeScript", "型システム", "型定義ファイル"],
answer: `# 型定義ファイル（.d.ts）

## 前提知識
- TypeScriptの基本的な型注釈
- **アナロジー**: .d.tsは「取扱説明書」。家電（JSライブラリ）本体は変わらないが、説明書（型情報）を追加すると安全に使える

## なぜこれが重要か

**意外な事実**: npmの上位1000パッケージの**97%以上**がTypeScript型定義を持っている（DefinitelyTypedまたはバンドル）。

> **一文まとめ: .d.tsファイルとは「JavaScriptの実装を変えずに型情報だけを記述する」ファイルであり、JSライブラリをTypeScriptで型安全に使うための橋渡しです。**

## まず考えてみよう 🤔

\`npm install lodash\`したら型エラー。どう解決する？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["JSライブラリ\\nlodash.js"] --> B["型定義なし\\nTS: any扱い"]
    A --> C["@types/lodash\\n.d.ts追加"]
    C --> D["TS: 型安全に使える"]

    style B fill:#ef5350,color:#fff
    style D fill:#66bb6a,color:#fff
\`\`\`

### 型定義の入手方法

| 方法 | コマンド | 説明 |
|------|---------|------|
| @types | \`npm i -D @types/lodash\` | DefinitelyTypedから |
| バンドル済み | インストール不要 | ライブラリに.d.ts同梱 |
| 自作 | \`declare module\` | 型定義がない場合 |

\`\`\`typescript
// 型定義がないライブラリを使う場合
// src/types/my-lib.d.ts
declare module "my-lib" {
  export function doSomething(input: string): number;
  export interface Config {
    timeout: number;
    retries: number;
  }
}
\`\`\`

### ts-rsとの関連

ts-rsは**Rustの型から.d.ts相当のTypeScript型を自動生成**する。手動で書く必要がない。

## よくある間違い

### 間違い1: @typesを本番依存に入れる
\`\`\`bash
npm i -D @types/lodash  # ✅ devDependencies（-D）
npm i @types/lodash      # ❌ 本番に型定義は不要
\`\`\`

### 間違い2: anyで逃げる
\`\`\`typescript
const lib = require("unknown-lib") as any; // ❌ 型安全性がゼロ
// → declare moduleで最低限の型を書く
\`\`\`

## 確認してみよう

1. 【再生】.d.tsを「取扱説明書」で説明してみよう
2. 【弁別】.tsファイルと.d.tsファイルの違いは？
3. 【転移】ts-rsが生成するファイルは.d.tsと何が違う？

> 振り返り: 型定義ファイルを理解すると、TypeScriptエコシステムの全体像が掴めます`
});

// ===== 7. JS Generator/Symbol =====
add({ question: "JavaScriptのGeneratorとSymbol：高度な言語機能", tags: ["Generator", "Symbol", "イテレータプロトコル", "yield"], categoryPath: ["JavaScript", "コア概念", "Generator/Symbol"],
answer: `# GeneratorとSymbol

## 前提知識
- 関数とイテレータの基本
- **アナロジー**: Generatorは「一時停止できる関数」。動画の再生/一時停止ボタンのように、処理の途中で止めて再開できる

## なぜこれが重要か

**意外な事実**: async/awaitは**Generatorを基に設計された**。Generatorが「一時停止して再開」、async/awaitが「awaitで一時停止してPromise解決で再開」。内部構造が同じ。

> **一文まとめ: Generatorは「yieldで一時停止し、next()で再開できる関数」、Symbolは「絶対に衝突しないユニークな識別子」であり、どちらもJavaScriptの内部プロトコルを支える高度な仕組みです。**

## まず考えてみよう 🤔

\`\`\`javascript
function* counter() {
  yield 1;
  yield 2;
  yield 3;
}
const gen = counter();
console.log(gen.next()); // 何が出る？
console.log(gen.next());
\`\`\`

---

## 仕組みを理解する

### Generator

\`\`\`mermaid
flowchart LR
    A["gen = counter()"] --> B["gen.next()\\n→ {value:1, done:false}"]
    B --> C["gen.next()\\n→ {value:2, done:false}"]
    C --> D["gen.next()\\n→ {value:3, done:false}"]
    D --> E["gen.next()\\n→ {value:undefined, done:true}"]

    style B fill:#42a5f5,color:#fff
    style E fill:#9e9e9e,color:#fff
\`\`\`

\`\`\`javascript
function* fibonacci() {
  let [a, b] = [0, 1];
  while (true) {  // 無限ループだが問題ない
    yield a;       // ここで一時停止
    [a, b] = [b, a + b];
  }
}

const fib = fibonacci();
fib.next().value; // 0
fib.next().value; // 1
fib.next().value; // 1
fib.next().value; // 2
// 必要な分だけ生成（遅延評価）
\`\`\`

### Symbol

\`\`\`javascript
// 絶対にユニークな値
const id1 = Symbol("id");
const id2 = Symbol("id");
id1 === id2; // false! 同じ説明でも別物

// 組み込みSymbol — 言語の内部動作を制御
const iterable = {
  [Symbol.iterator]() {
    let i = 0;
    return {
      next() {
        return i < 3 ? { value: i++, done: false } : { done: true };
      }
    };
  }
};

for (const v of iterable) console.log(v); // 0, 1, 2
\`\`\`

## よくある間違い

### 間違い1: Generatorを普通の関数のように呼ぶ
\`\`\`javascript
const result = counter(); // 関数は実行されない！Generatorオブジェクトが返る
result.next(); // これで初めて実行開始
\`\`\`

### 間違い2: Symbolを文字列として使う
\`\`\`javascript
const s = Symbol("key");
const obj = {};
obj[s] = "value";     // OK
obj["Symbol(key)"];    // undefined! 文字列ではない
\`\`\`

## 確認してみよう

1. 【再生】Generatorの「一時停止と再開」を説明してみよう
2. 【弁別】Generatorとasync関数の共通点は？
3. 【穴埋め】「Generatorは___で一時停止し、___()で再開できる関数」

> 振り返り: async/awaitの「中身」を理解するとGeneratorが見えてくる。逆もまた然り`
});

// ===== 8. Rustライフタイム高度 =====
add({ question: "Rustのライフタイム高度編：構造体、トレイト、staticライフタイム", tags: ["ライフタイム高度", "構造体ライフタイム", "'static", "HRTB"], categoryPath: ["Rust", "メモリ管理", "ライフタイム高度"],
answer: `# ライフタイム高度編

## 前提知識
- ライフタイムの基本（'a注釈、省略規則）
- **アナロジー**: 高度なライフタイムは「複数のタイマーの同期」。複数の参照がそれぞれ異なる寿命を持ち、正しく同期させる必要がある

## なぜこれが重要か

実務では「構造体に参照を持たせたい」「トレイトオブジェクトにライフタイムが必要」「\`'static\`の意味がわからない」という場面に必ず遭遇する。

> **一文まとめ: 高度なライフタイムとは「構造体やトレイトに参照を持たせる際に、その参照の有効期間をコンパイラに伝える」仕組みであり、'staticは「プログラム全体で有効な参照」を意味します。**

## まず考えてみよう 🤔

\`\`\`rust
struct Config {
    name: &str, // これはコンパイルが通る？
}
\`\`\`

---

## 仕組みを理解する

### 構造体のライフタイム

\`\`\`rust
// ❌ コンパイルエラー: ライフタイム注釈が必要
struct Config {
    name: &str,
}

// ✅ ライフタイムを明示: 「Configはnameの参照先より長く生きない」
struct Config<'a> {
    name: &'a str,
}

let name = String::from("app");
let config = Config { name: &name };
// configはnameが有効な間だけ使える
\`\`\`

\`\`\`mermaid
flowchart TD
    A["name: String"] --> B["config.name: &name"]
    B --> C["configの寿命 ≤ nameの寿命"]
    C --> D["nameが先に消えたら → コンパイルエラー"]

    style D fill:#42a5f5,color:#fff
\`\`\`

### 'staticライフタイム

\`\`\`rust
// 'static = プログラムの最初から最後まで有効
let s: &'static str = "hello"; // 文字列リテラルは'static

// thread::spawnは'staticを要求する（スレッドがいつ終わるかわからないから）
thread::spawn(move || {
    // ここで使う参照は'staticか、moveで所有権を持っている必要がある
});
\`\`\`

**'staticは「永遠に生きる」ではなく「必要な限り生きることが保証される」**

### 複数のライフタイム

\`\`\`rust
// 2つの異なるライフタイムを持つ関数
fn first_or_default<'a, 'b>(first: &'a str, default: &'b str, use_first: bool) -> &'a str {
    if use_first { first } else {
        // default を返したい場合は'aと'bの関係を制約する必要がある
        panic!("need 'b: 'a constraint")
    }
}
\`\`\`

## よくある間違い

### 間違い1: 全部'staticにしようとする
\`\`\`rust
struct App {
    name: &'static str, // String::from()の結果は'staticではない！
}
// 解決: Stringを所有するか、適切なライフタイムを使う
struct App<'a> { name: &'a str }
// or
struct App { name: String } // 所有する（最もシンプル）
\`\`\`

### 間違い2: 「参照を持つ構造体」をデフォルトにする
参照を持つ構造体はライフタイム管理が複雑。**まずStringやVecで所有する設計を検討**し、パフォーマンスが問題になってから参照に変える。

## 設計判断のフローチャート

\`\`\`mermaid
flowchart TD
    A["構造体にデータを持たせたい"] --> B{コピーコストが問題？}
    B -->|No| C["Stringで所有する\\n（シンプル・推奨）"]
    B -->|Yes| D["&'a strで借用する\\n（ライフタイム管理が必要）"]
    D --> E["構造体にライフタイムパラメータを追加"]

    style C fill:#66bb6a,color:#fff
\`\`\`

## 確認してみよう

1. 【再生】構造体にライフタイムが必要な理由を説明してみよう
2. 【弁別】'staticは「永遠に生きる」？それとも別の意味？
3. 【転移】「構造体でStringを所有する」と「&strで借用する」の使い分けは？

> 振り返り: 迷ったら「まず所有する（String）」。ライフタイムは最適化の手段であり、最初の設計ではない`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 8: Added 8 entries. Total:", data.entries.length);
