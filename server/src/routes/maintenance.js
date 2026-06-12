const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

// Maintenance plans
router.get("/plans", (req, res) => {
  const { status } = req.query;
  let sql = "SELECT * FROM maintenance_plans";
  const params = [];
  if (status) { sql += " WHERE status = ?"; params.push(status); }
  sql += " ORDER BY next_date ASC";
  res.json({ data: queryAll(sql, params) });
});

router.post("/plans", (req, res) => {
  const { plan_no, device_id, device_name, maintenance_type, interval_days, last_date, next_date, cost_budget, remark } = req.body;
  if (!plan_no || !device_id) return res.status(400).json({ error: "plan_no and device_id required" });
  const id = insert("INSERT INTO maintenance_plans (plan_no, device_id, device_name, maintenance_type, interval_days, last_date, next_date, cost_budget, remark) VALUES (?,?,?,?,?,?,?,?,?)",
    [plan_no, device_id, device_name || "", maintenance_type || "routine", interval_days || 90, last_date || null, next_date || null, cost_budget || 0, remark || ""]);
  res.status(201).json({ data: { id }, message: "Plan created" });
});

router.put("/plans/:id", (req, res) => {
  const t = queryOne("SELECT * FROM maintenance_plans WHERE id = ?", [req.params.id]);
  if (!t) return res.status(404).json({ error: "Not found" });
  const { device_name, maintenance_type, interval_days, last_date, next_date, status, cost_budget, remark } = req.body;
  const u = [], p = [];
  if (device_name !== undefined) { u.push("device_name = ?"); p.push(device_name); }
  if (maintenance_type !== undefined) { u.push("maintenance_type = ?"); p.push(maintenance_type); }
  if (interval_days !== undefined) { u.push("interval_days = ?"); p.push(interval_days); }
  if (last_date !== undefined) { u.push("last_date = ?"); p.push(last_date); }
  if (next_date !== undefined) { u.push("next_date = ?"); p.push(next_date); }
  if (status !== undefined) { u.push("status = ?"); p.push(status); }
  if (cost_budget !== undefined) { u.push("cost_budget = ?"); p.push(cost_budget); }
  if (remark !== undefined) { u.push("remark = ?"); p.push(remark); }
  if (u.length === 0) return res.status(400).json({ error: "No fields" });
  p.push(req.params.id);
  execute("UPDATE maintenance_plans SET " + u.join(", ") + " WHERE id = ?", p);
  res.json({ message: "Updated" });
});

router.delete("/plans/:id", (req, res) => {
  if (!queryOne("SELECT id FROM maintenance_plans WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "Not found" });
  execute("DELETE FROM maintenance_plans WHERE id = ?", [req.params.id]);
  res.json({ message: "Deleted" });
});

// Maintenance records
router.get("/records", (req, res) => {
  const { device_id, limit } = req.query;
  let sql = "SELECT * FROM maintenance_records";
  const params = [];
  if (device_id) { sql += " WHERE device_id = ?"; params.push(device_id); }
  sql += " ORDER BY created_at DESC";
  res.json({ data: queryAll(sql, params).slice(0, parseInt(limit) || 200) });
});

router.post("/records", (req, res) => {
  const { plan_id, device_id, device_name, maintenance_type, operator, start_time, end_time, cost, description, parts_replaced } = req.body;
  if (!device_id || !operator) return res.status(400).json({ error: "device_id and operator required" });
  const id = insert("INSERT INTO maintenance_records (plan_id, device_id, device_name, maintenance_type, operator, start_time, end_time, cost, description, parts_replaced) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [plan_id || null, device_id, device_name || "", maintenance_type || "routine", operator, start_time || null, end_time || null, cost || 0, description || "", parts_replaced || ""]);
  if (plan_id) {
    execute("UPDATE maintenance_plans SET last_date = date('now','localtime'), next_date = date('now','localtime','+' || interval_days || ' days') WHERE id = ?", [plan_id]);
  }
  res.status(201).json({ data: { id }, message: "Record created" });
});

router.delete("/records/:id", (req, res) => {
  if (!queryOne("SELECT id FROM maintenance_records WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "Not found" });
  execute("DELETE FROM maintenance_records WHERE id = ?", [req.params.id]);
  res.json({ message: "Deleted" });
});

module.exports = router;