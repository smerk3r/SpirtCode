const { app, BrowserWindow, ipcMain, dialog, Menu } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const { spawn } = require("node:child_process");

let mainWindow;
const windows = new Set();

function makeWindow(options = {}) {
  const win = new BrowserWindow({
    width: options.width || 1180,
    height: options.height || 760,
    minWidth: 760,
    minHeight: 520,
    title: options.title || "SpirtCode",
    icon: path.join(app.getAppPath(), "assets", "spirtcode.ico"),
    backgroundColor: "#11131c",
    autoHideMenuBar: true,
    webPreferences: {
      ...(options.preload === false ? {} : { preload: path.join(__dirname, "preload.js") }),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  windows.add(win);
  win.on("closed", () => windows.delete(win));
  return win;
}

function sendError(title, message) {
  const win = makeWindow({ width: 560, height: 360, title: "SpirtCode — " + title });
  win.loadFile(path.join(__dirname, "renderer", "error.html"));
  win.webContents.once("did-finish-load", () => win.webContents.send("error-data", { title, message }));
}

function createMainWindow() {
  mainWindow = makeWindow();
  mainWindow.loadFile(path.join(app.getAppPath(), "dist-renderer", "index.html"));
}

app.whenReady().then(() => {
  if (process.platform === "win32") app.setAppUserModelId("dev.spirtcode.desktop");
  Menu.setApplicationMenu(null);
  createMainWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createMainWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });

ipcMain.handle("file:open", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [{ name: "Code files", extensions: ["py", "js", "html", "css", "txt", "json"] }, { name: "All files", extensions: ["*"] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  return { path: filePath, content: await fs.readFile(filePath, "utf8") };
});
ipcMain.handle("file:save", async (_event, data) => {
  let filePath = data.path;
  if (!filePath) {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: data.name || "untitled.py",
      filters: [{ name: "Code files", extensions: ["py", "js", "html", "css", "txt"] }]
    });
    if (result.canceled || !result.filePath) return null;
    filePath = result.filePath;
  }
  await fs.writeFile(filePath, data.content, "utf8");
  return { path: filePath };
});
ipcMain.handle("file:new", async () => {
  const result = await dialog.showSaveDialog(mainWindow, { defaultPath: "project", properties: ["createDirectory"] });
  if (result.canceled || !result.filePath) return null;
  await fs.mkdir(result.filePath, { recursive: true });
  return { path: result.filePath };
});

ipcMain.handle("run:code", async (_event, data) => {
  const ext = data.language;
  if (ext === "html" || ext === "css") {
    const preview = makeWindow({ width: 1000, height: 720, title: "SpirtCode — Preview", preload: false });
    if (ext === "html") {
      const temp = path.join(app.getPath("temp"), "spirtcode-preview.html");
      await fs.writeFile(temp, data.code, "utf8");
      await preview.loadFile(temp);
    } else {
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>${data.code.replace(/<\\/style/gi, "")}</style></head><body><h1>CSS Preview</h1><p>Edit your CSS and run again to refresh this preview.</p><button>Example button</button></body></html>`;
      const temp = path.join(app.getPath("temp"), "spirtcode-preview.html");
      await fs.writeFile(temp, html, "utf8");
      await preview.loadFile(temp);
    }
    return { started: true };
  }

  const tempDir = path.join(app.getPath("temp"), "spirtcode-runs");
  await fs.mkdir(tempDir, { recursive: true });
  const extName = ext === "python" ? "py" : "js";
  const scriptPath = path.join(tempDir, "run-" + Date.now() + "." + extName);
  await fs.writeFile(scriptPath, data.code, "utf8");
  const isPython = ext === "python";
  const candidates = isPython ? (process.platform === "win32" ? ["py", "python"] : ["python3", "python"]) : ["node"];
  let child;
  for (const command of candidates) {
    try {
      child = spawn(command, isPython && command === "py" ? ["-3", scriptPath] : [scriptPath], { windowsHide: true, cwd: tempDir });
      break;
    } catch {}
  }
  if (!child) {
    sendError("Runtime not found", isPython ? "Python was not found. Install Python 3 and enable it in PATH, then try again." : "Node.js was not found. Install Node.js and enable it in PATH, then try again.");
    return { started: false };
  }
  const outputWindow = makeWindow({ width: 850, height: 560, title: "SpirtCode — " + (isPython ? "Python" : "JavaScript") + " output" });
  let output = "";
  let pageReady = false;
  let finalResult = null;
  outputWindow.webContents.once("did-finish-load", () => {
    pageReady = true;
    if (output) outputWindow.webContents.send("output-chunk", output);
    if (finalResult) outputWindow.webContents.send("output-data", finalResult);
  });
  outputWindow.loadFile(path.join(__dirname, "renderer", "output.html"));
  let settled = false;
  const finish = (code, errorText = "") => {
    if (settled) return;
    settled = true;
    finalResult = { output, error: errorText, code };
    if (pageReady && outputWindow && !outputWindow.isDestroyed()) outputWindow.webContents.send("output-data", finalResult);
    if (code !== 0) sendError("Script error", errorText || output || "The program exited with code " + code);
  };
  child.stdout.on("data", chunk => { const s = chunk.toString(); output += s; if (pageReady && outputWindow && !outputWindow.isDestroyed()) outputWindow.webContents.send("output-chunk", s); });
  child.stderr.on("data", chunk => { const s = chunk.toString(); output += s; if (pageReady && outputWindow && !outputWindow.isDestroyed()) outputWindow.webContents.send("output-chunk", s); });
  child.on("error", err => finish(1, err.message));
  child.on("close", code => finish(code ?? 1, code === 0 ? "" : output));
  const timeout = setTimeout(() => { child.kill(); finish(124, "Execution stopped: 30-second time limit reached."); }, 30000);
  child.on("close", () => clearTimeout(timeout));
  return { started: true };
});

ipcMain.handle("app:version", () => app.getVersion());