const { app, BrowserWindow } = require('electron');
const path = require('path');

// Ensure we don't start the server twice if Electron spins up multiple processes
if (require.main === module) {
  // Start the Express server
  import('./server/index.js').catch(err => {
    console.error('Failed to start server:', err);
  });
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    autoHideMenuBar: true
  });

  // Since our Express server runs on 3001 and serves the static files in production,
  // or we can just load the dev server if it's running.
  // We'll just load the local Express server URL.
  mainWindow.loadURL('http://localhost:3001');
  
  // Maximize the window for a better game experience
  mainWindow.maximize();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
