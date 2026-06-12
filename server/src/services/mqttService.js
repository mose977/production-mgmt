const aedes = require("aedes")();
const net = require("net");
const mqtt = require("mqtt");
const config = require("../config");
const { insert, getDb } = require("../db/connection");
const { broadcast } = require("./wsService");

let brokerServer = null;
let mqttClient = null;

function startBroker() {
  return new Promise((resolve, reject) => {
    brokerServer = net.createServer(aedes.handle);
    brokerServer.listen(config.mqtt.brokerPort, "127.0.0.1", () => {
      console.log("[MQTT] Broker started on " + config.mqtt.brokerPort);
      resolve();
    });
    brokerServer.on("error", (err) => {
      if (err.code === "EADDRINUSE") { console.warn("[MQTT] port " + config.mqtt.brokerPort + " in use, skip"); resolve(); }
      else reject(err);
    });
  });
}

function connectMqtt() {
  mqttClient = mqtt.connect("mqtt://127.0.0.1:" + config.mqtt.brokerPort, {
    clientId: "srv-" + Math.random().toString(36).substring(2, 8), clean: true, connectTimeout: 5000,
  });
  mqttClient.on("connect", () => {
    console.log("[MQTT] connected");
    mqttClient.subscribe(config.mqtt.topic, (err) => {
      if (err) console.error("[MQTT] sub fail:", err.message);
      else console.log("[MQTT] sub:", config.mqtt.topic);
    });
  });
  mqttClient.on("message", (topic, payload) => {
    try {
      const data = JSON.parse(payload.toString());
      if (data.energy_type) handleEnergyData(topic, data);
      else handleDeviceData(topic, data);
    } catch (e) { console.warn("[MQTT] parse fail:", e.message); }
  });
  mqttClient.on("error", (err) => console.error("[MQTT] err:", err.message));
}

function handleDeviceData(topic, data) {
  const { device_id, device_name, parameter, value, unit } = data;
  if (!device_id || !parameter || value === undefined) return;
  insert("INSERT INTO device_data (device_id, device_name, parameter, value, unit) VALUES (?,?,?,?,?)",
    [device_id, device_name || device_id, parameter, value, unit || ""]);
  broadcast("device_data", { device_id, device_name: device_name || device_id, parameter, value, unit: unit || "", timestamp: new Date().toLocaleString("zh-CN", { hour12: false }) });
  checkThresholds(device_id, device_name || device_id, parameter, value, unit);
}

function handleEnergyData(topic, data) {
  const { device_id, device_name, energy_type, value, unit, cost, period } = data;
  if (!device_id || !energy_type || value === undefined) return;
  insert("INSERT INTO energy_records (device_id, device_name, energy_type, value, unit, cost, period, recorded_at) VALUES (?,?,?,?,?,?,?,datetime('now','localtime'))",
    [device_id, device_name || device_id, energy_type, value, unit || "", cost || 0, period || "hourly"]);
  broadcast("energy_data", { device_id, device_name: device_name || device_id, energy_type, value, unit, cost });
}

const THRESHOLDS = { temperature: { max: 1200, min: -10 }, vibration: { max: 10, min: 0 }, pressure: { max: 20, min: 0 }, speed: { max: 5000, min: 0 } };

function checkThresholds(device_id, device_name, parameter, value, unit) {
  const t = THRESHOLDS[parameter];
  if (!t) return;
  if (value > t.max) {
    const msg = device_name + " " + parameter + " high: " + value.toFixed(1) + unit + " (limit: " + t.max + unit + ")";
    insert("INSERT INTO alerts (device_id, alert_type, severity, message) VALUES (?,?,?,?)", [device_id, parameter + "_high", "warning", msg]);
    broadcast("alert", { device_id, device_name, parameter, value, message: msg, severity: "warning" });
  } else if (value < t.min) {
    const msg = device_name + " " + parameter + " low: " + value.toFixed(1) + unit + " (limit: " + t.min + unit + ")";
    insert("INSERT INTO alerts (device_id, alert_type, severity, message) VALUES (?,?,?,?)", [device_id, parameter + "_low", "critical", msg]);
    broadcast("alert", { device_id, device_name, parameter, value, message: msg, severity: "critical" });
  }
}

async function initMqtt() { await startBroker(); connectMqtt(); }
function stopMqtt() { if (mqttClient) mqttClient.end(); if (brokerServer) brokerServer.close(); }

module.exports = { initMqtt, stopMqtt };