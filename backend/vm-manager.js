
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const DATA_DIR = path.resolve("data/vms");
const LOG_DIR = path.resolve("logs");
const QEMU_BINARY = "qemu-system-aarch64";

const runningProcesses = new Map();

const QEMU_DIR = path.join(
  process.env.PREFIX || "",
  "share/qemu"
);

const FIRMWARE_CODE = path.join(
  QEMU_DIR,
  "edk2-aarch64-code.fd"
);

function validateName(name) {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_-]{1,32}$/.test(name)
  );
}

async function readConfig(id) {
  if (!validateName(id)) {
    throw new Error("Invalid virtual machine ID.");
  }

  const configPath = path.join(
    DATA_DIR,
    id,
    "config.json"
  );

  try {
    return JSON.parse(
      await fs.readFile(configPath, "utf8")
    );
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function saveConfig(config) {
  const configPath = path.join(
    DATA_DIR,
    config.id,
    "config.json"
  );

  await fs.writeFile(
    configPath,
    JSON.stringify(config, null, 2)
  );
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
    !/^[1-9][0-9]*G$/.test(diskSize) ||
    Number.parseInt(diskSize, 10) > 32
  ) {
    throw new Error("Disk size must be between 1G and 32G.");
  }

  await fs.mkdir(DATA_DIR, { recursive: true });

  const vmPath = path.join(DATA_DIR, name);

  try {
    await fs.access(vmPath);
    throw new Error("A VM with this name already exists.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  await fs.mkdir(vmPath);

  try {
    await new Promise((resolve, reject) => {
      const child = spawn("qemu-img", [
        "create",
        "-f",
        "qcow2",
        path.join(vmPath, "disk.qcow2"),
        diskSize
      ]);

      child.once("error", reject);

      child.once("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error("Disk creation failed."));
      });
    });

    const config = {
      id: name,
      name,
      memory,
      cpus,
      disk: "disk.qcow2",
      diskSize,
      iso: null,
      architecture: "aarch64",
      status: "stopped",
      createdAt: new Date().toISOString()
    };

    await saveConfig(config);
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

    const config = await readConfig(entry.name);

    if (config) {
      config.status = runningProcesses.has(entry.name)
        ? "running"
        : "stopped";

      machines.push(config);
    }
  }

  return machines;
}

export async function getVirtualMachine(id) {
  const config = await readConfig(id);

  if (!config) return null;

  config.status = runningProcesses.has(id)
    ? "running"
    : "stopped";

  return config;
}

export async function setVirtualMachineIso(id, isoPath) {
  const config = await readConfig(id);

  if (!config) {
    throw new Error("Virtual machine not found.");
  }

  if (runningProcesses.has(id)) {
    throw new Error("Stop the VM before changing its ISO.");
  }

  if (
    typeof isoPath !== "string" ||
    !path.isAbsolute(isoPath)
  ) {
    throw new Error("Invalid ISO path.");
  }

  const resolvedPath = path.resolve(isoPath);

  if (!resolvedPath.toLowerCase().endsWith(".iso")) {
    throw new Error("Only ISO files are supported.");
  }

  const stat = await fs.stat(resolvedPath);

  if (!stat.isFile()) {
    throw new Error("ISO file not found.");
  }

  config.iso = resolvedPath;
  await saveConfig(config);

  return config;
}

export async function startVirtualMachine(id) {
  const config = await readConfig(id);

  if (!config) {
    throw new Error("Virtual machine not found.");
  }

  if (runningProcesses.has(id)) {
    throw new Error("Virtual machine is already running.");
  }

  if (!config.iso) {
    throw new Error("Attach an ISO before starting the VM.");
  }

  const vmPath = path.join(DATA_DIR, id);
  const diskPath = path.join(vmPath, config.disk);
  const varsPath = path.join(vmPath, "vars.fd");

  await fs.access(config.iso);
  await fs.access(diskPath);
  await fs.access(varsPath);
  await fs.access(FIRMWARE_CODE);

  await fs.mkdir(LOG_DIR, { recursive: true });

  const logPath = path.join(LOG_DIR, `qemu-${id}.log`);

  const logStream = await fs.open(logPath, "a");
  await logStream.close();

  const args = [
    "-machine", "virt",
    "-cpu", "cortex-a57",
    "-smp", String(config.cpus),
    "-m", String(config.memory),

    "-drive",
    `if=pflash,format=raw,readonly=on,file=${FIRMWARE_CODE}`,

    "-drive",
    `if=pflash,format=raw,file=${varsPath}`,

    "-drive",
    `if=none,id=disk0,format=qcow2,file=${diskPath}`,

    "-device", "virtio-blk-device,drive=disk0",

    "-device", "virtio-scsi-device,id=scsi0",

    "-drive",
    `if=none,id=cd0,media=cdrom,readonly=on,format=raw,file=${config.iso}`,

    "-device", "scsi-cd,drive=cd0,bus=scsi0.0",

    "-device", "virtio-gpu-pci",

    "-boot", "order=d,menu=on",

    "-vnc", "127.0.0.1:0"
  ];

  const child = spawn(QEMU_BINARY, args, {
    stdio: ["ignore", "pipe", "pipe"]
  });

  const output = await fs.open(logPath, "a");

  child.stdout.pipe(output.createWriteStream());
  child.stderr.pipe(output.createWriteStream());

  runningProcesses.set(id, child);

  child.once("error", (error) => {
    runningProcesses.delete(id);
    output.appendFile(`\nQEMU ERROR: ${error.message}\n`).catch(() => {});
    output.close().catch(() => {});
  });

  child.once("exit", (code, signal) => {
    runningProcesses.delete(id);
    output.appendFile(
      `\nQEMU EXIT: code=${code}, signal=${signal}\n`
    ).catch(() => {});
    output.close().catch(() => {});
  });

  try {
    await new Promise((resolve, reject) => {
      child.once("spawn", resolve);

      child.once("error", (error) => {
        reject(new Error(`QEMU failed: ${error.message}`));
      });
    });
  } catch (error) {
    runningProcesses.delete(id);
    throw error;
  }

  return {
    id,
    status: "running",
    vncAddress: "127.0.0.1",
    vncPort: 5900,
    logFile: logPath
  };
}

export async function stopVirtualMachine(id) {
  const child = runningProcesses.get(id);

  if (!child) {
    throw new Error("Virtual machine is not running.");
  }

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
    }, 5000);

    child.once("exit", () => {
      clearTimeout(timeout);
      resolve();
    });

    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.kill("SIGTERM");
  });

  runningProcesses.delete(id);

  return {
    id,
    status: "stopped"
  };
}
