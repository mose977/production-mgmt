// 璁惧鏁版嵁妯℃嫙鍣?- 妯℃嫙宸ヤ笟璁惧閫氳繃 MQTT 鍙戦€佹暟鎹?const mqtt = require("mqtt");
const aedes = require("aedes")();
const net = require("net");

const BROKER_PORT = parseInt(process.env.MQTT_PORT || "1884");
const PUBLISH_INTERVAL_MS = parseInt(process.env.INTERVAL || "2000");
const TOPIC_PREFIX = "factory";

const DEVICES = [
  { id: "CNC-001", name: "鏁版帶杞﹀簥1鍙?, params: [
    { key: "temperature", base: 50, range: 8, unit: "掳C", noise: 2 },
    { key: "vibration", base: 3.0, range: 1.2, unit: "mm/s", noise: 0.3 },
    { key: "speed", base: 1500, range: 300, unit: "rpm", noise: 50 },
    { key: "load", base: 65, range: 20, unit: "%", noise: 5 },
  ]},
  { id: "CNC-002", name: "鏁版帶杞﹀簥2鍙?, params: [
    { key: "temperature", base: 48, range: 6, unit: "掳C", noise: 1.5 },
    { key: "vibration", base: 2.8, range: 1.0, unit: "mm/s", noise: 0.25 },
    { key: "speed", base: 1800, range: 200, unit: "rpm", noise: 40 },
    { key: "load", base: 55, range: 15, unit: "%", noise: 4 },
  ]},
  { id: "FURN-001", name: "鐑鐞嗙倝1鍙?, params: [
    { key: "temperature", base: 850, range: 30, unit: "掳C", noise: 5 },
    { key: "pressure", base: 0.5, range: 0.3, unit: "MPa", noise: 0.05 },
    { key: "humidity", base: 30, range: 10, unit: "%", noise: 2 },
  ]},
  { id: "ASSY-001", name: "瑁呴厤绾?鍙?, params: [
    { key: "speed", base: 120, range: 20, unit: "pcs/min", noise: 5 },
    { key: "temperature", base: 35, range: 5, unit: "掳C", noise: 1 },
    { key: "count", base: 1000, range: 100, unit: "pcs", noise: 10 },
  ]},
  { id: "CMM-001", name: "涓夊潗鏍囨祴閲忔満", params: [
    { key: "temperature", base: 22, range: 3, unit: "掳C", noise: 0.5 },
    { key: "vibration", base: 0.5, range: 0.3, unit: "mm/s", noise: 0.1 },
  ]},
];

let publishCount = 0;
let tick = 0;
let client = null;

function simulateValue(param) {
  const { base, range, noise } = param;
  const trend = Math.sin(tick * 0.1 + Math.random() * 0.5) * range * 0.5;
  const randomNoise = (Math.random() - 0.5) * 2 * noise;
  return parseFloat((base + trend + randomNoise).toFixed(2));
}

function publishData() {
  tick++;
  DEVICES.forEach((device) => {
    device.params.forEach((param) => {
      let value = simulateValue(param);
      if (Math.random() < 0.02) {
        value = parseFloat((value * (1 + (Math.random() - 0.5) * 3)).toFixed(2));
      }
      const payload = JSON.stringify({
        device_id: device.id,
        device_name: device.name,
        parameter: param.key,
        value,
        unit: param.unit,
        timestamp: new Date().toISOString(),
      });
      const topic = TOPIC_PREFIX + "/" + device.id + "/" + param.key;
      if (client && client.connected) {
        client.publish(topic, payload);
        publishCount++;
        publishCount++;
      }
    });
    // 发布能耗数据 (每设备一条)
    const energyPayload = JSON.stringify({
      device_id: device.id,
      device_name: device.name,
      energy_type: "power",
      value: parseFloat((device.id.includes("FURN") ? 25 + (Math.random()-0.5)*8 : device.id.includes("CNC") ? 12 + (Math.random()-0.5)*4 : device.id.includes("ASSY") ? 6 + (Math.random()-0.5)*2 : 3 + (Math.random()-0.5)*1).toFixed(2)),
      unit: "kWh",
      cost: 0,
      period: "hourly",
      timestamp: new Date().toISOString(),
    });
    if (client && client.connected) {
      client.publish("factory/" + device.id + "/energy", energyPayload);
    }
  });
