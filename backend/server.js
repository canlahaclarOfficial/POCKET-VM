import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

import { CONFIG } from "./config.js";
import apiRouter from "./routes.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

app.use(express.json({ limit: "1mb" }));

app.use(express.static(path.join(rootDir, "frontend")));

app.use("/api", apiRouter);

app.get("/api/system", (req, res) => {
  res.json({
    platform: os.platform(),
    architecture: os.arch(),
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),
    hostname: os.hostname(),
    cpus: os.cpus().length
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(rootDir, "frontend", "index.html"));
});

app.use((req, res) => {
  res.status(404).json({
    error: "Resource not found"
  });
});

app.listen(CONFIG.port, CONFIG.host, () => {
  console.log("");
  console.log("================================");
  console.log("          POCKET VM");
  console.log("================================");
  console.log("Founder & Project Developer");
  console.log(CONFIG.developer);
  console.log("--------------------------------");
  console.log(`Server: http://${CONFIG.host}:${CONFIG.port}`);
  console.log("================================");
});
