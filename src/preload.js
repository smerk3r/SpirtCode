const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("spirt", {
  openFile: () => ipcRenderer.invoke("file:open"),
  saveFile: data => ipcRenderer.invoke("file:save", data),
  newProject: () => ipcRenderer.invoke("file:new"),
  runCode: data => ipcRenderer.invoke("run:code", data),
  onError: callback => ipcRenderer.on("error-data", (_event, data) => callback(data)),
  onOutput: callback => ipcRenderer.on("output-data", (_event, data) => callback(data)),
  onOutputChunk: callback => ipcRenderer.on("output-chunk", (_event, data) => callback(data))
});