const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");
const config = require("../config");

let db = null;

// 保存数据库到文件
function saveDb() {
  if (!db) return;
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(config.dbPath, buffer);
}

// 加载数据库
async function loadDb() {
  const SQL = await initSqlJs();
  if (fs.existsSync(config.dbPath)) {
    const fileBuffer = fs.readFileSync(config.dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  db.run("PRAGMA foreign_keys = ON");
  return db;
}

function getDb() {
  if (!db) throw new Error("数据库尚未初始化");
  return db;
}

// 查询辅助: 返回对象数组
function queryAll(sql, params = []) {
  const stmt = getDb().prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

// 查询单条
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

// 执行写操作 (INSERT/UPDATE/DELETE)
function execute(sql, params = []) {
  const d = getDb();
  d.run(sql, params);
  saveDb();
  return { changes: d.getRowsModified() };
}

// 执行 INSERT 返回 lastID
function insert(sql, params = []) {
  const d = getDb();
  d.run(sql, params);
  saveDb();
  // sql.js exports getInsertId as a method
  const stmt = d.prepare("SELECT last_insert_rowid() as id");
  stmt.step();
  const result = stmt.getAsObject();
  stmt.free();
  return result.id;
}

module.exports = { loadDb, getDb, saveDb, queryAll, queryOne, execute, insert };
