const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

// 产品列表
router.get("/", (req, res) => {
  const { keyword } = req.query;
  let sql = "SELECT * FROM products";
  const params = [];
  if (keyword) {
    sql += " WHERE product_code LIKE ? OR name LIKE ?";
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  sql += " ORDER BY created_at DESC";
  res.json({ data: queryAll(sql, params) });
});

router.get("/:id", (req, res) => {
  const p = queryOne("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (!p) return res.status(404).json({ error: "产品不存在" });
  res.json({ data: p });
});

router.post("/", (req, res) => {
  const { product_code, name, specification } = req.body;
  if (!product_code || !name) return res.status(400).json({ error: "产品编码和名称不能为空" });
  const id = insert("INSERT INTO products (product_code, name, specification) VALUES (?,?,?)",
    [product_code, name, specification || ""]);
  res.status(201).json({ data: { id }, message: "产品创建成功" });
});

router.put("/:id", (req, res) => {
  const { name, specification } = req.body;
  const existing = queryOne("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "产品不存在" });
  execute("UPDATE products SET name = ?, specification = ? WHERE id = ?",
    [name || existing.name, specification !== undefined ? specification : existing.specification, req.params.id]);
  res.json({ message: "产品更新成功" });
});

router.delete("/:id", (req, res) => {
  const existing = queryOne("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "产品不存在" });
  execute("DELETE FROM products WHERE id = ?", [req.params.id]);
  res.json({ message: "产品已删除" });
});

module.exports = router;
