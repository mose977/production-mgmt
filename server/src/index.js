const path = require("path");
const fs = require("fs");
const express = require("express");
const http = require("http");
const cors = require("cors");
const config = require("./config");
const { initDb } = require("./db/init");
const { initWsServer } = require("./services/wsService");
const { initMqtt } = require("./services/mqttService");

const workOrdersRouter = require("./routes/workOrders");
const productsRouter = require("./routes/products");
const qualityInspectionsRouter = require("./routes/qualityInspections");
const traceabilityRouter = require("./routes/traceability");
const devicesRouter = require("./routes/devices");
const authRouter = require("./routes/auth");
const materialsRouter = require("./routes/materials");
const energyRouter = require("./routes/energy");
const schedulerRouter = require("./routes/scheduler");
const maintenanceRouter = require("./routes/maintenance");
const reportRouter = require("./routes/report");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/work-orders", workOrdersRouter);
app.use("/api/products", productsRouter);
app.use("/api/quality-inspections", qualityInspectionsRouter);
app.use("/api/traceability", traceabilityRouter);
app.use("/api/devices", devicesRouter);
app.use("/api/materials", materialsRouter);
app.use("/api/energy", energyRouter);
app.use("/api/scheduler", schedulerRouter);
app.use("/api/maintenance", maintenanceRouter);
app.use("/api/reports", reportRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Production: serve built React app and SPA fallback
const publicDir = path.join(__dirname, "..", "public");
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir, { maxAge: "1d" }));
  app.get(/^(?!\/api\/).*/, (req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
  console.log("[STATIC] Serving built frontend from public/");
}

async function start() {
  try {
    await initDb();
    initWsServer(server);
    try { await initMqtt(); } catch (err) { console.warn("[MQTT] non-fatal:", err.message); }
    server.listen(config.port, () => {
      console.log("=".repeat(50));
      console.log("Production Management Platform");
      console.log("API + Static: http://localhost:" + config.port);
      console.log("MQTT Broker:  mqtt://localhost:" + config.mqtt.brokerPort);
      console.log("=".repeat(50));
    });
  } catch (err) {
    console.error("Startup failed:", err);
    process.exit(1);
  }
}

start();