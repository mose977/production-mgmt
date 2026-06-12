const { getDb, saveDb, queryAll, queryOne, execute, insert } = require("./connection");
const schema = require("./schema");

function createTables() {
  schema.createTables();
}

function seedData() {
  const existing = queryAll("SELECT COUNT(*) as cnt FROM products");
  if (existing[0].cnt > 0) return;

  const p1 = insert("INSERT INTO products (product_code, name, specification) VALUES (?,?,?)", ["P001", "Bearing Ring A", "45# Steel OD80mm"]);
  const p2 = insert("INSERT INTO products (product_code, name, specification) VALUES (?,?,?)", ["P002", "Gear Shaft B", "20CrMnTi Module3"]);
  const p3 = insert("INSERT INTO products (product_code, name, specification) VALUES (?,?,?)", ["P003", "Flange C", "Q235 DN100"]);

  const wo1 = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, start_time, remark) VALUES (?,?,?,?,?,?,?,?)", ["WO202606001", p1, "Bearing Ring A", 500, "completed", "high", "2026-06-01 08:00", "Urgent"]);
  const wo2 = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, start_time, remark) VALUES (?,?,?,?,?,?,?,?)", ["WO202606002", p2, "Gear Shaft B", 200, "in_progress", "normal", "2026-06-05 08:00", ""]);
  const wo3 = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, remark) VALUES (?,?,?,?,?,?,?)", ["WO202606003", p3, "Flange C", 1000, "pending", "low", "Routine"]);
  const wo4 = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, start_time, remark) VALUES (?,?,?,?,?,?,?,?)", ["WO202606004", p1, "Bearing Ring A", 300, "quality_check", "normal", "2026-06-08 10:00", ""]);
  const wo5 = insert("INSERT INTO work_orders (order_no, product_id, product_name, quantity, status, priority, remark) VALUES (?,?,?,?,?,?,?)", ["WO202606005", p2, "Gear Shaft B", 150, "pending", "urgent", "Rush order"]);

  insert("INSERT INTO product_instances (product_id, work_order_id, batch_no, serial_no, status) VALUES (?,?,?,?,?)", [p1, wo1, "B202606001-01", "SN001-A01", "warehouse"]);
  insert("INSERT INTO product_instances (product_id, work_order_id, batch_no, serial_no, status) VALUES (?,?,?,?,?)", [p1, wo1, "B202606001-01", "SN001-A02", "warehouse"]);
  insert("INSERT INTO product_instances (product_id, work_order_id, batch_no, serial_no, status) VALUES (?,?,?,?,?)", [p2, wo2, "B202606002-01", "SN002-B01", "production"]);
  insert("INSERT INTO product_instances (product_id, work_order_id, batch_no, serial_no, status) VALUES (?,?,?,?,?)", [p1, wo4, "B202606004-01", "SN004-A01", "quality_check"]);

  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Raw Material", "Zhang San", "WH-01", '{"batch":"MAT-202606-001","supplier":"AnSteel"}', "2026-06-01 09:00", "2026-06-01 09:30"]);
  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Turning", "Li Si", "CNC-03", '{"speed":1200,"feed":0.15,"depth":2.0}', "2026-06-01 10:00", "2026-06-01 11:30"]);
  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Heat Treat", "Wang Wu", "FURN-02", '{"temp":850,"duration":120}', "2026-06-01 13:00", "2026-06-01 15:00"]);
  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Grinding", "Li Si", "GRIND-01", '{"roughness":"Ra0.8","tolerance":"0.005"}', "2026-06-02 09:00", "2026-06-02 10:30"]);
  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Inspection", "Zhao Liu", "CMM-01", '{"method":"CMM","dimension":"PASS"}', "2026-06-02 11:00", "2026-06-02 11:45"]);
  insert("INSERT INTO traceability_records (product_instance_id, process_name, operator, equipment_id, parameters, started_at, ended_at) VALUES (?,?,?,?,?,?,?)", [1, "Warehouse In", "Zhang San", "WH-02", '{"location":"A-03-12","qty":1}', "2026-06-02 14:00", "2026-06-02 14:15"]);

  insert("INSERT INTO quality_inspections (product_instance_id, work_order_id, inspector, inspection_type, result, defect_type, remark) VALUES (?,?,?,?,?,?,?)", [1, wo1, "Zhao Liu", "final", "pass", null, "Dim OK"]);
  insert("INSERT INTO quality_inspections (product_instance_id, work_order_id, inspector, inspection_type, result, defect_type, remark) VALUES (?,?,?,?,?,?,?)", [2, wo1, "Zhao Liu", "final", "pass", null, "Appearance OK"]);
  insert("INSERT INTO quality_inspections (product_instance_id, work_order_id, inspector, inspection_type, result, defect_type, remark) VALUES (?,?,?,?,?,?,?)", [4, wo4, "Qian Qi", "regular", "fail", "Size overshoot", "OD+0.02mm, rework needed"]);

  const now = new Date();
  for (let i = 60; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 60000);
    const ts = t.toISOString().replace("T", " ").substring(0, 19);
    insert("INSERT INTO device_data (device_id, device_name, parameter, value, unit, timestamp) VALUES (?,?,?,?,?,?)", ["CNC-001", "CNC Lathe 1", "temperature", 45 + Math.sin(i * 0.3) * 5 + (Math.random() - 0.5) * 2, "degC", ts]);
    insert("INSERT INTO device_data (device_id, device_name, parameter, value, unit, timestamp) VALUES (?,?,?,?,?,?)", ["CNC-001", "CNC Lathe 1", "vibration", 2.5 + Math.sin(i * 0.5) * 0.8 + (Math.random() - 0.5) * 0.3, "mm/s", ts]);
    insert("INSERT INTO device_data (device_id, device_name, parameter, value, unit, timestamp) VALUES (?,?,?,?,?,?)", ["FURN-001", "Heat Treat Furnace", "temperature", 850 + Math.sin(i * 0.1) * 20 + (Math.random() - 0.5) * 5, "degC", ts]);
  }

  console.log("[DB] Core seed data done");

  // Materials seed
  const matCheck = queryAll("SELECT COUNT(*) AS cnt FROM materials");
  if (matCheck[0].cnt === 0) {
    const mat1 = insert("INSERT INTO materials (material_code,name,category,unit,safety_stock,current_stock,location,supplier,price) VALUES (?,?,?,?,?,?,?,?,?)", ["M001","45# Steel Bar","Steel","kg",500,1200,"A-01-01","AnSteel",12.5]);
    const mat2 = insert("INSERT INTO materials (material_code,name,category,unit,safety_stock,current_stock,location,supplier,price) VALUES (?,?,?,?,?,?,?,?,?)", ["M002","20CrMnTi Bar","Steel","kg",300,450,"A-01-02","BaoSteel",18.0]);
    const mat3 = insert("INSERT INTO materials (material_code,name,category,unit,safety_stock,current_stock,location,supplier,price) VALUES (?,?,?,?,?,?,?,?,?)", ["M003","Cutting Fluid","Auxiliary","L",200,380,"B-02-01","Sinopec Lube",35.0]);
    const mat4 = insert("INSERT INTO materials (material_code,name,category,unit,safety_stock,current_stock,location,supplier,price) VALUES (?,?,?,?,?,?,?,?,?)", ["M004","Bearing Balls","Parts","pcs",1000,2500,"C-03-01","ZWZ Group",2.5]);
    const mat5 = insert("INSERT INTO materials (material_code,name,category,unit,safety_stock,current_stock,location,supplier,price) VALUES (?,?,?,?,?,?,?,?,?)", ["M005","Seal Ring","Parts","pcs",500,180,"C-03-02","GZ Rubber",1.2]);
    insert("INSERT INTO material_inbounds (material_id,quantity,operator,supplier,batch_no,remark) VALUES (?,?,?,?,?,?)",[mat1,2000,"Li Qiang","AnSteel","B20260601","Monthly bulk"]);
    insert("INSERT INTO material_inbounds (material_id,quantity,operator,supplier,batch_no,remark) VALUES (?,?,?,?,?,?)",[mat2,800,"Li Qiang","BaoSteel","B20260602",""]);
    insert("INSERT INTO material_inbounds (material_id,quantity,operator,supplier,batch_no,remark) VALUES (?,?,?,?,?,?)",[mat3,500,"Li Qiang","Sinopec Lube","B20260601",""]);
    insert("INSERT INTO material_inbounds (material_id,quantity,operator,supplier,batch_no,remark) VALUES (?,?,?,?,?,?)",[mat4,3000,"Wang Fang","ZWZ Group","B20260603","Quarterly"]);
    insert("INSERT INTO material_inbounds (material_id,quantity,operator,supplier,batch_no,remark) VALUES (?,?,?,?,?,?)",[mat5,1000,"Wang Fang","GZ Rubber","B20260603",""]);
    insert("INSERT INTO material_outbounds (material_id,work_order_id,quantity,operator,purpose) VALUES (?,?,?,?,?)",[mat1,1,800,"Zhang Gong","WO202606001 production"]);
    insert("INSERT INTO material_outbounds (material_id,work_order_id,quantity,operator,purpose) VALUES (?,?,?,?,?)",[mat2,2,350,"Zhang Gong","WO202606002 production"]);
    insert("INSERT INTO material_outbounds (material_id,work_order_id,quantity,operator,purpose) VALUES (?,?,?,?,?)",[mat3,1,120,"Zhang Gong","Daily use"]);
    insert("INSERT INTO material_outbounds (material_id,work_order_id,quantity,operator,purpose) VALUES (?,?,?,?,?)",[mat4,1,500,"Zhang Gong","WO202606001 assembly"]);
    insert("INSERT INTO material_outbounds (material_id,work_order_id,quantity,operator,purpose) VALUES (?,?,?,?,?)",[mat5,2,820,"Zhao Gong","Maintenance"]);
    console.log("[DB] Material seed data done");
  }

  // Energy seed
  const enCheck = queryAll("SELECT COUNT(*) AS cnt FROM energy_records");
  if (enCheck[0].cnt === 0) {
    const devs = [["CNC-001","CNC Lathe 1"],["CNC-002","CNC Lathe 2"],["FURN-001","Heat Treat Furnace"],["ASSY-001","Assembly Line 1"],["CMM-001","CMM Machine"]];
    const baseTime = Date.now();
    for (let i = 168; i >= 0; i--) {
      const t = new Date(baseTime - i * 3600000);
      const ts = t.toISOString().replace("T", " ").substring(0, 19);
      for (let j = 0; j < devs.length; j++) {
        const did = devs[j][0];
        const dname = devs[j][1];
        const bp = did.includes("FURN") ? 25 : did.includes("CNC") ? 12 : did.includes("ASSY") ? 6 : 3;
        const pwr = parseFloat((bp + (Math.random() - 0.5) * bp * 0.4).toFixed(2));
        insert("INSERT INTO energy_records (device_id,device_name,energy_type,value,unit,cost,period,recorded_at) VALUES (?,?,?,?,?,?,?,?)", [did, dname, "power", pwr, "kWh", parseFloat((pwr * 0.85).toFixed(2)), "hourly", ts]);
      }
    }
    console.log("[DB] Energy seed data done (7d x 5dev)");
  }

  saveDb();
  console.log("[DB] All seed data inserted");
}

async function initDb() {
  const { loadDb } = require("./connection");
  await loadDb();
  createTables();
  seedData();
  console.log("[DB] Init complete");
}

module.exports = { initDb };