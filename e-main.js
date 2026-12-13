'use strict';
const {app, BrowserWindow} = require('electron');
// Module to create native browser window.
const isDev = require('electron-is-dev');
const {ipcMain} = require('electron')
const { shell } = require('electron')
const path = require('path')
const fs = require("fs");
if (require('electron-squirrel-startup')) app.quit();    // electron forge docs suggest this, but don't explain why
                                                        // I guess so when it launches more than once to handle updates it doesn't linger?
                                                        
const savePath = path.join(`${__dirname}`,'..','..','saves');
const docsPath = path.join(`${__dirname}`,'..','..','docs');
const sfxPath = path.join(`${__dirname}`,'sfx');
const musicPath = path.join(`${__dirname}`,'music');

let mainWindow = null;
let debugWindow = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    height: 456,  // 469
    width: 776,
    useContentSize: true,
    resizable: false,
    autoHideMenuBar: true, 
    webPreferences: {
      preload: path.join(__dirname, 'e-preload.js'),
    },
  });

  mainWindow.loadFile('darkunknown.html');
}

app.whenReady().then(() => {
  ipcMain.on('resize', function(event, zoom) {
    if (zoom === 1) {
      mainWindow.setContentSize(776,456);
    } else if (zoom === 1.5) {
      mainWindow.setContentSize(1164,684);
    } else if (zoom === 2) {
      mainWindow.setContentSize(1552,912);
    } else if (zoom === 3) {
      mainWindow.setContentSize(2328,1368);
    }
  });

  ipcMain.on('open_debug', function() {
    debugWindow = new BrowserWindow({
      height:700,
      width: 500,
      useContentSize: true,
      resizeable: true,
      webPreferences: {
        preload: path.join(__dirname, 'e-d-preload.js'),
      },
  
    });
    
    debugWindow.loadFile('debugwindow.html');
  });

  ipcMain.on('sendDebug', function(event, txt) {
    debugWindow.webContents.send('sendDebug', txt);
  });

  ipcMain.on('debug_bottom', function(event) {
    debugWindow.webContents.send('debug_buttom');
  });
  
  ipcMain.on('debug_clear', function(event) {
    debugWindow.webContents.send('debug_clear');
  });
  
  ipcMain.on('debug_new_turn', function(event, serialid) {
    debugWindow.webContents.send('debug_new_turn', serialid);
  });

  ipcMain.on('toggle_dev', function(event) {
    mainWindow.webContents.openDevTools(); 
  });
  
  ipcMain.on('create_dir', function(event) {
    function createDirectory(directory) {
      //    const directory = path.normalize(directoryPath);
        
      return new Promise((resolve, reject) => {
        fs.stat(directory, (error) => {
          if (error) {
            if (error.code === 'ENOENT') {
              fs.mkdir(directory, (error) => {
                if (error) {
                  reject(error);
                } else {
                  resolve(directory);
                }
              });
            } else {
              reject(error);              }
          } else {
            resolve(directory);
          }
        });
      });
    }
          
    createDirectory(savePath).then((path) => {
//      console.log(`Successfully created directory: '${path}'`);
      try {
        fs.readFileSync(`${savePath}/save3`,'utf8');
      } catch(err) {
        if (err.message.indexOf("no such file") !== -1) {
          let saves = [];
          for (let i=0;i<=9;i++) {
            saves[i] = {datestamp: 0, charname:"",loc:"",graphic:""};
            let saveslot = "save" + i;
            fs.writeFileSync(`${savePath}/${saveslot}`, JSON.stringify(saves[i]));
          }

          let settings = {mvol: 1, fxvol: 1, loop: true, ambient: true, zoom: 2};
          fs.writeFileSync(`${savePath}/settings`, JSON.stringify(settings));
          console.log("Initialized saved games.");    
        } else {
          console.log("Unknown error with saved games:");
          console.log(err.message);
        }
      }
      // populate saveIndex
      let saveIndex = [];
      for (let i=0;i<=9;i++) {
        saveIndex[i] = {datestamp: 0, charname:"",loc:"",graphic:""};
        let file = fs.readFileSync(`${savePath}/save${i}`,'utf8');
        if (file) {
          file = JSON.parse(file);
          let stats = fs.statSync(`${savePath}/save${i}`);
          saveIndex[i]["datestamp"] = stats.mtimeMs;
          saveIndex[i]["charname"] = file.charname;
          saveIndex[i]["loc"] = file.loc;
          saveIndex[i]["graphic"] = file.graphic;
          saveIndex[i]["timeplayed"] = file.timeplayed;
        }
      }
      mainWindow.webContents.send('sendSaveIndex', saveIndex);
    }).catch((error) => {
      console.log(`Problem creating directory: ${error.message}`)
    });
  });
  
  ipcMain.on('write_save', function(event,params) {
    fs.writeFileSync(`${savePath}/save${params.idx}`, params.serialized);
  });

  ipcMain.on('load_save', function(event,idx) {
    let loadsave = fs.readFileSync(`${savePath}/save${idx}`,'utf8');
    mainWindow.webContents.send('sendLoad', loadsave);
  });

  ipcMain.on('write_settings', function(event,params) {
    fs.writeFileSync(`${savePath}/settings`, JSON.stringify(params));
  });
  
  ipcMain.on('load_settings', function(event) {
    let loadsave;
    try {
      loadsave = JSON.parse(fs.readFileSync(`${savePath}/settings`,'utf8'));
    } catch(err) {
      if (err.message.indexOf("no such file") !== -1) {
        loadsave = {mvol: 1, fxvol: 1, loop: true, ambient: true, zoom: 2};
        fs.writeFileSync(`${savePath}/settings`, JSON.stringify(loadsave));
        console.log("Initialized settings games.");    
      } else {
        console.log("Unknown error with settings games:");
        console.log(err.message);
      }
    }

    mainWindow.webContents.send('sendSettings', loadsave);
  });

  ipcMain.on('write_error', function(event,params) {
    fs.writeFileSync(`${savePath}/err.log`, params);
  });

  ipcMain.on('open_docs', function(event,params) {
    let docname = "";
    if (params === 1) { docname = "cloth-map.png"; }
    else if (params === 2) { docname = "Player Reference Guide.pdf"; }
    else { docname = "Sage's Almanac.pdf"; }

    shell.openPath(`${docsPath}/${docname}`);
  });


  createWindow()
})

app.on('window-all-closed', () => {
  app.quit()
})

//ipcMain.on('toggle_dev', function() {
//  mainWindow.webContents.openDevTools();
//});

ipcMain.on('load_audio', function(event,idx) {
  let content = fs.readFileSync(`resources/app.asar/${idx}`);
  mainWindow.webContents.send('sendAudio', {content: content, name: idx});
});

ipcMain.on('load_music', function(event,idx) {
  let content = fs.readFileSync(`resources/app.asar/${musicPath}/${idx}`);
  mainWindow.webContents.send('sendMusic', content);
});
