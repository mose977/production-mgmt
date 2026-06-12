const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

router.get("/", (req, res) => {
  const { status, device_id } = req.query;
  let sql = "SELECT st.*, wo.order_no FROM schedule_tasks st LEFT JOIN work_orders wo ON st.work_order_id = wo.id WHERE 1=1";
  const params = [];
  if (status) { sql += " AND st.status = ?"; params.push(status); }
  if (device_id) { sql += " AND st.device_id = ?"; params.push(device_id); }
  sql += " ORDER BY st.planned_start ASC";
  res.json({ data: queryAll(sql, params) });
});

router.get("/:id", (req, res) => {
  const t = queryOne("SELECT * FROM schedule_tasks WHERE id = ?", [req.params.id]);
  if (!t) return res.status(404).json({ error: "Task not found" });
  res.json({ data: t });
});

router.post("/", (req, res) => {
  const { task_no, work_order_id, device_id, task_name, planned_start, planned_end, priority, assigned_to, remark } = req.body;
  if (!task_no || !task_name) return res.status(400).json({ error: "task_no and task_name required" });
  const id = insert(
    "INSERT INTO schedule_tasks (task_no, work_order_id, device_id, task_name, planned_start, planned_end, priority, assigned_to, remark) VALUES (?,?,?,?,?,?,?,?,?)",
    [task_no, work_order_id || null, device_id || null, task_name, planned_start || null, planned_end || null, priority || "normal", assigned_to || "", remark || ""]
  );
  res.status(201).json({ data: { id }, message: "Created" });
});

router.put("/:id", (req, res) => {
  const t = queryOne("SELECT * FROM schedule_tasks WHERE id = ?", [req.params.id]);
  if (!t) return res.status(404).json({ error: "Not found" });
  const { task_name, device_id, planned_start, planned_end, actual_start, actual_end, status, priority, assigned_to, remark } = req.body;
  const u = [], p = [];
  if (task_name !== undefined) { u.push("task_name = ?"); p.push(task_name); }
  if (device_id !== undefined) { u.push("device_id = ?"); p.push(device_id); }
  if (planned_start !== undefined) { u.push("planned_start = ?"); p.push(planned_start); }
  if (planned_end !== undefined) { u.push("planned_end = ?"); p.push(planned_end); }
  if (actual_start !== undefined) { u.push("actual_start = ?"); p.push(actual_start); }
  if (actual_end !== undefined) { u.push("actual_end = ?"); p.push(actual_end); }
  if (status !== undefined) { u.push("status = ?"); p.push(status); if (status === "in_progress" && !t.actual_start) { u.push("actual_start = datetime('now','localtime')"); } if (status === "completed" && !t.actual_end) { u.push("actual_end = datetime('now','localtime')"); } }
  if (priority !== undefined) { u.push("priority = ?"); p.push(priority); }
  if (assigned_to !== undefined) { u.push("assigned_to = ?"); p.push(assigned_to); }
  if (remark !== undefined) { u.push("remark = ?"); p.push(remark); }
  if (u.length === 0) return res.status(400).json({ error: "No fields to update" });
  p.push(req.params.id);
  execute("UPDATE schedule_tasks SET " + u.join(", ") + " WHERE id = ?", p);
  res.json({ message: "Updated" });
});

router.delete("/:id", (req, res) => {
  if (!queryOne("SELECT id FROM schedule_tasks WHERE id = ?", [req.params.id])) return res.status(404).json({ error: "Not found" });
  execute("DELETE FROM schedule_tasks WHERE id = ?", [req.params.id]);
  res.json({ message: "Deleted" });
});

module.exports = router;