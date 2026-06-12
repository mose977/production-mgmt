const { Router } = require("express");
const { queryAll, queryOne } = require("../db/connection");
const router = Router();

// 能耗概览
router.get("/summary", (req, res) => {
  const today = new Date().toISOString().substring(0, 10);
  const todayTotal = queryOne("SELECT SUM(cost) as cost, SUM(value) as value FROM energy_records WHERE date(recorded_at) = ? AND energy_type = 'power'", [today]);
  const monthly = queryAll("SELECT date(recorded_at) as day, SUM(value) as value, SUM(cost) as cost FROM energy_records WHERE energy_type = 'power' AND recorded_at >= date('now','-7 days') GROUP BY date(recorded_at) ORDER BY day");
  const byDevice = queryAll("SELECT device_name, device_id, SUM(value) as value, SUM(cost) as cost FROM energy_records WHERE energy_type = 'power' GROUP BY device_id ORDER BY value DESC");
  const byType = queryAll("SELECT energy_type, SUM(value) as value, SUM(cost) as cost, MAX(unit) as unit FROM energy_records GROUP BY energy_type");

  res.json({
    data: {
      todayCost: (todayTotal.cost || 0).toFixed(2),
      todayUsage: (todayTotal.value || 0).toFixed(1),
      monthly,
      byDevice,
      byType,
    },
  });
});

// 能耗历史
router.get("/", (req, res) => {
  const { device_id, energy_type, limit } = req.query;
  let sql = "SELECT * FROM energy_records WHERE 1=1";
  const params = [];
  if (device_id) { sql += " AND device_id = ?"; params.push(device_id); }
  if (energy_type) { sql += " AND energy_type = ?"; params.push(energy_type); }
  sql += " ORDER BY recorded_at DESC";
  res.json({ data: queryAll(sql, params).slice(0, parseInt(limit) || 500) });
});

// 设备能耗排名
router.get("/ranking", (req, res) => {
  const data = queryAll(
    "SELECT device_name, device_id, SUM(value) as total_value, SUM(cost) as total_cost, MAX(unit) as unit FROM energy_records WHERE energy_type = 'power' GROUP BY device_id ORDER BY total_value DESC"
  );
  res.json({ data });
});

module.exports = router;