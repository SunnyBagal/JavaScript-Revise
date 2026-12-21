// Live updates over WebSockets, for any number of servers (lessons 34 and 35).
import { parse } from "hono/utils/cookie"; // reads the cookie header
import { readSession } from "./auth.js";
import { config } from "./config.js";

const CHANNEL = "capstone:events"; // Redis: from server to server
const TOPIC = "board"; // Bun: from this server to its sockets

export async function createLive({ redis }) {
  const sockets = new Set(); // needed to close them all at the end
  const subscriber = redis.duplicate(); // subscribing needs its own connection
  subscriber.on("error", () => {});
  await subscriber.connect();

  return {
    // The API calls this. The message goes to Redis, and from there to all servers.
    publish: (event) => redis.publish(CHANNEL, JSON.stringify(event)),

    // Runs while the connection still is an HTTP request.
    async upgrade(request, server) {
      // Stop foreign web pages from opening a socket with our user's cookie.
      const origin = request.headers.get("origin");
      const expected = config.ORIGIN ?? new URL(request.url).origin;
      if (origin && origin !== expected) return new Response("Wrong origin", { status: 403 });

      const { session } = parse(request.headers.get("cookie") ?? "");
      const user = await readSession(redis, session);
      if (!user) return new Response("Please log in", { status: 401 });

      if (server.upgrade(request, { data: { user } })) return;
      return new Response("Please use a WebSocket", { status: 426 });
    },

    websocket: {
      maxPayloadLength: 1024, // clients have nothing to say here
      idleTimeout: 60, // Bun pings, and closes dead lines
      open(socket) {
        sockets.add(socket);
        socket.subscribe(TOPIC);
      },
      message() {}, // changes go through the API, where they are checked
      close(socket) {
        sockets.delete(socket);
      },
    },

    // Called once the server exists: from Redis to the sockets.
    attach: (server) => subscriber.subscribe(CHANNEL, (text) => server.publish(TOPIC, text)),

    closeAll: () => sockets.forEach((socket) => socket.close(1001, "server is restarting")),
    stop: () => subscriber.close(),
  };
}
