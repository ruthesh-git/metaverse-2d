import { WebSocketServer } from "ws";
import { User } from "./User.js";

const PORT = process.env.WS_PORT ? parseInt(process.env.WS_PORT) : 8080;

const wss = new WebSocketServer({ port: PORT });

console.log(`WebSocket server started on port ${PORT}`);

wss.on("connection", (ws) => {
  console.log("New client connected");

  const user = new User(ws);

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });

  ws.on("close", () => {
    console.log(`Client disconnected: ${user.id}`);
    user.destroy();
  });
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("Shutting down WebSocket server...");
  wss.close(() => {
    console.log("WebSocket server closed");
    process.exit(0);
  });
});