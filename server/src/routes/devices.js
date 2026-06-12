const { Router } = require("express");
const { queryAll, queryOne, execute } = require("../db/connection");
const router = Router();

router.get("/", (req, res) => {
  const devices = queryAll("SELECT device_id, device_name, MAX(timestamp) as last_seen FROM device_data GROUP BY device_id ORDER BY last_seen DESC");
  const enriched = devices.map((d) => {
    const latest = queryAll("SELECT parameter, value, unit, timestamp FROM device_data WHERE device_id = ? ORDER BY id DESC LIMIT 10", [d.device_id]);
    return { ...d, latest_params: latest };
  });
  res.json({ data: enriched });
});

router.get("/history", (req, res) => {
  const { device_id, parameter, from, to, limit } = req.query;
  if (!device_id) return res.status(400).json({ error: "device_id required" });
  let sql = "SELECT * FROM device_data WHERE device_id = ?";
  const params = [device_id];
  if (parameter) { sql += " AND parameter = ?"; params.push(parameter); }
  if (from) { sql += " AND timestamp >= ?"; params.push(from); }
  if (to) { sql += " AND timestamp <= ?"; params.push(to); }
  sql += " ORDER BY timestamp DESC";
  res.json({ data: queryAll(sql, params).slice(0, parseInt(limit) || 200) });
});

router.get("/alerts", (req, res) => {
  const { acknowledged } = req.query;
  let sql = "SELECT * FROM alerts"; const params = [];
  if (acknowledged !== undefined) { sql += " WHERE acknowledged = ?"; params.push(parseInt(acknowledged)); }
  sql += " ORDER BY created_at DESC LIMIT 200";
  res.json({ data: queryAll(sql, params) });
});

router.put("/alerts/:id/acknowledge", (req, res) => {
  execute("UPDATE alerts SET acknowledged = 1 WHERE id = ?", [req.params.id]);
  res.json({ message: "Acknowledged" });
});

router.get("/stats", (req, res) => {
  const t = queryOne("SELECT COUNT(*) as total FROM work_orders");
  const a = queryOne("SELECT COUNT(*) as active FROM work_orders WHERE status IN ('in_progress','paused','quality_check')");
  const c = queryOne("SELECT COUNT(*) as completed FROM work_orders WHERE status IN ('completed','warehouse')");
  const ti = queryOne("SELECT COUNT(*) as total FROM quality_inspections");
  const pi = queryOne("SELECT COUNT(*) as pass FROM quality_inspections WHERE result = 'pass'");
  const fr = ti.total > 0 ? parseFloat(((1 - pi.pass / ti.total) * 100).toFixed(1)) : 0;
  const trend = queryAll("SELECT date(start_time) as day, COUNT(*) as count FROM work_orders WHERE start_time IS NOT NULL AND start_time >= datetime('now','-7 days','localtime') GROUP BY date(start_time) ORDER BY day");
  const sd = queryAll("SELECT status, COUNT(*) as count FROM work_orders GROUP BY status");
  res.json({ data: { totalOrders: t.total, activeOrders: a.active, completedOrders: c.completed, failRate: fr, orderTrend: trend, statusDistribution: sd } });
});

router.get("/oee", (req, res) => {
  const devices = queryAll("SELECT DISTINCT device_id, device_name FROM device_data");
  const oeeData = devices.map((dev) => {
    const temps = queryAll("SELECT value FROM device_data WHERE device_id = ? AND parameter = 'temperature' ORDER BY id DESC LIMIT 200", [dev.device_id]).map(r => r.value);
    const vibs = queryAll("SELECT value FROM device_data WHERE device_id = ? AND parameter = 'vibration' ORDER BY id DESC LIMIT 200", [dev.device_id]).map(r => r.value);
    const speeds = queryAll("SELECT value FROM device_data WHERE device_id = ? AND parameter = 'speed' ORDER BY id DESC LIMIT 200", [dev.device_id]).map(r => r.value);
    let a = 1; if (vibs.length > 0) a = vibs.filter(v => v <= 10).length / vibs.length;
    let p = 0.85; if (speeds.length > 0) { const t = dev.device_id.includes("CNC") ? 1800 : dev.device_id.includes("ASSY") ? 130 : dev.device_id.includes("FURN") ? 0 : 4000; if (t > 0) p = Math.min(speeds.reduce((s, b) => s + Math.min(b / t, 1), 0) / speeds.length, 1); }
    let q = 0.95; if (temps.length > 0) { q = dev.device_id.includes("FURN") ? temps.filter(v => v >= 800 && v <= 900).length / temps.length : temps.filter(v => v >= 20 && v <= 100).length / temps.length; }
    const o = parseFloat((a * p * q * 100).toFixed(1));
    return { device_id: dev.device_id, device_name: dev.device_name, oee: o, availability: parseFloat((a * 100).toFixed(1)), performance: parseFloat((p * 100).toFixed(1)), quality: parseFloat((q * 100).toFixed(1)) };
  });
  oeeData.sort((a, b) => b.oee - a.oee);
  res.json({ data: oeeData });
});

router.get("/anomaly-heatmap", (req, res) => {
  const data = queryAll("SELECT device_id, strftime('%H', created_at) as hour, COUNT(*) as count FROM alerts GROUP BY device_id, strftime('%H', created_at) ORDER BY device_id, hour");
  const devs = [...new Set(data.map(d => d.device_id))];
  const hrs = [...new Set(data.map(d => d.hour))].sort();
  const matrix = devs.map(did => ({ device_id: did, data: hrs.map(h => { const f = data.find(d => d.device_id === did && d.hour === h); return [hrs.indexOf(h), devs.indexOf(did), f ? f.count : 0]; }) }));
  res.json({ data: { devices: devs, hours: hrs, matrix } });
});

router.get("/export", (req, res) => {
  const XLSX = require("xlsx");
  const rows = queryAll("SELECT device_id, device_name, parameter, value, unit, timestamp FROM device_data ORDER BY timestamp DESC LIMIT 10000");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "DeviceData");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=device_data.xlsx");
  res.send(buf);
});

module.exports = router;