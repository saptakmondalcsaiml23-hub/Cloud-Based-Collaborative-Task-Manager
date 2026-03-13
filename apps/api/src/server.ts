import http from "node:http";

import { Server } from "socket.io";

import { createApp } from "./app";
import { env } from "./config";
import { setSocketServer } from "./socket";

const app = createApp();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: env.CLIENT_URL,
    credentials: true
  }
});

io.on("connection", (socket) => {
  socket.on("workspace:join", (workspaceId: string) => {
    socket.join(`workspace:${workspaceId}`);
  });

  socket.on("workspace:leave", (workspaceId: string) => {
    socket.leave(`workspace:${workspaceId}`);
  });
});

setSocketServer(io);

server.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT}`);
});