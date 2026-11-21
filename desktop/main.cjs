const { app, BrowserWindow, Menu, shell, dialog } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

const APP_TITLE = "Personal Notepad";
const DEV_URL = process.env.PN_DESKTOP_DEV_URL || "";

app.setName(APP_TITLE);

let serverProcess = null;
let mainWindow = null;
let serverUrl = DEV_URL;

function debug(message) {
  try {
    const logPath = path.join(app.getPath("userData"), "desktop.log");
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${message}\n`);
  } catch {
    // Logging must never prevent the app from starting.
  }
  console.log(`[personal-notepad] ${message}`);
}

function appRoot() {
  return app.getAppPath();
}

function dataDirectory() {
  if (process.env.DATA_DIR) return path.resolve(process.env.DATA_DIR);
  return path.join(app.getPath("userData"), "data");
}

function iconPath() {
  const candidates = [
    path.join(process.resourcesPath || "", "app", "desktop", "icon.ico"),
    path.join(appRoot(), "desktop", "icon.ico"),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || undefined;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 3210;
      probe.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 90_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) resolve();
        else retry();
      });
      request.on("error", retry);
      request.setTimeout(2_000, () => request.destroy());
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error("The local workspace server did not start in time."));
        return;
      }
      setTimeout(attempt, 250);
    };
    attempt();
  });
}

async function startLocalServer() {
  const port = await freePort();
  serverUrl = `http://127.0.0.1:${port}`;

  const root = appRoot();
  const candidates = [
    path.join(root, ".next", "standalone-app", "server.js"),
    path.join(root, ".next", "standalone", "server.js"),
  ];
  const standalone = candidates.find((candidate) => fs.existsSync(candidate)) || null;
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const useStandalone = Boolean(standalone);

  if (!useStandalone && !fs.existsSync(nextBin)) {
    throw new Error("The app has not been built. Run `npm run build:web` first, or start `npm run dev` and set PN_DESKTOP_DEV_URL.");
  }

  const script = useStandalone ? standalone : nextBin;
  const args = useStandalone ? [] : ["dev", "-p", String(port)];
  const cwd = useStandalone ? path.dirname(script) : root;

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: useStandalone ? "production" : "development",
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    DATA_DIR: dataDirectory(),
  };
  delete env.PN_DESKTOP_DEV_URL;

  serverProcess = spawn(process.execPath, [script, ...args], {
    cwd,
    env,
    stdio: app.isPackaged ? "ignore" : "inherit",
    windowsHide: true,
  });

  serverProcess.on("error", (error) => {
    console.error("[personal-notepad] server process error:", error);
  });

  serverProcess.on("exit", (code) => {
    serverProcess = null;
    if (code && code !== 0 && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showErrorBox(APP_TITLE, `The local workspace server stopped unexpectedly (code ${code}).`);
    }
  });

  await waitForServer(serverUrl);
}

function stopLocalServer() {
  if (!serverProcess || serverProcess.killed) return;
  try {
    serverProcess.kill("SIGTERM");
  } catch {
    try {
      serverProcess.kill();
    } catch {
      // Already gone.
    }
  }
  serverProcess = null;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: APP_TITLE,
    width: 1320,
    height: 860,
    minWidth: 900,
    minHeight: 620,
    show: false,
    icon: iconPath(),
    backgroundColor: "#0b0a07",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: true,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.loadURL(serverUrl);
}

function buildMenu() {
  const template = [
    {
      label: APP_TITLE,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { type: "separator" },
        { role: "toggleDevTools" },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "close" },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function bootstrap() {
  debug("bootstrap start");
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    debug("second instance; quitting");
    app.quit();
    return;
  }

  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  await app.whenReady();
  debug("app ready");
  buildMenu();

  try {
    if (!serverUrl) await startLocalServer();
    debug(`server ready at ${serverUrl}`);
    createWindow();
    debug("window created");
  } catch (error) {
    debug(`bootstrap error: ${error instanceof Error ? error.stack || error.message : String(error)}`);
    dialog.showErrorBox(APP_TITLE, error instanceof Error ? error.message : String(error));
    app.quit();
    return;
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

app.on("before-quit", stopLocalServer);
app.on("window-all-closed", () => {
  stopLocalServer();
  if (process.platform !== "darwin") app.quit();
});

bootstrap().catch((error) => {
  console.error(error);
  dialog.showErrorBox(APP_TITLE, error instanceof Error ? error.message : String(error));
  app.quit();
});
