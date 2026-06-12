const { getDb, saveDb } = require("./connection");

function createTables() {
  const db = getDb();
  db.run("CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, product_code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, specification TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS work_orders (id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT NOT NULL UNIQUE, product_id INTEGER, product_name TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending', priority TEXT DEFAULT 'normal', start_time TEXT, end_time TEXT, remark TEXT, created_at TEXT DEFAULT '', updated_at TEXT DEFAULT '', FOREIGN KEY (product_id) REFERENCES products(id))");
  db.run("CREATE TABLE IF NOT EXISTS product_instances (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER, work_order_id INTEGER, batch_no TEXT NOT NULL, serial_no TEXT, status TEXT DEFAULT 'production', created_at TEXT DEFAULT '', FOREIGN KEY (product_id) REFERENCES products(id), FOREIGN KEY (work_order_id) REFERENCES work_orders(id))");
  db.run("CREATE TABLE IF NOT EXISTS traceability_records (id INTEGER PRIMARY KEY AUTOINCREMENT, product_instance_id INTEGER NOT NULL, process_name TEXT NOT NULL, operator TEXT, equipment_id TEXT, parameters TEXT, started_at TEXT, ended_at TEXT, created_at TEXT DEFAULT '', FOREIGN KEY (product_instance_id) REFERENCES product_instances(id))");
  db.run("CREATE TABLE IF NOT EXISTS quality_inspections (id INTEGER PRIMARY KEY AUTOINCREMENT, product_instance_id INTEGER, work_order_id INTEGER, inspector TEXT NOT NULL, inspection_type TEXT DEFAULT 'regular', result TEXT NOT NULL CHECK(result IN ('pass','fail')), defect_type TEXT, remark TEXT, inspected_at TEXT DEFAULT '', created_at TEXT DEFAULT '', FOREIGN KEY (product_instance_id) REFERENCES product_instances(id), FOREIGN KEY (work_order_id) REFERENCES work_orders(id))");
  db.run("CREATE TABLE IF NOT EXISTS device_data (id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT NOT NULL, device_name TEXT, parameter TEXT NOT NULL, value REAL NOT NULL, unit TEXT, timestamp TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS alerts (id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT, alert_type TEXT NOT NULL, severity TEXT DEFAULT 'warning', message TEXT, acknowledged INTEGER DEFAULT 0, created_at TEXT DEFAULT '')");
  db.run("CREATE INDEX IF NOT EXISTS idx_wo_status ON work_orders(status)");
  db.run("CREATE INDEX IF NOT EXISTS idx_wo_order_no ON work_orders(order_no)");
  db.run("CREATE INDEX IF NOT EXISTS idx_pi_batch ON product_instances(batch_no)");
  db.run("CREATE INDEX IF NOT EXISTS idx_pi_serial ON product_instances(serial_no)");
  db.run("CREATE INDEX IF NOT EXISTS idx_dd_device ON device_data(device_id)");
  db.run("CREATE INDEX IF NOT EXISTS idx_dd_ts ON device_data(timestamp)");
  db.run("CREATE INDEX IF NOT EXISTS idx_qi_result ON quality_inspections(result)");
  db.run("CREATE TABLE IF NOT EXISTS materials (id INTEGER PRIMARY KEY AUTOINCREMENT, material_code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT, unit TEXT DEFAULT '', safety_stock INTEGER DEFAULT 0, current_stock INTEGER DEFAULT 0, location TEXT, supplier TEXT, price REAL DEFAULT 0, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS material_inbounds (id INTEGER PRIMARY KEY AUTOINCREMENT, material_id INTEGER NOT NULL, quantity INTEGER NOT NULL, operator TEXT, supplier TEXT, batch_no TEXT, remark TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS material_outbounds (id INTEGER PRIMARY KEY AUTOINCREMENT, material_id INTEGER NOT NULL, work_order_id INTEGER, quantity INTEGER NOT NULL, operator TEXT, purpose TEXT, remark TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE INDEX IF NOT EXISTS idx_mat_code ON materials(material_code)");
  db.run("CREATE INDEX IF NOT EXISTS idx_mat_stock ON materials(current_stock)");
  db.run("CREATE TABLE IF NOT EXISTS energy_records (id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT, device_name TEXT, energy_type TEXT NOT NULL, value REAL NOT NULL, unit TEXT, cost REAL DEFAULT 0, period TEXT DEFAULT 'hourly', recorded_at TEXT DEFAULT '')");
  db.run("CREATE INDEX IF NOT EXISTS idx_energy_device ON energy_records(device_id)");
  db.run("CREATE INDEX IF NOT EXISTS idx_energy_type ON energy_records(energy_type)");
  db.run("CREATE INDEX IF NOT EXISTS idx_energy_time ON energy_records(recorded_at)");
  db.run("CREATE TABLE IF NOT EXISTS schedule_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, task_no TEXT NOT NULL UNIQUE, work_order_id INTEGER, device_id TEXT, task_name TEXT NOT NULL, planned_start TEXT, planned_end TEXT, actual_start TEXT, actual_end TEXT, status TEXT DEFAULT 'planned', priority TEXT DEFAULT 'normal', assigned_to TEXT, remark TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS maintenance_plans (id INTEGER PRIMARY KEY AUTOINCREMENT, plan_no TEXT NOT NULL UNIQUE, device_id TEXT NOT NULL, device_name TEXT, maintenance_type TEXT DEFAULT 'routine', interval_days INTEGER DEFAULT 90, last_date TEXT, next_date TEXT, status TEXT DEFAULT 'active', cost_budget REAL DEFAULT 0, remark TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS maintenance_records (id INTEGER PRIMARY KEY AUTOINCREMENT, plan_id INTEGER, device_id TEXT NOT NULL, device_name TEXT, maintenance_type TEXT DEFAULT 'routine', status TEXT DEFAULT 'completed', operator TEXT, start_time TEXT, end_time TEXT, cost REAL DEFAULT 0, description TEXT, parts_replaced TEXT, created_at TEXT DEFAULT '')");
  db.run("CREATE TABLE IF NOT EXISTS daily_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, report_date TEXT NOT NULL, shift TEXT DEFAULT 'day', work_order_id INTEGER, device_id TEXT, planned_qty INTEGER DEFAULT 0, actual_qty INTEGER DEFAULT 0, defect_qty INTEGER DEFAULT 0, efficiency REAL DEFAULT 0, downtime INTEGER DEFAULT 0, operator TEXT, remark TEXT, created_at TEXT DEFAULT '', UNIQUE(report_date, shift, work_order_id))");
  db.run("CREATE INDEX IF NOT EXISTS idx_sched_status ON schedule_tasks(status)");
  db.run("CREATE INDEX IF NOT EXISTS idx_sched_device ON schedule_tasks(device_id)");
  db.run("CREATE INDEX IF NOT EXISTS idx_maint_device ON maintenance_records(device_id)");
  db.run("CREATE INDEX IF NOT EXISTS idx_maint_date ON maintenance_records(created_at)");
  db.run("CREATE INDEX IF NOT EXISTS idx_report_date ON daily_reports(report_date)");
}

module.exports = { createTables };