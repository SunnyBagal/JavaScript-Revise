// One logger for the whole program (lesson 39).
import pino from "pino";

export const log = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["password", "*.password", "*.cookie"], // these must never reach a log file
});
