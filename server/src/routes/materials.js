const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

// 物料列表
router.get("/", (req, res) => {
  const { category, low } = req.query;
  let sql = "SELECT * FROM materials WHERE 1=1";
  const params = [];
  if (category) { sql += " AND category = ?"; params.push(category); }
  if (low === "1") { sql += " AND current_stock <= safety_stock"; }
  sql += " ORDER BY current_stock ASC, name";
  res.json({ data: queryAll(sql, params) });
});

// 单个物料
router.get("/:id", (req, res) => {
  const m = queryOne("SELECT * FROM materials WHERE id = ?", [req.params.id]);
  if (!m) return res.status(404).json({ error: "物料不存在" });
  res.json({ data: m });
});

// 创建物料
router.post("/", (req, res) => {
  const { material_code, name, category, unit, safety_stock, current_stock, location, supplier, price } = req.body;
  if (!material_code || !name) return res.status(400).json({ error: "物料编码和名称不能为空" });
  const id = insert(
    "INSERT INTO materials (material_code, name, category, unit, safety_stock, current_stock, location, supplier, price) VALUES (?,?,?,?,?,?,?,?,?)",
    [material_code, name, category || "", unit || "", safety_stock || 0, current_stock || 0, location || "", supplier || "", price || 0]
  );
  res.status(201).json({ data: { id }, message: "物料创建成功" });
});

// 更新物料
router.put("/:id", (req, res) => {
  const existing = queryOne("SELECT * FROM materials WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "物料不存在" });
  const { name, category, unit, safety_stock, location, supplier, price } = req.body;
  execute("UPDATE materials SET name=?, category=?, unit=?, safety_stock=?, location=?, supplier=?, price=? WHERE id=?",
    [name ?? existing.name, category ?? existing.category, unit ?? existing.unit, safety_stock ?? existing.safety_stock, location ?? existing.location, supplier ?? existing.supplier, price ?? existing.price, req.params.id]);
  res.json({ message: "更新成功" });
});

// 删除物料
router.delete("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM materials WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "物料不存在" });
  execute("DELETE FROM materials WHERE id = ?", [req.params.id]);
  res.json({ message: "已删除" });
});

// 入库
router.post("/inbound", (req, res) => {
  const { material_id, quantity, operator, supplier, batch_no, remark } = req.body;
  if (!material_id || !quantity || quantity <= 0) return res.status(400).json({ error: "物料和数量必填" });
  const material = queryOne("SELECT * FROM materials WHERE id = ?", [material_id]);
  if (!material) return res.status(404).json({ error: "物料不存在" });
  insert("INSERT INTO material_inbounds (material_id, quantity, operator, supplier, batch_no, remark) VALUES (?,?,?,?,?,?)",
    [material_id, quantity, operator || "", supplier || "", batch_no || "", remark || ""]);
  execute("UPDATE materials SET current_stock = current_stock + ? WHERE id = ?", [quantity, material_id]);
  res.status(201).json({ message: `入库成功，${material.name} 库存 +${quantity}` });
});

// 出库
router.post("/outbound", (req, res) => {
  const { material_id, work_order_id, quantity, operator, purpose, remark } = req.body;
  if (!material_id || !quantity || quantity <= 0) return res.status(400).json({ error: "物料和数量必填" });
  const material = queryOne("SELECT * FROM materials WHERE id = ?", [material_id]);
  if (!material) return res.status(404).json({ error: "物料不存在" });
  if (material.current_stock < quantity) return res.status(400).json({ error: "库存不足" });
  insert("INSERT INTO material_outbounds (material_id, work_order_id, quantity, operator, purpose, remark) VALUES (?,?,?,?,?,?)",
    [material_id, work_order_id || null, quantity, operator || "", purpose || "", remark || ""]);
  execute("UPDATE materials SET current_stock = current_stock - ? WHERE id = ?", [quantity, material_id]);
  res.status(201).json({ message: `出库成功，${material.name} 库存 -${quantity}` });
});

// 入库记录
router.get("/inbounds/list", (req, res) => {
  const data = queryAll(
    "SELECT mi.*, m.name as material_name, m.material_code FROM material_inbounds mi LEFT JOIN materials m ON mi.material_id = m.id ORDER BY mi.created_at DESC LIMIT 200"
  );
  res.json({ data });
});

// 出库记录
router.get("/outbounds/list", (req, res) => {
  const data = queryAll(
    "SELECT mo.*, m.name as material_name, m.material_code FROM material_outbounds mo LEFT JOIN materials m ON mo.material_id = m.id ORDER BY mo.created_at DESC LIMIT 200"
  );
  res.json({ data });
});

// 库存总览统计
router.get("/stats/summary", (req, res) => {
  const totalTypes = queryOne("SELECT COUNT(*) as cnt FROM materials");
  const totalStock = queryOne("SELECT SUM(current_stock) as total FROM materials");
  const lowStock = queryOne("SELECT COUNT(*) as cnt FROM materials WHERE current_stock <= safety_stock AND safety_stock > 0");
  const totalValue = queryOne("SELECT SUM(current_stock * price) as total FROM materials WHERE price > 0");
  const categories = queryAll("SELECT category, COUNT(*) as cnt FROM materials WHERE category != '' GROUP BY category");
  res.json({
    data: {
      totalTypes: totalTypes.cnt,
      totalStock: totalStock.total || 0,
      lowStockCount: lowStock.cnt,
      totalValue: (totalValue.total || 0).toFixed(2),
      categories,
    },
  });
});

module.exports = router;