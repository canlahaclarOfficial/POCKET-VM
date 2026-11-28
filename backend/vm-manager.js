import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const DATA_DIR = path.resolve("data/vms");

function validateName(name) {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_-]{1,32}$/.test(name)
  );
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "ignore",
      timeout: 60000
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error("Disk creation failed."));
      }
    });
  });
}

export async function createVirtualMachine(options) {
  const { name, memory, cpus, diskSize } = options || {};

  if (!validateName(name)) {
    throw new Error("Invalid VM name.");
  }

  if (!Number.isInteger(memory) || memory < 512 || memory > 8192) {
    throw new Error("Memory must be between 512 and 8192 MB.");
  }

  if (!Number.isInteger(cpus) || cpus < 1 || cpus > 8) {
    throw new Error("CPU count must be between 1 and 8.");
  }

  if (
    typeof diskSize !== "string" ||
    !/^[1-9][0-9]*(G)$/.test(diskSize)
  ) {
    throw new Error("Disk size must be specified in GB, e.g. 8G.");
  }

  await fs.mkdir(DATA_DIR, { recursive: true });

  const vmPath = path.join(DATA_DIR, name);

  try {
    await fs.access(vmPath);
    throw new Error("A VM with this name already exists.");
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  await fs.mkdir(vmPath);

  try {
    const diskPath = path.join(vmPath, "disk.qcow2");

    await runCommand("qemu-img", [
      "create",
      "-f",
      "qcow2",
      diskPath,
      diskSize
    ]);

    const config = {
      id: name,
      name,
      memory,
      cpus,
      disk: "disk.qcow2",
      diskSize,
      architecture: "aarch64",
      status: "stopped",
      createdAt: new Date().toISOString()
    };

    await fs.writeFile(
      path.join(vmPath, "config.json"),
      JSON.stringify(config, null, 2)
    );

    return config;
  } catch (error) {
    await fs.rm(vmPath, {
      recursive: true,
      force: true
    });

    throw error;
  }
}

export async function listVirtualMachines() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const entries = await fs.readdir(DATA_DIR, {
    withFileTypes: true
  });

  const machines = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !validateName(entry.name)) {
      continue;
    }

    try {
      const configPath = path.join(DATA_DIR, entry.name, "config.json");
      const config = JSON.parse(
        await fs.readFile(configPath, "utf8")
      );

      machines.push(config);
    } catch {
      continue;
    }
  }

  return machines;
}

export async function getVirtualMachine(id) {
  if (!validateName(id)) {
    throw new Error("Invalid virtual machine ID.");
  }

  const configPath = path.join(DATA_DIR, id, "config.json");

  try {
    return JSON.parse(await fs.readFile(configPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}
