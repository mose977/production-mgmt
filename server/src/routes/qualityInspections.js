const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

router.get("/stats", (req, res) => {
  const total = queryOne("SELECT COUNT(*) as total FROM quality_inspections");
  const pass = queryOne("SELECT COUNT(*) as pass FROM quality_inspections WHERE result = 'pass'");
  const fail = queryOne("SELECT COUNT(*) as fail FROM quality_inspections WHERE result = 'fail'");
  const passRate = total.total > 0 ? parseFloat(((pass.pass / total.total) * 100).toFixed(1)) : 0;
  const defects = queryAll("SELECT defect_type, COUNT(*) as count FROM quality_inspections WHERE defect_type IS NOT NULL AND defect_type != '' GROUP BY defect_type ORDER BY count DESC");
  res.json({ data: { total: total.total, pass: pass.pass, fail: fail.fail, passRate, defects } });
});

router.get("/export", (req, res) => {
  const XLSX = require("xlsx");
  const { result } = req.query;
  let sql = "SELECT qi.*, pi.batch_no, wo.order_no FROM quality_inspections qi LEFT JOIN product_instances pi ON qi.product_instance_id = pi.id LEFT JOIN work_orders wo ON qi.work_order_id = wo.id WHERE 1=1";
  const params = [];
  if (result) { sql += " AND qi.result = ?"; params.push(result); }
  const rows = queryAll(sql + " ORDER BY qi.created_at DESC", params);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "质检记录");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=quality_inspections.xlsx");
  res.send(buf);
});

router.get("/", (req, res) => {
  const { result, work_order_id } = req.query;
  let sql = "SELECT qi.*, pi.batch_no, pi.serial_no, wo.order_no FROM quality_inspections qi LEFT JOIN product_instances pi ON qi.product_instance_id = pi.id LEFT JOIN work_orders wo ON qi.work_order_id = wo.id WHERE 1=1";
  const params = [];
  if (result) { sql += " AND qi.result = ?"; params.push(result); }
  if (work_order_id) { sql += " AND qi.work_order_id = ?"; params.push(work_order_id); }
  sql += " ORDER BY qi.created_at DESC";
  res.json({ data: queryAll(sql, params) });
});

router.post("/", (req, res) => {
  const { product_instance_id, work_order_id, inspector, inspection_type, result, defect_type, remark } = req.body;
  if (!inspector || !result) return res.status(400).json({ error: "质检员和结果不能为空" });
  if (!["pass", "fail"].includes(result)) return res.status(400).json({ error: "结果只能为 pass 或 fail" });
  const id = insert("INSERT INTO quality_inspections (product_instance_id, work_order_id, inspector, inspection_type, result, defect_type, remark) VALUES (?,?,?,?,?,?,?)", [product_instance_id || null, work_order_id || null, inspector, inspection_type || "regular", result, defect_type || null, remark || ""]);
  res.status(201).json({ data: { id }, message: "创建成功" });
});

router.get("/:id", (req, res) => {
  const qi = queryOne("SELECT * FROM quality_inspections WHERE id = ?", [req.params.id]);
  if (!qi) return res.status(404).json({ error: "记录不存在" });
  res.json({ data: qi });
});

router.put("/:id", (req, res) => {
  const existing = queryOne("SELECT * FROM quality_inspections WHERE id = ?", [req.params.id]);
  if (!existing) return res.status(404).json({ error: "记录不存在" });
  const { result, defect_type, remark } = req.body;
  execute("UPDATE quality_inspections SET result = ?, defect_type = ?, remark = ? WHERE id = ?", [result || existing.result, defect_type !== undefined ? defect_type : existing.defect_type, remark !== undefined ? remark : existing.remark, req.params.id]);
  res.json({ message: "已更新" });
});

router.delete("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM quality_inspections WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "记录不存在" });
  execute("DELETE FROM quality_inspections WHERE id = ?", [req.params.id]);
  res.json({ message: "已删除" });
});

module.exports = router;