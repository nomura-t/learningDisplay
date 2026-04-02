#!/usr/bin/env node
/**
 * push-qa.mjs - Q&Aエントリをdata.jsonに追加するスクリプト
 *
 * 使い方:
 *   node scripts/push-qa.mjs \
 *     --question "質問テキスト" \
 *     --answer "回答マークダウン" \
 *     --tags "tag1,tag2,tag3" \
 *     --category "カテゴリ/サブカテゴリ/トピック"
 *
 * または標準入力からJSONを受け取る:
 *   echo '{"question":"...","answer":"...","tags":["a"],"categoryPath":["X","Y"]}' | node scripts/push-qa.mjs --stdin
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { randomUUID } from "crypto";

const DATA_DIR = join(homedir(), ".learning-display");
const DATA_FILE = join(DATA_DIR, "data.json");

function loadData() {
  if (!existsSync(DATA_FILE)) {
    return { version: 1, entries: [], lastUpdated: new Date().toISOString() };
  }
  return JSON.parse(readFileSync(DATA_FILE, "utf-8"));
}

function saveData(data) {
  mkdirSync(DATA_DIR, { recursive: true });
  data.lastUpdated = new Date().toISOString();
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function parseArgs(args) {
  const result = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--question" && args[i + 1]) result.question = args[++i];
    else if (args[i] === "--answer" && args[i + 1]) result.answer = args[++i];
    else if (args[i] === "--tags" && args[i + 1]) result.tags = args[++i].split(",");
    else if (args[i] === "--category" && args[i + 1]) result.categoryPath = args[++i].split("/");
    else if (args[i] === "--stdin") result.stdin = true;
  }
  return result;
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf-8");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  let entry;

  if (args.stdin) {
    const input = await readStdin();
    entry = JSON.parse(input);
  } else {
    if (!args.question || !args.answer) {
      console.error("Usage: push-qa.mjs --question '...' --answer '...' [--tags 'a,b'] [--category 'X/Y/Z']");
      process.exit(1);
    }
    entry = {
      question: args.question,
      answer: args.answer,
      tags: args.tags || [],
      categoryPath: args.categoryPath || ["未分類"],
    };
  }

  entry.id = randomUUID();
  entry.timestamp = new Date().toISOString();

  const data = loadData();
  data.entries.push(entry);
  saveData(data);

  console.log(`Added: ${entry.question} (${entry.id})`);
}

main();
