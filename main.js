const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let itineraryWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,  
    height: 800,  
    minWidth: 800, 
    minHeight: 600, 
    webPreferences: { 
      nodeIntegration: true, 
      contextIsolation: false 
    },
    icon: path.join(__dirname, 'renderer/images/icon.png') // Optional: add app icon
  });

  mainWindow.loadFile('renderer/index.html');
  
  // Open DevTools automatically for debugging (remove in production)
  mainWindow.webContents.openDevTools();
}

// ... rest of your main.js code remains the same

// ---------- DETAILS WINDOW ----------
function createItineraryWindow(anime) {
  itineraryWindow = new BrowserWindow({
    width: 1000,
    height: 740,
    webPreferences: { nodeIntegration: true, contextIsolation: false },
  });

  itineraryWindow.loadFile('renderer/itinerary.html');

  itineraryWindow.webContents.on('did-finish-load', () => {
    itineraryWindow.webContents.send('country-selected', anime);
  });
}

ipcMain.on('open-itinerary-window', (event, anime) => {
  createItineraryWindow(anime);
});

// ---------- CREATE ----------
ipcMain.on('save-itinerary', (event, data) => {
  const fp = path.join(__dirname, 'data', 'itineraries.json');
  const dir = path.dirname(fp);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  let arr = [];
  if (fs.existsSync(fp)) {
    try { arr = JSON.parse(fs.readFileSync(fp, 'utf-8')); } catch { arr = []; }
  }

  if (!arr.find(x => String(x.id) === String(data.id))) {
    arr.push(data);
    fs.writeFileSync(fp, JSON.stringify(arr, null, 2));
  }
});

// ---------- READ/UPDATE/DELETE ----------
function filePath() { return path.join(__dirname, 'data', 'itineraries.json'); }
function loadJson() {
  const fp = filePath();
  if (!fs.existsSync(fp)) return [];
  try { return JSON.parse(fs.readFileSync(fp, 'utf-8')); } catch { return []; }
}
function saveJson(arr) { fs.writeFileSync(filePath(), JSON.stringify(arr, null, 2)); }

ipcMain.handle('load-itineraries', () => loadJson());

ipcMain.handle('update-itinerary', (event, { id, watchedEpisodes, review }) => {
  const items = loadJson();
  const i = items.findIndex(x => String(x.id) === String(id));
  if (i !== -1) {
    items[i].watchedEpisodes = watchedEpisodes;
    items[i].review = review;
    saveJson(items);
  }
  return true;
});

ipcMain.handle('delete-itinerary', (event, id) => {
  const items = loadJson().filter(x => String(x.id) !== String(id));
  saveJson(items);
  return true;
});

app.whenReady().then(createMainWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
