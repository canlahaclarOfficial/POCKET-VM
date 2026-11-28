
const API = {
  health: "/api/health",
  system: "/api/system"
};

const elements = {
  connection: document.getElementById("connection-status"),
  platform: document.getElementById("platform"),
  architecture: document.getElementById("architecture"),
  cpu: document.getElementById("cpu-count"),
  memory: document.getElementById("memory")
};

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unavailable";
  }

  const gb = bytes / (1024 ** 3);
  return `${gb.toFixed(2)} GB`;
}

async function loadHealth() {
  try {
    const response = await fetch(API.health);

    if (!response.ok) {
      throw new Error("Backend unavailable");
    }

    const data = await response.json();

    elements.connection.textContent =
      data.status === "online" ? "Connected" : "Offline";
  } catch {
    elements.connection.textContent = "Disconnected";
  }
}

async function loadSystem() {
  try {
    const response = await fetch(API.system);

    if (!response.ok) {
      throw new Error("System information unavailable");
    }

    const data = await response.json();

    elements.platform.textContent = data.platform;
    elements.architecture.textContent = data.architecture;
    elements.cpu.textContent = String(data.cpus);
    elements.memory.textContent = formatBytes(data.totalMemory);
  } catch {
    elements.platform.textContent = "Unavailable";
    elements.architecture.textContent = "Unavailable";
    elements.cpu.textContent = "Unavailable";
    elements.memory.textContent = "Unavailable";
  }
}

async function initializePocketVM() {
  await Promise.all([
    loadHealth(),
    loadSystem()
  ]);
}

initializePocketVM();

setInterval(loadHealth, 15000);
