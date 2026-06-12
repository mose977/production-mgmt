const { WebSocketServer } = require("ws");

let wss = null;
const clients = new Set();

function initWsServer(server) {
  wss = new WebSocketServer({ server });
  wss.on("connection", (ws) => {
    clients.add(ws);
    console.log("[WS] 客户端已连接, 当前连接数:", clients.size);
    ws.on("close", () => {
      clients.delete(ws);
      console.log("[WS] 客户端断开, 当前连接数:", clients.size);
    });
  });
  console.log("[WS] WebSocket 服务已启动");
  return wss;
}

function broadcast(type, data) {
  if (!wss) return;
  const message = JSON.stringify({ type, data, timestamp: new Date().toISOString() });
  for (const ws of clients) {
    if (ws.readyState === 1) {
      ws.send(message);
    }
  }
}

module.exports = { initWsServer, broadcast };
