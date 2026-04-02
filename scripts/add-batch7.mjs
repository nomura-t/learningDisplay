#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";
const file = join(homedir(), ".learning-display/data.json");
const data = JSON.parse(readFileSync(file, "utf-8"));
const now = new Date().toISOString();
function add(e) { data.entries.push({ ...e, id: randomUUID(), timestamp: now }); }

// ===== 1. Pythonデコレータ =====
add({ question: "Pythonのデコレータとは？関数を包んで機能を追加する仕組み", tags: ["デコレータ", "@構文", "高階関数", "ラッパー"], categoryPath: ["Python", "言語機能", "デコレータ"],
answer: `# Pythonのデコレータ

## 前提知識
- 関数を引数に渡せること（高階関数）
- **アナロジー**: デコレータは「ギフト包装」。プレゼント（関数）の中身は変えずに、包装紙（追加機能）で包む

## なぜこれが重要か

**意外な事実**: Flask/Djangoのルーティング(\`@app.route\`)、pytest(\`@pytest.fixture\`)、dataclass(\`@dataclass\`)— Pythonの主要フレームワークは**全てデコレータで設計**されている。

> **一文まとめ: デコレータとは「関数を受け取り、機能を追加した新しい関数を返す」高階関数であり、@構文で簡潔に適用できます。**

## まず考えてみよう 🤔

\`\`\`python
def greet():
    return "Hello"

# この関数の実行時間を計測したい。関数自体は変えずにどうする？
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["元の関数\\ngreet()"] -->|"デコレータで包む"| B["ラッパー関数\\ntimer(greet)"]
    B --> C["計測開始\\n→ greet()実行\\n→ 計測終了"]

    style B fill:#42a5f5,color:#fff
\`\`\`

### 段階的理解

\`\`\`python
# Step 1: デコレータは「関数を受け取って関数を返す関数」
def timer(func):
    def wrapper(*args, **kwargs):
        import time
        start = time.time()
        result = func(*args, **kwargs)  # 元の関数を実行
        print(f"{func.__name__}: {time.time()-start:.3f}s")
        return result
    return wrapper

# Step 2: 手動で適用
greet = timer(greet)  # greetをtimerで包む

# Step 3: @構文（上と同じ意味）
@timer
def greet():
    return "Hello"
\`\`\`

### 実践例

\`\`\`python
# ログ出力デコレータ
def log(func):
    def wrapper(*args, **kwargs):
        print(f"[LOG] {func.__name__} called with {args}")
        result = func(*args, **kwargs)
        print(f"[LOG] {func.__name__} returned {result}")
        return result
    return wrapper

@log
def add(a, b):
    return a + b

add(3, 5)
# [LOG] add called with (3, 5)
# [LOG] add returned 8
\`\`\`

## よくある間違い

### 間違い1: wrapperが引数を受け取らない
\`\`\`python
def bad_decorator(func):
    def wrapper():  # ❌ 引数なし
        return func()
    return wrapper

# *args, **kwargsで任意の引数を受け取る
def good_decorator(func):
    def wrapper(*args, **kwargs):  # ✅
        return func(*args, **kwargs)
    return wrapper
\`\`\`

### 間違い2: functools.wrapsを忘れる
\`\`\`python
from functools import wraps
def my_deco(func):
    @wraps(func)  # これがないとfunc.__name__が"wrapper"になる
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper
\`\`\`

## 変化で理解する

| 変更 | 結果 |
|------|------|
| @timer → @timer @log（2つ重ねる） | timer(log(func)) — 内側から適用 |
| wrapper内でfuncを呼ばない | 元の関数が実行されない |
| 引数付きデコレータ | 3重ネスト: decorator(arg)(func)(call_args) |

## 確認してみよう

1. 【再生】デコレータを「ギフト包装」で説明してみよう
2. 【弁別】\`@timer\`と\`greet = timer(greet)\`の違いは？
3. 【生成】「関数の戻り値をキャッシュする」デコレータを書いてみよう
4. 【穴埋め】「デコレータは関数を___、機能を追加した新しい___を返す」

> 振り返り: デコレータを理解すると、Pythonフレームワークの魔法が解ける`
});

// ===== 2. Python型ヒント =====
add({ question: "Pythonの型ヒント(Type Hints)：動的言語に型の安全性を加える", tags: ["型ヒント", "mypy", "型チェック", "type annotation"], categoryPath: ["Python", "言語機能", "型ヒント"],
answer: `# Pythonの型ヒント

## 前提知識
- Pythonの基本的な関数定義
- **アナロジー**: 型ヒントは「食品の成分表示」。なくても食べられる（動く）が、あると安全に選べる

## なぜこれが重要か

**意外な事実**: Dropboxは500万行のPythonコードに型ヒントを導入した結果、**バグが15%減少**した。

> **一文まとめ: 型ヒントとは「Pythonの変数や関数に型情報を注釈する」仕組みであり、実行時には無視されるがmypy等のツールでコンパイル前に型エラーを検出できます。**

## まず考えてみよう 🤔

\`\`\`python
def greet(name):
    return "Hello, " + name

greet(42)  # 実行するとどうなる？型ヒントがあれば防げた？
\`\`\`

---

## 仕組みを理解する

\`\`\`python
# 型ヒントなし（何が入るかわからない）
def greet(name):
    return "Hello, " + name

# 型ヒントあり（意図が明確）
def greet(name: str) -> str:
    return "Hello, " + name

# 変数にも型ヒント
age: int = 30
names: list[str] = ["Alice", "Bob"]
user: dict[str, int] = {"age": 30}

# Optional（Noneかもしれない）
from typing import Optional
def find_user(id: int) -> Optional[str]:
    if id == 1: return "Alice"
    return None
\`\`\`

\`\`\`mermaid
flowchart LR
    A["Pythonコード\\n+ 型ヒント"] --> B["mypy\\n型チェッカー"]
    B -->|エラーあり| C["型エラー報告\\n実行前に検出"]
    B -->|エラーなし| D["安全"]
    A --> E["Python実行\\n型ヒントは無視"]

    style C fill:#ef5350,color:#fff
    style D fill:#66bb6a,color:#fff
\`\`\`

### TypeScriptとの比較

| 特徴 | Python型ヒント | TypeScript |
|------|-------------|------------|
| 実行時の効果 | **なし**（無視される） | なし（コンパイル後消える） |
| チェックツール | mypy, pyright | tsc（コンパイラ内蔵） |
| 必須？ | 完全にオプショナル | ほぼ必須 |
| 型推論 | 弱い | 強い |

## よくある間違い

### 間違い1: 型ヒントが実行時に効くと思う
\`\`\`python
def add(a: int, b: int) -> int:
    return a + b

add("hello", "world")  # 実行時エラーにならない！ "helloworld"が返る
# mypyを通せばコンパイル前にエラーを検出できる
\`\`\`

### 間違い2: Anyを多用する
\`\`\`python
from typing import Any
def process(data: Any) -> Any:  # ❌ 型ヒントの意味がない
    ...
\`\`\`

## 確認してみよう

1. 【再生】型ヒントを「成分表示」で説明してみよう
2. 【弁別】Pythonの型ヒントとTypeScriptの型の決定的な違いは？
3. 【生成】「整数のリストを受け取り、合計を返す」関数に型ヒントをつけてみよう

> 振り返り: 型ヒントは「未来の自分へのドキュメント」でもあります`
});

// ===== 3. JSプロトタイプチェーン =====
add({ question: "JavaScriptのプロトタイプチェーン：オブジェクトの継承の仕組み", tags: ["プロトタイプ", "プロトタイプチェーン", "__proto__", "Object.create"], categoryPath: ["JavaScript", "コア概念", "プロトタイプ"],
answer: `# プロトタイプチェーン

## 前提知識
- オブジェクトとメソッドの基本
- **アナロジー**: プロトタイプは「家系図」。自分が持っていないメソッドは親に聞く。親もなければ祖父に聞く。最後はnull（始祖）

## なぜこれが重要か

**意外な事実**: JavaScriptの\`class\`構文は**見た目だけ**。内部的にはすべてプロトタイプベースの継承。classは構文糖。

> **一文まとめ: プロトタイプチェーンとは「オブジェクトが自分に無いプロパティを、親オブジェクト（プロトタイプ）を辿って検索する」仕組みであり、JavaScriptの継承の本質です。**

## まず考えてみよう 🤔

\`\`\`javascript
const obj = {};
console.log(obj.toString()); // "[object Object]" ← toStringはどこにある？
\`\`\`

\`{}\`にtoStringを定義していないのに、なぜ呼べる？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    A["obj = {}"] -->|__proto__| B["Object.prototype\\ntoString(), hasOwnProperty()等"]
    B -->|__proto__| C["null（チェーンの終端）"]

    D["arr = []"] -->|__proto__| E["Array.prototype\\npush(), map(), filter()等"]
    E -->|__proto__| B

    style C fill:#9e9e9e,color:#fff
    style B fill:#42a5f5,color:#fff
\`\`\`

\`\`\`javascript
const obj = { name: "Alice" };

// プロパティの検索順序:
// 1. obj自身 → nameが見つかる
// 2. Object.prototype → toString等が見つかる
// 3. null → 見つからなければundefined

console.log(obj.name);          // "Alice"（自分にある）
console.log(obj.toString());    // "[object Object]"（親にある）
console.log(obj.nonExistent);   // undefined（どこにもない）
\`\`\`

### classとプロトタイプの関係

\`\`\`javascript
// class構文（見た目はJavaっぽい）
class Animal {
  speak() { return "..."; }
}
class Dog extends Animal {
  speak() { return "Woof!"; }
}

// 内部的にはこう動いている
// Dog.prototype.__proto__ === Animal.prototype
const d = new Dog();
d.speak(); // Dog.prototypeのspeakが呼ばれる
\`\`\`

## よくある間違い

### 間違い1: プロトタイプを直接変更する
\`\`\`javascript
Array.prototype.sum = function() { return this.reduce((a,b) => a+b, 0); };
// ❌ 全ての配列にsumが追加される（グローバル汚染）
\`\`\`

### 間違い2: classの継承がプロトタイプと無関係と思う
\`class extends\`は内部的に\`Object.setPrototypeOf\`でプロトタイプチェーンを設定している。

## 変化で理解する

| 操作 | 結果 |
|------|------|
| obj.x = 10 | obj自身にxを追加（親は変わらない） |
| delete obj.x → obj.x | 親のxが見える（シャドーイングが消える） |
| Object.create(null) | プロトタイプなし。toString()すら使えない |

## 確認してみよう

1. 【再生】プロトタイプチェーンを「家系図」で説明してみよう
2. 【弁別】\`obj.hasOwnProperty('x')\`と\`'x' in obj\`の違いは？
3. 【穴埋め】「オブジェクトが自分に無いプロパティを、___を辿って___する仕組み」

> 🔑 閾概念: これを理解するとJavaScriptの\`class\`が「プロトタイプの構文糖」だとわかり、言語の本質が見えます`
});

// ===== 4. 文字コードUTF-8 =====
add({ question: "文字コード(UTF-8)とは？コンピュータが文字を扱う仕組み", tags: ["UTF-8", "文字コード", "Unicode", "エンコーディング"], categoryPath: ["プログラミング", "基礎理論", "文字コード"],
answer: `# 文字コード（UTF-8）

## 前提知識
- コンピュータが0と1で動くこと
- **アナロジー**: 文字コードは「暗号表」。0と1の列を人間が読める文字に変換するための対応表

## なぜこれが重要か

**意外な事実**: 「文字化け」の原因の99%は**文字コードの不一致**。UTF-8で保存したファイルをShift_JISで開くと化ける。

> **一文まとめ: UTF-8とは「世界中の全ての文字に番号(コードポイント)を割り当てるUnicodeを、1〜4バイトの可変長で効率的にエンコードする」方式であり、Webの標準文字コードです。**

## まず考えてみよう 🤔

\`\`\`javascript
"Hello".length  // 5
"こんにちは".length // 5
"👨‍👩‍👧‍👦".length  // いくつ？
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["文字 'A'"] --> B["Unicode: U+0041"]
    B --> C["UTF-8: 0x41\\n（1バイト）"]

    D["文字 'あ'"] --> E["Unicode: U+3042"]
    E --> F["UTF-8: 0xE3 0x81 0x82\\n（3バイト）"]

    style C fill:#66bb6a,color:#fff
    style F fill:#42a5f5,color:#fff
\`\`\`

### UTF-8のバイト数

| 文字種 | バイト数 | 範囲 | 例 |
|--------|---------|------|-----|
| ASCII（英数字） | 1バイト | U+0000〜U+007F | A, 1, @ |
| ラテン拡張等 | 2バイト | U+0080〜U+07FF | é, ü |
| 日本語・中国語等 | **3バイト** | U+0800〜U+FFFF | あ, 漢 |
| 絵文字 | **4バイト** | U+10000〜 | 😀, 🎉 |

### 各言語での注意

\`\`\`javascript
// JavaScriptのlengthはUTF-16のコード単位数
"😀".length  // 2（サロゲートペアで2単位）
[..."😀"].length  // 1（スプレッドで正しく分割）
\`\`\`

\`\`\`rust
// Rustはバイト数、文字数、書記素クラスタを区別
let s = "こんにちは";
s.len()          // 15（バイト数: 3×5）
s.chars().count() // 5（文字数）
\`\`\`

**クイズの答え**: \`"👨‍👩‍👧‍👦".length\`は**11**。家族の絵文字はZWJ（ゼロ幅接合子）で4つの絵文字を結合しており、UTF-16では11コード単位。

## よくある間違い

### 間違い1: 文字数=バイト数と思う
日本語1文字は3バイト。\`"あ"\`のバイト長は1ではなく3。

### 間違い2: UTF-8とUnicodeを混同
Unicode = **文字と番号の対応表**。UTF-8 = **番号をバイト列にする方式**。Unicodeは1つ、エンコード方式は複数（UTF-8, UTF-16, UTF-32）。

## 確認してみよう

1. 【再生】UTF-8を「暗号表」で説明してみよう
2. 【弁別】UnicodeとUTF-8の違いは？
3. 【転移】RustでStringの\`.len()\`と\`.chars().count()\`が違う値を返すのはなぜ？

> 振り返り: 文字コードを理解すると、文字化け・文字列長の謎・国際化の問題が全て解けます`
});

// ===== 5. CI/CD =====
add({ question: "CI/CDとは？コードの変更を自動でテスト・デプロイする仕組み", tags: ["CI/CD", "継続的インテグレーション", "自動テスト", "GitHub Actions"], categoryPath: ["ツール", "CI/CD"],
answer: `# CI/CD

## 前提知識
- Gitの基本（commit, push, pull request）
- テストの基本
- **アナロジー**: CI/CDは「自動検品ライン」。工場（開発）で作った製品（コード）を、自動で検品（テスト）して出荷（デプロイ）する

## なぜこれが重要か

**意外な事実**: CI/CDを導入したチームは、デプロイ頻度が**46倍**、変更のリードタイムが**440倍**短い（DORA調査）。

> **一文まとめ: CIは「コード変更のたびに自動テストを実行」、CDは「テスト通過後に自動デプロイ」する仕組みであり、品質を維持しながら高速にリリースするための基盤です。**

## まず考えてみよう 🤔

10人のチームで毎日コードを変更している。全員の変更が「壊していない」ことをどう保証する？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    A["git push"] --> B["CI: 自動テスト"]
    B -->|Pass| C["コードレビュー"]
    C -->|Approve| D["CD: 自動デプロイ"]
    B -->|Fail| E["開発者に通知\\n修正が必要"]
    D --> F["本番環境"]

    style E fill:#ef5350,color:#fff
    style F fill:#66bb6a,color:#fff
\`\`\`

### GitHub Actionsの例

\`\`\`yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm install
      - run: npm test        # テスト実行
      - run: npm run lint     # コード品質チェック
      - run: npm run build    # ビルド確認
\`\`\`

### CI vs CD

| 概念 | 何をする | いつ |
|------|---------|------|
| **CI** (Continuous Integration) | テスト・ビルド自動実行 | pushするたび |
| **CD** (Continuous Delivery) | デプロイ可能な状態を維持 | テスト通過後 |
| **CD** (Continuous Deployment) | 自動で本番デプロイ | テスト通過後（人の承認なし） |

### ts-rsとの関連

\`\`\`yaml
# CIでRust→TypeScript型の同期を保証
- run: cargo test           # ts-rsで型定義生成
- run: git diff --exit-code bindings/  # 差分があればCI失敗
\`\`\`

## よくある間違い

### 間違い1: CIが遅いのを放置する
CIに30分かかる → 開発者がCI結果を待たない → バグが混入。**10分以内**を目標に。

### 間違い2: テストなしでCDだけ入れる
自動デプロイだけ入れてテストがない = **バグを高速に本番へ届ける仕組み**。

## 確認してみよう

1. 【再生】CI/CDを「自動検品ライン」で説明してみよう
2. 【弁別】CIとCDの境界はどこ？
3. 【転移】このLearning DisplayアプリにCIを入れるなら何をチェックする？

> 振り返り: CI/CDは「品質と速度のトレードオフ」を解消する仕組みです`
});

// ===== 6. Docker基礎 =====
add({ question: "Dockerとは？アプリの実行環境を丸ごとパッケージ化する", tags: ["Docker", "コンテナ", "Dockerfile", "環境の再現性"], categoryPath: ["ツール", "Docker"],
answer: `# Docker基礎

## 前提知識
- コマンドラインの基本操作
- **アナロジー**: Dockerは「引越し用コンテナ」。家財道具（アプリ+依存関係+設定）を全部コンテナに入れて運ぶ。どこに届けても同じ状態で使える

## なぜこれが重要か

**意外な事実**: 「自分のPCでは動くのに、サーバーでは動かない」問題（Works on my machine）。Dockerはこの問題を**完全に解決**した。

> **一文まとめ: Dockerとは「アプリとその実行環境（OS、ライブラリ、設定）を1つのコンテナにパッケージ化し、どこでも同じ環境を再現する」ツールです。**

## まず考えてみよう 🤔

Node.js 18で開発したアプリを、Node.js 20のサーバーにデプロイしたら動かない。どう解決する？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    subgraph 従来["従来のデプロイ"]
        A["開発者のPC\\nNode 18 + 依存A"] -->|デプロイ| B["サーバー\\nNode 20 + 依存B"]
        B --> C["動かない！"]
    end

    subgraph Docker["Dockerの世界"]
        D["Dockerfile"] -->|build| E["イメージ\\n（設計図）"]
        E -->|run| F["コンテナ\\n（実行環境）"]
        F --> G["どこでも同じ！"]
    end

    style C fill:#ef5350,color:#fff
    style G fill:#66bb6a,color:#fff
\`\`\`

### Dockerfileの例

\`\`\`dockerfile
# Node.js 18を使う（バージョン固定）
FROM node:18-slim

# 作業ディレクトリ
WORKDIR /app

# 依存関係をインストール
COPY package*.json ./
RUN npm install

# アプリのコードをコピー
COPY . .

# 起動コマンド
CMD ["npm", "start"]
\`\`\`

\`\`\`bash
# イメージをビルド
docker build -t my-app .

# コンテナを起動
docker run -p 3000:3000 my-app
\`\`\`

### 仮想マシンとの比較

| 特徴 | 仮想マシン | Docker |
|------|----------|--------|
| 起動速度 | 分 | **秒** |
| サイズ | GB単位 | **MB単位** |
| OS | 完全なOS | ホストOSのカーネル共有 |
| 隔離度 | 完全 | プロセスレベル |

## よくある間違い

### 間違い1: Dockerの中にDB+アプリ全部入れる
1コンテナ1プロセスが原則。DB、アプリ、Nginxは別コンテナ → docker-composeで連携。

### 間違い2: 開発と本番で同じDockerfileを使う
開発用（ホットリロードあり）と本番用（最小構成）は分ける。

## 確認してみよう

1. 【再生】Dockerを「引越し用コンテナ」で説明してみよう
2. 【弁別】DockerイメージとDockerコンテナの違いは？
3. 【転移】このLearning DisplayアプリのRustバックエンドをDockerで動かすには？

> 振り返り: Dockerを理解すると「環境構築で詰まる」時間が激減します`
});

// ===== 7. 環境変数 =====
add({ question: "環境変数とは？設定をコードから分離する仕組み", tags: ["環境変数", ".env", "設定管理", "12-Factor App"], categoryPath: ["プログラミング", "実践スキル", "環境変数"],
answer: `# 環境変数

## 前提知識
- コマンドラインの基本
- **アナロジー**: 環境変数は「差し込み口」。コンセント（環境変数）の形は同じだが、繋ぐ先（開発/本番）で電圧（設定値）が変わる

## なぜこれが重要か

**意外な事実**: GitHubで\`password\`を検索すると、**数百万のハードコードされたパスワード**が見つかる。環境変数を使えば防げた。

> **一文まとめ: 環境変数とは「コードの外部から設定値を注入する」仕組みであり、パスワード等の秘密情報をコードに書かない・環境ごとに設定を変えるために使います。**

## まず考えてみよう 🤔

\`\`\`javascript
// これの何が問題？
const db = connect("postgres://admin:P@ssw0rd@prod-db:5432");
\`\`\`

---

## 仕組みを理解する

\`\`\`mermaid
flowchart LR
    subgraph Code["コード（同じ）"]
        A["process.env.DB_URL"]
    end

    subgraph Dev["開発環境"]
        B[".env\\nDB_URL=localhost:5432"]
    end

    subgraph Prod["本番環境"]
        C["サーバー設定\\nDB_URL=prod-db:5432"]
    end

    B --> A
    C --> A

    style B fill:#42a5f5,color:#fff
    style C fill:#ef5350,color:#fff
\`\`\`

\`\`\`javascript
// ❌ ハードコード（危険）
const apiKey = "sk-abc123secret";

// ✅ 環境変数から読む
const apiKey = process.env.API_KEY;
\`\`\`

\`\`\`bash
# .envファイル（gitignoreに入れる！）
DB_URL=postgres://localhost:5432/mydb
API_KEY=sk-abc123secret
NODE_ENV=development
\`\`\`

### Rustでの使い方

\`\`\`rust
let db_url = std::env::var("DATABASE_URL")
    .expect("DATABASE_URL must be set");
\`\`\`

## よくある間違い

### 間違い1: .envをGitにコミットする
\`\`\`gitignore
# .gitignoreに必ず追加
.env
.env.local
\`\`\`

### 間違い2: 環境変数の型を忘れる
環境変数は**すべて文字列**。数値やbooleanは変換が必要。
\`\`\`javascript
const port = parseInt(process.env.PORT || "3000", 10);
\`\`\`

## 確認してみよう

1. 【再生】環境変数を「差し込み口」で説明してみよう
2. 【弁別】.envファイルとOSの環境変数の違いは？
3. 【転移】このLearning Displayアプリのdata.jsonのパスを環境変数にするメリットは？

> 振り返り: 環境変数は「12-Factor App」の原則の1つ。プロフェッショナルなアプリ開発の基本です`
});

// ===== 8. Rustのunsafe =====
add({ question: "Rustのunsafeとは？安全性の保証を一部手放す仕組み", tags: ["unsafe", "生ポインタ", "FFI", "安全性の境界"], categoryPath: ["Rust", "発展", "unsafe"],
answer: `# Rustのunsafe

## 前提知識
- 所有権、借用、ライフタイムの理解
- **アナロジー**: unsafeは「工事現場の立入禁止エリア」。通常エリア（safe Rust）は安全が保証されている。立入禁止エリア（unsafe）に入るには自己責任

## なぜこれが重要か

**意外な事実**: Rustの標準ライブラリ自体が**内部でunsafeを使っている**。Vec、String、HashMap — 全てunsafeの上に安全なAPIを構築している。

> **一文まとめ: unsafeとは「コンパイラの安全性チェックを一部バイパスする」キーワードであり、生ポインタ操作・FFI・性能最適化のために必要だが、使用を最小限に留めて安全な抽象の中に隠蔽すべきです。**

## まず考えてみよう 🤔

Rustは「メモリ安全」が売り。なのになぜunsafeが存在する？矛盾では？

---

## 仕組みを理解する

\`\`\`mermaid
flowchart TD
    subgraph Safe["Safe Rust（通常）"]
        A["コンパイラが安全性を保証"]
        A --> B["所有権チェック ✅"]
        A --> C["借用チェック ✅"]
        A --> D["ライフタイムチェック ✅"]
    end

    subgraph Unsafe["unsafe ブロック"]
        E["コンパイラが一部チェックを外す"]
        E --> F["生ポインタの参照外し"]
        E --> G["unsafe関数の呼び出し"]
        E --> H["FFI（C言語等の呼び出し）"]
    end

    Safe -->|"unsafe { }"| Unsafe
    Unsafe -->|"安全なAPIで包む"| Safe

    style Safe fill:#66bb6a,color:#fff
    style Unsafe fill:#ef5350,color:#fff
\`\`\`

### unsafeで「できること」（5つだけ）

| 操作 | 用途 |
|------|------|
| 生ポインタの参照外し | 低レベルメモリ操作 |
| unsafe関数の呼び出し | FFI、intrinsics |
| 可変static変数のアクセス | グローバル状態 |
| unsafeトレイトの実装 | Send, Sync等 |
| union のフィールドアクセス | C互換データ |

\`\`\`rust
// 安全なコード（普段はこれだけ）
let v = vec![1, 2, 3];
let first = &v[0]; // 安全。範囲チェックあり

// unsafeが必要な場面（FFI）
extern "C" {
    fn abs(input: i32) -> i32; // C言語の関数を呼ぶ
}

let result = unsafe { abs(-5) }; // unsafeブロック内で呼ぶ
\`\`\`

### 正しいunsafeの使い方

\`\`\`rust
// ❌ unsafeを露出させる
pub unsafe fn dangerous_stuff() { /* ... */ }

// ✅ unsafeを安全なAPIで包む
pub fn safe_wrapper(data: &[u8]) -> Result<String, Error> {
    // 内部でunsafeを使うが、外から見ると安全
    unsafe {
        // ここで安全性を自分で保証する
    }
}
\`\`\`

## よくある間違い

### 間違い1: コンパイルエラーをunsafeで消す
コンパイラのエラーは「バグの予防」。unsafeで消すと本番でクラッシュする。

### 間違い2: unsafeが「全チェックをオフにする」と思う
unsafeブロック内でも**所有権は有効**。無効になるのは上記5つの操作のみ。

## 確認してみよう

1. 【再生】unsafeが存在する理由を「工事現場」で説明してみよう
2. 【弁別】unsafeブロック内でも有効なチェックは何？
3. 【穴埋め】「unsafeは最小限に留め、安全な___の中に___すべき」

> 振り返り: 「unsafeを使わないRust」が目標。使う場合は「なぜここでunsafeが必要か」を必ずコメントで説明する`
});

data.lastUpdated = now;
writeFileSync(file, JSON.stringify(data, null, 2));
console.log("Batch 7: Added 8 entries. Total:", data.entries.length);
