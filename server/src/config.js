module.exports = {
  port: parseInt(process.env.PORT || "3002", 10),
  mqtt: {
    brokerPort: parseInt(process.env.MQTT_PORT || "1884", 10),
    topic: "factory/#",
  },
  dbPath: require("path").join(__dirname, "..", "data", "database.sqlite"),
};
