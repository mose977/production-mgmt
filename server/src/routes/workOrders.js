const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

const STATUS_FLOW = {
  pending: ["in_progress", "cancelled"], in_progress: ["completed", "paused"],
  paused: ["in_progress", "cancelled"], completed: ["quality_check"],
  quality_check: ["warehouse", "rework"], rework: ["in_progress"],
  warehouse: [], cancelled: [],
};

// --- Static routes must come BEFORE /:id ---
router.get("/export", (req, res) => {
  const XLSX = require("xlsx");
  const { status, keyword } = req.query;
  let sql = "SELECT * FROM work_orders"; const params = [], conditions = [];
  if (status) { conditions.push("status = ?"); params.push(status); }
  if (keyword) { conditions.push("(order_no LIKE ? OR product_name LIKE ?)"); params.push("%" + keyword + "%", "%" + keyword + "%"); }
  if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
  sql += " ORDER BY created_at DESC";
  const rows = queryAll(sql, params);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "工单");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=work_orders.xlsx");
  res.send(buf);
});

router.get("/", (req, res) => {
  const { status, keyword } = req.query;
  let sql = "SELECT * FROM work_orders"; const params = [], conditions = [];
  if (status) { conditions.push("status = ?"); params.push(status); }
  if (keyword) { conditions.push("(order_no LIKE ? OR product_name LIKE ?)"); params.push("%" + keyword + "%", "%" + keyword + "%"); }
  if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
  sql += " ORDER BY created_at DESC";
  res.json({ data: queryAll(sql, params) });
});

router.post("/", (req, res) => {
  const { order_no, product_id, product_name, quantity, priority, remark } = req.body;
  if (!order_no || !product_name) return res.status(400).json({ error: "工单号和产品名不能为空" });
  const id = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, remark) VALUES (?,?,?,?,?,?,?)", [order_no, product_id || null, product_name, quantity || 0, "pending", priority || "normal", remark || ""]);
  res.status(201).json({ data: { id }, message: "创建成功" });
});

router.get("/:id", (req, res) => {
  const order = queryOne("SELECT * FROM work_orders WHERE id = ?", [req.params.id]);
  if (!order) return res.status(404).json({ error: "工单不存在" });
  res.json({ data: order });
});

router.put("/:id", (req, res) => {
  const existing = queryOne("SELECT * FROM work_orders WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "工单不存在" });
  const { product_id, product_name, quantity, priority, remark, status } = req.body;
  const updates = [], params = [];
  if (product_id !== undefined) { updates.push("product_id = ?"); params.push(product_id); }
  if (product_name !== undefined) { updates.push("product_name = ?"); params.push(product_name); }
  if (quantity !== undefined) { updates.push("quantity = ?"); params.push(quantity); }
  if (priority !== undefined) { updates.push("priority = ?"); params.push(priority); }
  if (remark !== undefined) { updates.push("remark = ?"); params.push(remark); }
  if (status !== undefined) {
    if (!(STATUS_FLOW[existing.status] || []).includes(status)) return res.status(400).json({ error: "状态转换不允许" });
    updates.push("status = ?"); params.push(status);
    if (status === "in_progress" && !existing.start_time) updates.push("start_time = datetime('now','localtime')");
    if (status === "completed" || status === "warehouse") updates.push("end_time = datetime('now','localtime')");
  }
  if (updates.length === 0) return res.status(400).json({ error: "无更新字段" });
  updates.push("updated_at = datetime('now','localtime')");
  params.push(req.params.id);
  execute("UPDATE work_orders SET " + updates.join(", ") + " WHERE id = ?", params);
  res.json({ message: "更新成功" });
});

router.delete("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM work_orders WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "工单不存在" });
  execute("DELETE FROM work_orders WHERE id = ?", [req.params.id]);
  res.json({ message: "已删除" });
});

router.get("/:id/instances", (req, res) => {
  res.json({ data: queryAll("SELECT * FROM product_instances WHERE work_order_id = ?", [req.params.id]) });
});

router.get("/:id/inspections", (req, res) => {
  res.json({ data: queryAll("SELECT * FROM quality_inspections WHERE work_order_id = ? ORDER BY created_at DESC", [req.params.id]) });
});

module.exports = router;