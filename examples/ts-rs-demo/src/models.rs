// ============================================
// Step 1: 基本的な構造体
// ============================================
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// 最もシンプルな例：構造体にderive(TS)をつけるだけ
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)] // cargo test 実行時に bindings/User.ts が生成される
pub struct User {
    pub id: i64,
    pub name: String,
    pub email: String,
}
// 生成される型 →  export type User = { id: number; name: string; email: string; };

// ============================================
// Step 2: Option型（null許容フィールド）
// ============================================

/// Option<T> は TypeScript では T | null になる
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct UserProfile {
    pub user_id: i64,
    pub display_name: String,
    pub bio: Option<String>,      // → string | null
    pub avatar_url: Option<String>, // → string | null
    pub age: Option<u32>,          // → number | null
}

// ============================================
// Step 3: ts(optional) でT?にする
// ============================================

/// #[ts(optional)] を使うと Option<T> が T | null ではなく T? になる
/// JSONでフィールド自体を省略できる場合に便利
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct CreateUserRequest {
    pub name: String,
    pub email: String,
    #[ts(optional)]
    pub nickname: Option<String>,  // → nickname?: string （フィールド自体がオプショナル）
    #[ts(optional)]
    pub age: Option<u32>,          // → age?: number
}

// ============================================
// Step 4: フィールド名の変換
// ============================================

/// serde(rename_all) と ts-rs の連携
/// Rustのsnake_caseをTypeScriptのcamelCaseに変換
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct BlogPost {
    pub post_id: i64,          // → postId: number
    pub title: String,
    pub body_html: String,     // → bodyHtml: string
    pub created_at: String,    // → createdAt: string
    pub is_published: bool,    // → isPublished: boolean
    pub view_count: u64,       // → viewCount: number
}

// ============================================
// Step 5: ユニットEnum（文字列リテラルユニオン）
// ============================================

/// バリアントがデータを持たないenumは文字列リテラルのユニオンになる
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub enum Status {
    Active,
    Inactive,
    Suspended,
}
// 生成 → export type Status = "Active" | "Inactive" | "Suspended";

// ============================================
// Step 6: タグ付きユニオン（ADT）
// ============================================

/// serde(tag) と組み合わせたenumは判別可能なユニオン型になる
/// フロントエンドでswitchで分岐できる型安全なパターン
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
#[serde(tag = "type")]
pub enum Notification {
    /// { type: "NewMessage", from: string, body: string }
    NewMessage { from: String, body: String },
    /// { type: "FriendRequest", from: string }
    FriendRequest { from: String },
    /// { type: "SystemAlert", message: string, severity: string }
    SystemAlert { message: String, severity: String },
}

// ============================================
// Step 7: ジェネリクス
// ============================================

/// ジェネリックな型もそのままTypeScriptのジェネリクスに変換される
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct ApiResponse<T: TS> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
}
// 生成 → export type ApiResponse<T> = { success: boolean; data: T | null; error: string | null; };

/// ページネーション付きレスポンス（ジェネリクスの実践例）
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct PaginatedResponse<T: TS> {
    pub items: Vec<T>,
    pub total: u64,
    pub page: u32,
    pub per_page: u32,
    pub has_next: bool,
}

// ============================================
// Step 8: Vec, HashMap の変換
// ============================================
use std::collections::HashMap;

/// コレクション型の変換例
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct Dashboard {
    pub recent_posts: Vec<BlogPost>,                 // → Array<BlogPost>
    pub tag_counts: HashMap<String, u32>,             // → Record<string, number>
    pub user_scores: HashMap<String, Vec<f64>>,       // → Record<string, Array<number>>
}

// ============================================
// Step 9: ts(type) による型の上書き
// ============================================

/// TypeScript側の型を直接指定したい場合
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct FlexibleConfig {
    pub name: String,

    /// Rustではserde_json::Valueだが、TSでは any ではなく
    /// Record<string, unknown> として型付けしたい
    #[ts(type = "Record<string, unknown>")]
    pub metadata: serde_json::Value,

    /// 日付をISO文字列として送るので string と明示
    #[ts(type = "string")]
    pub created_at: String,
}

// ============================================
// Step 10: ts(skip) でフィールドを除外
// ============================================

/// TypeScript側に露出させたくないフィールドをスキップ
#[derive(TS, Serialize, Deserialize, Debug)]
#[ts(export)]
pub struct SecureUser {
    pub id: i64,
    pub username: String,

    #[ts(skip)]
    #[serde(skip)]
    pub password_hash: String,  // TSの型定義に含まれない

    #[ts(skip)]
    #[serde(skip)]
    pub internal_flags: u32,    // TSの型定義に含まれない
}
