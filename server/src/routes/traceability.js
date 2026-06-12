const { Router } = require("express");
const { queryAll, queryOne, execute, insert } = require("../db/connection");
const router = Router();

// 追溯搜索
router.get("/search", (req, res) => {
  const { q } = req.query;
  if (!q) return res.json({ data: [] });
  const results = queryAll(
    `SELECT pi.*, p.name as product_name, p.product_code, wo.order_no
     FROM product_instances pi
     LEFT JOIN products p ON pi.product_id = p.id
     LEFT JOIN work_orders wo ON pi.work_order_id = wo.id
     WHERE pi.batch_no LIKE ? OR pi.serial_no LIKE ? OR wo.order_no LIKE ?`,
    [`%${q}%`, `%${q}%`, `%${q}%`]
  );
  res.json({ data: results });
});

// 获取产品实例的追溯时间线
router.get("/:instanceId", (req, res) => {
  const instance = queryOne(
    `SELECT pi.*, p.name as product_name, p.product_code, wo.order_no
     FROM product_instances pi
     LEFT JOIN products p ON pi.product_id = p.id
     LEFT JOIN work_orders wo ON pi.work_order_id = wo.id
     WHERE pi.id = ?`,
    [req.params.instanceId]
  );
  if (!instance) return res.status(404).json({ error: "产品实例不存在" });
  const records = queryAll(
    "SELECT * FROM traceability_records WHERE product_instance_id = ? ORDER BY started_at ASC",
    [req.params.instanceId]
  );
  res.json({ data: { instance, records } });
});

// 添加追溯记录
router.post("/", (req, res) => {
  const { product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at } = req.body;
  if (!product_instance_id || !process_name) return res.status(400).json({ error: "产品实例ID和工序名称不能为空" });
  const id = insert(
    `INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)`,
    [product_instance_id, process_name, operator || "", equipment_id || "", parameters || "{}", started_at || null, ended_at || null]
  );
  res.status(201).json({ data: { id }, message: "追溯记录已添加" });
});

module.exports = router;
