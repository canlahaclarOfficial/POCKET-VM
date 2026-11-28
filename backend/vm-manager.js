import fs from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.resolve("data/vms");

export async function listVirtualMachines() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const entries = await fs.readdir(DATA_DIR, {
    withFileTypes: true
  });

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      id: entry.name,
      name: entry.name,
      status: "stopped"
    }));
}

export async function getVirtualMachine(id) {
  if (
    typeof id !== "string" ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(id)
  ) {
    throw new Error("Invalid virtual machine ID.");
  }

  const vmPath = path.join(DATA_DIR, id);

  try {
    const stats = await fs.stat(vmPath);

    if (!stats.isDirectory()) {
      return null;
    }

    return {
      id,
      name: id,
      status: "stopped"
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}
