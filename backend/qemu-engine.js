
import { spawn } from "node:child_process";

const QEMU_BINARY = "qemu-system-aarch64";

function runCommand(command, args = []) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 10000
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    child.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    child.on("error", (error) => {
      resolve({
        success: false,
        error: error.message
      });
    });

    child.on("close", (code) => {
      resolve({
        success: code === 0,
        code,
        stdout: stdout.trim(),
        stderr: stderr.trim()
      });
    });
  });
}

export async function checkQemu() {
  const result = await runCommand(QEMU_BINARY, ["--version"]);

  if (!result.success) {
    return {
      installed: false,
      binary: QEMU_BINARY,
      message: "QEMU AArch64 emulator was not found."
    };
  }

  return {
    installed: true,
    binary: QEMU_BINARY,
    version: result.stdout.split("\n")[0],
    message: "QEMU is available."
  };
}

export async function getQemuMachines() {
  const result = await runCommand(QEMU_BINARY, ["-machine", "help"]);

  if (!result.success) {
    return {
      available: false,
      machines: [],
      message: result.error || result.stderr
    };
  }

  const machines = result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    available: true,
    machines
  };
}

export async function getQemuStatus() {
  const qemu = await checkQemu();

  if (!qemu.installed) {
    return {
      status: "unavailable",
      ...qemu
    };
  }

  return {
    status: "ready",
    ...qemu
  };
}
