const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const config = require("../src/config");
const { initDb, seedData } = require("../src/db/init");

// Routes
const workOrdersRouter = require("../src/routes/workOrders");
const productsRouter = require("../src/routes/products");
const qualityInspectionsRouter = require("../src/routes/qualityInspections");
const traceabilityRouter = require("../src/routes/traceability");
const devicesRouter = require("../src/routes/devices");
const authRouter = require("../src/routes/auth");
const materialsRouter = require("../src/routes/materials");
const energyRouter = require("../src/routes/energy");
const schedulerRouter = require("../src/routes/scheduler");
const maintenanceRouter = require("../src/routes/maintenance");
const reportRouter = require("../src/routes/report");

const app = express();

// Init DB on first request (cold start)
let dbReady = false;
app.use(async (req, res, next) => {
  if (!dbReady) {
    try {
      await initDb();
      dbReady = true;
    } catch (e) {
      console.error("DB init failed:", e.message);
    }
  }
  next();
});

app.use(cors());
app.use(express.json());

// API routes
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

// Serve built React app
const publicDir = path.join(__dirname, "..", "public");
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir, { maxAge: "1d" }));
  app.get(/^(?!\/api\/).*/, (req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
}

module.exports = app;