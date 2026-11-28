
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

app.use(express.json({ limit: "1mb" }));

// Serve the Pocket VM web interface
app.use(express.static(path.join(rootDir, "frontend")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    name: "POCKET VM",
    version: "1.0.0",
    developer: "Can Lahaclar",
    platform: os.platform(),
    architecture: os.arch(),
    timestamp: new Date().toISOString()
  });
});

// Device information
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

// Main route
app.get("/", (req, res) => {
  res.sendFile(path.join(rootDir, "frontend", "index.html"));
});

// Not found
app.use((req, res) => {
  res.status(404).json({
    error: "Resource not found"
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log("");
  console.log("================================");
  console.log("       POCKET VM");
  console.log("================================");
  console.log("Founder & Project Developer");
  console.log("Can Lahaclar");
  console.log("--------------------------------");
  console.log(`Server running: http://127.0.0.1:${PORT}`);
  console.log("================================");
});
