import path from "node:path";

export const CONFIG = Object.freeze({
  appName: "POCKET VM",
  version: "1.0.0",
  developer: "Can Lahaclar",
  host: "127.0.0.1",
  port: Number(process.env.PORT) || 3000,

  paths: {
    root: process.cwd(),
    data: path.resolve("data"),
    virtualMachines: path.resolve("data/vms"),
    images: path.resolve("data/images"),
    logs: path.resolve("logs")
  },

  qemu: {
    binary: "qemu-system-aarch64",
    architecture: "aarch64"
  }
});
