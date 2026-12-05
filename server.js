import express from "express";
import { AccessToken } from "livekit-server-sdk";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, PORT = 3000 } = process.env;

app.use(express.static(path.join(__dirname, "public")));

app.get("/token", async (req, res) => {
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return res.status(503).json({ error: "Configure as variáveis LIVEKIT_URL, LIVEKIT_API_KEY e LIVEKIT_API_SECRET." });
  }
  const room = String(req.query.room || "").slice(0, 50);
  const name = String(req.query.name || "Visitante").slice(0, 30);
  if (!room) return res.status(400).json({ error: "Código da sala obrigatório." });

  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: `${name}-${randomUUID().slice(0, 8)}`,
    ttl: "10m"
  });
  at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true });
  res.json({ token: await at.toJwt(), url: LIVEKIT_URL });
});

app.listen(PORT, () => console.log(`Nosso Cantinho disponível na porta ${PORT}`));
