import express from "express";

import {
  createVirtualMachine,
  listVirtualMachines,
  getVirtualMachine,
  startVirtualMachine,
  stopVirtualMachine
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
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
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
    const machine = await createVirtualMachine(req.body || {});

    res.status(201).json({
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

router.post("/:id/start", async (req, res) => {
  try {
    const result = await startVirtualMachine(req.params.id);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.post("/:id/stop", async (req, res) => {
  try {
    const result = await stopVirtualMachine(req.params.id);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
