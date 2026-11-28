import express from "express";
import { getQemuStatus, getQemuMachines } from "./qemu-engine.js";
import {
  listVirtualMachines,
  getVirtualMachine
} from "./vm-manager.js";
import {
  listImages,
  createImage
} from "./image-manager.js";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    status: "online",
    name: "POCKET VM",
    version: "1.0.0"
  });
});

router.get("/qemu", async (req, res) => {
  try {
    const [status, machines] = await Promise.all([
      getQemuStatus(),
      getQemuMachines()
    ]);

    res.json({ ...status, machines });
  } catch {
    res.status(500).json({
      error: "Unable to check QEMU status."
    });
  }
});

router.get("/vms", async (req, res) => {
  try {
    const machines = await listVirtualMachines();
    res.json({ machines });
  } catch {
    res.status(500).json({
      error: "Unable to list virtual machines."
    });
  }
});

router.get("/vms/:id", async (req, res) => {
  try {
    const machine = await getVirtualMachine(req.params.id);

    if (!machine) {
      return res.status(404).json({
        error: "Virtual machine not found."
      });
    }

    res.json(machine);
  } catch {
    res.status(400).json({
      error: "Invalid virtual machine ID."
    });
  }
});

router.get("/images", async (req, res) => {
  try {
    const images = await listImages();
    res.json({ images });
  } catch {
    res.status(500).json({
      error: "Unable to list disk images."
    });
  }
});

router.post("/images", async (req, res) => {
  try {
    const { name, size } = req.body;

    const image = await createImage(name, size);

    res.status(201).json(image);
  } catch (error) {
    res.status(400).json({
      error: error.message || "Unable to create disk image."
    });
  }
});

export default router;
