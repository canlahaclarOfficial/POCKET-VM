import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const IMAGE_DIR = path.resolve("data/images");
const QEMU_IMG = "qemu-img";

function validateImageName(name) {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_-]{1,48}$/.test(name)
  );
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000
    });

    let stderr = "";

    child.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code === 0) {
        resolve({ success: true });
      } else {
        reject(new Error(stderr.trim() || "Command failed."));
      }
    });
  });
}

export async function listImages() {
  await fs.mkdir(IMAGE_DIR, { recursive: true });

  const entries = await fs.readdir(IMAGE_DIR, {
    withFileTypes: true
  });

  const images = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".qcow2")) {
      continue;
    }

    const filePath = path.join(IMAGE_DIR, entry.name);
    const stats = await fs.stat(filePath);

    images.push({
      name: entry.name,
      size: stats.size
    });
  }

  return images;
}

export async function createImage(name, size) {
  if (!validateImageName(name)) {
    throw new Error("Invalid image name.");
  }

  if (
    typeof size !== "string" ||
    !/^[1-9][0-9]*(M|G)$/.test(size)
  ) {
    throw new Error("Invalid image size. Use values such as 4G or 8192M.");
  }

  await fs.mkdir(IMAGE_DIR, { recursive: true });

  const imagePath = path.join(IMAGE_DIR, `${name}.qcow2`);

  try {
    await fs.access(imagePath);
    throw new Error("An image with this name already exists.");
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  await runCommand(QEMU_IMG, [
    "create",
    "-f",
    "qcow2",
    "-o",
    "preallocation=off",
    imagePath,
    size
  ]);

  return {
    success: true,
    name: `${name}.qcow2`,
    size
  };
}
