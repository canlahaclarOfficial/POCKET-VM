import express from "express";
import {
  createVirtualMachine,
  listVirtualMachines,
  getVirtualMachine
} from "./vm-manager.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const machines = await listVirtualMachines();

    res.json({
      success: true,
      count: machines.length,
      machines
    });
  } catch {
    res.status(500).json({
      success: false,
      error: "Could not list virtual machines."
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const machine = await getVirtualMachine(req.params.id);

    if (!machine) {
      return res.status(404).json({
        success: false,
        error: "Virtual machine not found."
      });
    }

    res.json({
      success: true,
      machine
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, memory, cpus, diskSize } = req.body || {};

    const diskMatch =
      typeof diskSize === "string" &&
      diskSize.match(/^([1-9][0-9]*)G$/);

    if (!diskMatch || Number(diskMatch[1]) > 32) {
      return res.status(400).json({
        success: false,
        error: "Disk size must be between 1G and 32G."
      });
    }

    const machine = await createVirtualMachine({
      name,
      memory,
      cpus,
      diskSize
    });

    res.status(201).json({
      success: true,
      message: "Virtual machine created.",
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
