import express from "express";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";

const app = express();
const httpServer = createServer(app);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "nosso-cantinho", video: "webrtc" });
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 * 1024 });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}

function removeFromRoom(ws) {
  if (!ws.roomName) return;
  const roomName = ws.roomName;
  const members = rooms.get(roomName);
  if (members) {
    members.delete(ws.id);
    for (const peer of members.values()) {
      send(peer, { type: "peer-left", peerId: ws.id });
    }
    if (members.size === 0) rooms.delete(roomName);
  }
  ws.roomName = null;
}

httpServer.on("upgrade", (request, socket, head) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (pathname !== "/signal") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit("connection", ws, request);
  });
});

wss.on("connection", (ws) => {
  ws.id = randomUUID();
  ws.roomName = null;

  ws.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: "error", message: "Mensagem inválida." });
      return;
    }

    if (message.type === "join") {
      const roomName = String(message.room || "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .slice(0, 50);

      if (!roomName) {
        send(ws, { type: "error", message: "Código da sala inválido." });
        return;
      }

      removeFromRoom(ws);
      let members = rooms.get(roomName);
      if (!members) {
        members = new Map();
        rooms.set(roomName, members);
      }

      if (members.size >= 2) {
        send(ws, { type: "error", message: "Esta sala já está com duas pessoas." });
        return;
      }

      const existingPeers = [...members.keys()];
      ws.roomName = roomName;
      members.set(ws.id, ws);
      send(ws, { type: "joined", peerIds: existingPeers });

      for (const peer of members.values()) {
        if (peer.id !== ws.id) send(peer, { type: "peer-joined", peerId: ws.id });
      }
      return;
    }

    if (message.type === "leave") {
      removeFromRoom(ws);
      return;
    }

    if (message.type === "chat") {
      const members = ws.roomName ? rooms.get(ws.roomName) : null;
      const text = String(message.text || "").trim().slice(0, 1000);
      if (!members || !text) return;
      const payload = {
        type: "chat",
        from: ws.id,
        sender: String(message.sender || "Seu amor").trim().slice(0, 30) || "Seu amor",
        text,
        sentAt: Date.now()
      };
      for (const peer of members.values()) {
        if (peer !== ws) send(peer, payload);
      }
      return;
    }

    if (message.type === "chat-audio") {
      const members = ws.roomName ? rooms.get(ws.roomName) : null;
      const audioData = String(message.audioData || "");
      if (!members || !audioData.startsWith("data:audio/") || audioData.length > 2.9 * 1024 * 1024) return;
      const payload = {
        type: "chat-audio",
        from: ws.id,
        sender: String(message.sender || "Seu amor").trim().slice(0, 30) || "Seu amor",
        audioData,
        sentAt: Date.now()
      };
      for (const peer of members.values()) {
        if (peer !== ws) send(peer, payload);
      }
      return;
    }

    const allowedSignalTypes = new Set(["offer", "answer", "ice"]);
    if (allowedSignalTypes.has(message.type)) {
      const members = ws.roomName ? rooms.get(ws.roomName) : null;
      const target = members?.get(String(message.target || ""));
      if (!target || target === ws) return;

      const payload = { type: message.type, from: ws.id };
      if (message.type === "ice") payload.candidate = message.candidate;
      else payload.description = message.description;
      send(target, payload);
    }
  });

  ws.on("close", () => removeFromRoom(ws));
  ws.on("error", () => removeFromRoom(ws));
});

httpServer.listen(PORT, () => {
  console.log(`Nosso Cantinho disponível na porta ${PORT}`);
});
