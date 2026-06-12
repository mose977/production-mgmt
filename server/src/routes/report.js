const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

router.get("/", (req, res) => {
  const { from, to } = req.query;
  let sql = "SELECT dr.*, wo.order_no FROM daily_reports dr LEFT JOIN work_orders wo ON dr.work_order_id = wo.id WHERE 1=1";
  const params = [];
  if (from) { sql += " AND dr.report_date >= ?"; params.push(from); }
  if (to) { sql += " AND dr.report_date <= ?"; params.push(to); }
  sql += " ORDER BY dr.report_date DESC, dr.shift";
  res.json({ data: queryAll(sql, params) });
});

router.get("/stats", (req, res) => {
  const today = new Date().toISOString().substring(0, 10);
  const t = queryOne("SELECT SUM(actual_qty) as total_actual, SUM(planned_qty) as total_planned, SUM(defect_qty) as total_defect, AVG(efficiency) as avg_efficiency, SUM(downtime) as total_downtime FROM daily_reports WHERE report_date = ?", [today]);
  const w = queryAll("SELECT report_date as day, SUM(actual_qty) as qty, SUM(defect_qty) as defect FROM daily_reports WHERE report_date >= date('now','-7 days') GROUP BY report_date ORDER BY day");
  const b = queryAll("SELECT device_id, SUM(actual_qty) as qty, AVG(efficiency) as efficiency FROM daily_reports WHERE device_id IS NOT NULL AND device_id != '' GROUP BY device_id ORDER BY qty DESC");
  res.json({ data: { today: t || {}, weekly: w || [], byDevice: b || [] } });
});

router.post("/", (req, res) => {
  const { report_date, shift, work_order_id, device_id, planned_qty, actual_qty, defect_qty, efficiency, downtime, operator, remark } = req.body;
  if (!report_date || !shift) return res.status(400).json({ error: "report_date and shift required" });
  if (queryOne("SELECT id FROM daily_reports WHERE report_date = ? AND shift = ? AND work_order_id = ?", [report_date, shift, work_order_id || 0]))
    return res.status(409).json({ error: "Report exists" });
  const id = insert("INSERT INTO daily_reports (report_date,shift,work_order_id,device_id,planned_qty,actual_qty,defect_qty,efficiency,downtime,operator,remark) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    [report_date, shift, work_order_id || null, device_id || null, planned_qty || 0, actual_qty || 0, defect_qty || 0, efficiency || 0, downtime || 0, operator || "", remark || ""]);
  res.status(201).json({ data: { id }, message: "Created" });
});

router.put("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM daily_reports WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "Not found" });
  const f = req.body, u = [], p = [];
  for (const k of ["planned_qty","actual_qty","defect_qty","efficiency","downtime","operator","remark"]) {
    if (f[k] !== undefined) { u.push(k + " = ?"); p.push(f[k]); }
  }
  if (u.length === 0) return res.status(400).json({ error: "No fields" });
  p.push(req.params.id);
  execute("UPDATE daily_reports SET " + u.join(", ") + " WHERE id = ?", p);
  res.json({ message: "Updated" });
});

router.delete("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM daily_reports WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "Not found" });
  execute("DELETE FROM daily_reports WHERE id = ?", [req.params.id]);
  res.json({ message: "Deleted" });
});

module.exports = router;