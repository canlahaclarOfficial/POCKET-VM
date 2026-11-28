import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { setVirtualMachineIso } from "./vm-manager.js";

const router = express.Router();

const ISO_DIR = path.resolve("data/images");

router.get("/", async (req, res) => {
  try {
    await fs.mkdir(ISO_DIR, { recursive: true });

    const entries = await fs.readdir(ISO_DIR, {
      withFileTypes: true
    });

    const images = [];

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".iso")) {
        continue;
      }

      const filePath = path.join(ISO_DIR, entry.name);
      const stat = await fs.stat(filePath);

      images.push({
        name: entry.name,
        path: filePath,
        size: stat.size
      });
    }

    res.json({ success: true, images });
  } catch {
    res.status(500).json({
      success: false,
      error: "Could not list ISO files."
    });
  }
});

router.post("/:id", async (req, res) => {
  try {
    const { filename } = req.body || {};

    if (
      typeof filename !== "string" ||
      filename !== path.basename(filename) ||
      !filename.toLowerCase().endsWith(".iso")
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid ISO filename."
      });
    }

    const isoPath = path.join(ISO_DIR, filename);
    const machine = await setVirtualMachineIso(
      req.params.id,
      isoPath
    );

    res.json({
      success: true,
      message: "ISO attached to virtual machine.",
      machine
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
