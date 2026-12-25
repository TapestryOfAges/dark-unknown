"use strict";

//const fs = require("fs");
//const path = require("path");

//const savePath = path.join(`${__dirname}`,'..','..','saves');

let saveIndex = [];

//{
  // found on stackoverflow: https://stackoverflow.com/questions/13696148/node-js-create-folder-or-use-existing
//  function createDirectory(directory) {
//    const directory = path.normalize(directoryPath);
  
//    return new Promise((resolve, reject) => {
//      fs.stat(directory, (error) => {
//        if (error) {
//          if (error.code === 'ENOENT') {
//            fs.mkdir(directory, (error) => {
//              if (error) {
//                reject(error);
//              } else {
//                resolve(directory);
//              }
//            });
//          } else {
//            reject(error);
//          }
//        } else {
//          resolve(directory);
//        }
//      });
//    });
//  }
    
//  createDirectory(savePath).then((path) => {
//    console.log(`Successfully created directory: '${path}'`);
//    try {
//      fs.readFileSync(`${savePath}/save3`,'utf8');
//    } catch(err) {
//      if (err.message.indexOf("no such file") !== -1) {
//        gamestate.initializeSaveGames();
//        console.log("Initialized saved games.");    
//      } else {
//        console.log("Unknown error with saved games:");
//        console.log(err.message);
//      }
//    }
//    // populate saveIndex
//    for (let i=0;i<=9;i++) {
//      saveIndex[i] = {datestamp: 0, charname:"",loc:"",graphic:""};
//      let file = fs.readFileSync(`${savePath}/save${i}`,'utf8');
//      if (file) {
//        file = JSON.parse(file);
//        let stats = fs.statSync(`${savePath}/save${i}`);
//        saveIndex[i]["datestamp"] = stats.mtimeMs;
//        saveIndex[i]["charname"] = file.charname;
//        saveIndex[i]["loc"] = file.loc;
//        saveIndex[i]["graphic"] = file.graphic;
//        saveIndex[i]["timeplayed"] = file.timeplayed;
//      }
//    }
//  }).catch((error) => {
//    console.log(`Problem creating directory: ${error.message}`)
//  }); 
//}

OutOfContext.onGetSaveIndex((event,value) => {
  saveIndex = value;
});

OutOfContext.create_dir();

function GameSettings() {
  this.music = 0;
  this.sound = 0;
  this.ambientsound = true;
  this.loopmusic = true;
  this.zoom = 0;
}
GameSettings.prototype = new Object();

GameSettings.prototype.setSettings = function(settings) {
  this.music = settings.mvol;
  this.sound = settings.fxvol;
  this.ambientsound = settings.ambient;
  this.loopmusic = settings.loop;
  this.zoom = settings.zoom;
}

GameSettings.prototype.saveSettings = function() {
  let setting = {
    mvol: this.music, 
    fxvol: this.sound, 
    loop: this.loopmusic, 
    ambient: this.ambientsound, 
    zoom: this.zoom
  };
  OutOfContext.write_settings(setting);
}

GameSettings.prototype.getSetting = function(which) {
  return this[which];
}

GameSettings.prototype.setSetting = function(which,what) {
  if (this.hasOwnProperty(which)) {
    this[which] = what;
    return true;
  } 
  return false;
}

function Gameflags() {
  this.music = 0;
  this.sound = 1;
  this.tablet = 0;
  this.autosave = 0;
  this.negate = {};
  this.karma = 0;
  this.potionmatrix = {};
  
  this.getFlag = function(flag) { return this[flag]; }
  this.setFlag = function(flag, val) { this[flag] = val; return this[flag]; }
  this.deleteFlag = function(flag) { delete this[flag]; }
}
Gameflags.prototype = new Object();

let gamestate = new GameStateData();

function GameStateData() {
	this.mode = "null";
	this.turn = {};
	// player, NPC, null, target, conversation, anykey
}

GameStateData.prototype.loadTmp = function() {
  gamestate.setMode("null");
  PC.setx(13);
  PC.sety(19);

	PC.setPCName("Goldenflame");
	let themap;
	if (maps.getMap("ellusus")) {
	  themap = maps.getMap("ellusus");
	} else {
	  themap = new GameMap();
    themap = maps.addMap("ellusus");
	}
  let anothermap = new GameMap();
  anothermap = maps.addMap("pitdespair1");
	PC.setHomeMap(anothermap);
  let rats = localFactory.createTile("GiantBatNPC");
  anothermap.placeThing(12,20,rats);
  let rats2 = localFactory.createTile("GiantBatNPC");
  anothermap.placeThing(14,20,rats2);
  let rats3 = localFactory.createTile("GiantInsectsNPC");
  anothermap.placeThing(12,18,rats3);
  let rats4 = localFactory.createTile("GiantInsectsNPC");
  anothermap.placeThing(14,18,rats4);

  let dagger = localFactory.createTile("Dagger");
  PC.addToInventory(dagger, 1);
  PC.addGold(1000);
  PC.setEquipment("weapon",dagger);
  let armor = localFactory.createTile("ClothArmor");
  PC.addToInventory(armor, 1);
  PC.setEquipment("armor",armor);
  dagger = localFactory.createTile("Longsword");
  PC.addToInventory(dagger,1);
  
  // Let's add some of everything!
  // <meme>ADD ALL THE THINGS!</meme>
  dagger = localFactory.createTile("Longsword");
  PC.addToInventory(dagger,1);
  // Let's see if the quantity increases- it does now!
  PC.addToInventory(localFactory.createTile("LeatherArmor"),1);
  PC.addToInventory(localFactory.createTile("ChainArmor"),1);
  PC.addToInventory(localFactory.createTile("PlateArmor"),1);
  PC.addToInventory(localFactory.createTile("ExoticArmor"),1);
  PC.addToInventory(localFactory.createTile("Shortsword"),1);
  PC.addToInventory(localFactory.createTile("Mace"),1);
  PC.addToInventory(localFactory.createTile("Axe"),1);
  PC.addToInventory(localFactory.createTile("Halberd"),1);
  PC.addToInventory(localFactory.createTile("MagicSword"),1);
  PC.addToInventory(localFactory.createTile("Sling"),1);
  PC.addToInventory(localFactory.createTile("Bow"),1);
  PC.addToInventory(localFactory.createTile("Crossbow"),1);
  
	maps.addMapByRef(themap);
	if (themap.getLinkedMaps().length > 0) {
		for (let i = 0; i < themap.getLinkedMaps().length; i++) {
			if (themap.getLinkedMaps()[i] != "") {
				let anothermap = new GameMap();
				anothermap = maps.addMap(themap.getLinkedMaps()[i]);
			}
		}
	}
  PC.getHomeMap().placeThing(PC.getx(),PC.gety(),PC);
	let PCEvent = new GameEvent(PC);
	DUTime.addAtTimeInterval(PCEvent,.0001);
  startScheduler();
}

// eventually use var compressed = LZString.compressToUTF16(string); and string = LZString.decompressFromUTF16(localStorage.getItem("myData"));
// also, respect .nosave property
GameStateData.prototype.saveGame = function(flag) {
  gamestate.setMode("loadgame");
	let savedata = {};
	
	savedata.time = DUTime.getGameClock();   // no timeline- .copy needs to add a time field if an item is on the timeline
  savedata.gameflags = {};
  ExtendObject(true,savedata.gameflags,DU.gameflags);
	savedata.objs = {};
	savedata.maps = [];       // this turns into a list of names of maps, to be re-loaded on load
  savedata.mapedits = {};
	
  savedata.merchants = DU.merchants;
  savedata.events = {};
  savedata.convlog = [];
  savedata.karmalog = [];
  savedata.timeplayed = 0;
  savedata.version = DU.version;
  if (DU.starttime) {
    let d = new Date;
    let ms = d.getTime();
    ms = Math.floor(ms/1000);
    savedata.timeplayed = DU.gamelength + (ms - DU.starttime);
  }
  savedata.quests = JSON.stringify(questlog.log);
  if (beta) {
    savedata.convlog = JSON.stringify(convlog);
    savedata.karmalog = JSON.stringify(karmalog);
  }

	Listener.clearListeners(); // clear out unneeded listeners
  let currlisteners = Listener.listeners.getAll();
  for (let i=0;i<currlisteners.length;i++) {
    let val=currlisteners[i];
	  savedata.events[val.name] = {};
	  savedata.events[val.name].listenforname = val.listenforname;
	  savedata.events[val.name].flagsreq = val.flagsreq;
	  savedata.events[val.name].linkedtomap = val.linkedtomap;
	}
  savedata.mapmagic = JSON.stringify(mapmagic);
  for (let idx in DU.maps.data) {
    let val = DU.maps.data[idx];
	  savedata.maps.push(idx);
	  
    if (DU.maps.data[idx].edited) {
      let edits = {};
      edits.exitToMap = DU.maps.data[idx].getExitToMap();
      edits.exitToX = DU.maps.data[idx].getExitToX();
      edits.exitToY = DU.maps.data[idx].getExitToY();
      edits.returnInfused = DU.maps.data[idx].getReturnInfused();
      savedata.mapedits[idx] = edits;
    }

	  // save features
	  let mapfeatures = val.features.getAll();
    DebugWrite("saveload", "<br /><span style='font-weight:bold'>Copying " + mapfeatures.length + " features from map " + idx + "</span><br />");
    for (let i=0;i<mapfeatures.length;i++) {
      let feaval = mapfeatures[i];
	    if (!feaval.nosave) {
        let copies = feaval.copy();
        for (let copidx in copies) {
          let copval = copies[copidx];
	        DebugWrite("saveload", "<br /><span style='font-weight:bold'>!Adding " + copval.name + " to save object!</span><br />");
	        savedata.objs[copval.serial] = copval;
	      }
	    }
	  }
	  
	  // save NPCs
	  let mapnpcs = val.npcs.getAll();
    DebugWrite("saveload", "<br /><span style='font-weight:bold'>Copying " + mapnpcs.length + " NPCs from map " + idx + "</span><br />");
    for (let i=0;i<mapnpcs.length;i++) {
      let npcval = mapnpcs[i];
	    if (!npcval.nosave) {
	      let copies = npcval.copy();
  	    // note- this is going to explode gloriously if I have a closed loop anywhere other than to and from maps
        // so far so good though!
        for (let copidx in copies) {
          let copval = copies[copidx];
	        DebugWrite("saveload", "<br /><span style='font-weight:bold'>!Adding " + copval.name + " to save object!</span><br />");
	        savedata.objs[copval.serial] = copval;
	      }
	    } 
	  }
	}
	
	// save the PC!
  let copies = PC.copy();
  for (let copidx in copies) {
    let copval = copies[copidx];
    if ((copval.name === "PC") && (!copval.traceback.includes("timeline"))) {
      // second check because PC is not on the timeline if saving during their turn, 
      // but is if the character is being created
      copval.timestamp = savedata.time;
      copval.traceback.push("timeline");
    }
    savedata.objs[copval.serial] = copval;
	}

  savedata.datestamp = Date.now();
  savedata.charname = PC.getPCName();
  savedata.loc = PC.getHomeMap().getSaveName();
  savedata.graphic = PC.getGraphicArray();
  let serialized = JSON.stringify(savedata);
	
	DebugWrite("saveload", "<br /><br /><p>" + serialized + "</p><br />");
	
	if (flag === 'external') {
	  let savescreen = window.open('','savescreen');
    if (savescreen) {
  	  savescreen.document.write(serialized);
	    savescreen.document.close();
    } else {
      maintext.addText("<span style='sysconv'>Unable to open new window for save export.</span>");
    }
  }	else {
//    fs.writeFileSync(`${savePath}/save${flag}`, serialized);
    OutOfContext.write_save([flag,serialized]);
//    localStorage["save"+flag] = serialized;
    saveIndex[flag].datestamp = Date.now();
    saveIndex[flag].timeplayed = savedata.timeplayed;
    saveIndex[flag].charname = PC.getPCName();
    saveIndex[flag].loc = PC.getHomeMap().getSaveName();
    saveIndex[flag].graphic = PC.getGraphicArray();
//    localStorage.saveIndex = JSON.stringify(saveidx);
  }
  return savedata.timeplayed;
}

GameStateData.prototype.initializeSaveGames = function() {
  let saves = [];
  for (let i=0;i<=9;i++) {
    saves[i] = {datestamp: 0, charname:"",loc:"",graphic:""};
    let saveslot = "save" + i;
//    fs.writeFileSync(`${savePath}/${saveslot}`, "");
    OutOfContext.write_save(i, "");
//    localStorage[saveslot] = "";
  }
  saveIndex = saves;
//  localStorage.saveIndex = JSON.stringify(saves);
}

GameStateData.prototype.getLatestSaveIndex = function() {
  let lastIdx = 0;
  let lastDate = 0;
  //localStorage.saveIndex; 
  for (let i=1;i<=9;i++) {
    if (saveIndex[i].datestamp > lastDate) {
      lastIdx = i;
      lastDate = saveIndex[i].datestamp;
    }
  }
  if (!saveIndex[lastIdx].charname) { lastIdx = -1; }
  return lastIdx;
}

GameStateData.prototype.loadGame = function(idx) {
  gamestate.setMode("loadgame");
  DebugWrite("saveload", "<p><span style='font-weight:bold'>Start load procedure from slot " + idx + ":</span><br />");
  OutOfContext.load_game(idx);
}


OutOfContext.onLoadData((event,serialized) => {

  DebugWrite("saveload", "<br /><br /><p>" + serialized + "</p><br />");
  let savedata = JSON.parse(serialized);  
  saveiteration++;
  let universe = {};
  
  let loadmaps = {};
  DU.maps = new MapMemory();
  maps = DU.maps; // re-alias
  DU.DUTime = new Timeline(0);
  DUTime = DU.DUTime;
  DU.merchants = savedata.merchants;
  if (savedata.convlog) {
    convlog = JSON.parse(savedata.convlog);
    karmalog = JSON.parse(savedata.karmalog);
  }
  targetCursor = {};
  targetCursor.convprompts = {};
  targetCursor.convsaid = {};

  DU.gamelength = savedata.timeplayed;
  let d = new Date();
  let ms = d.getTime();
  DU.starttime = Math.floor(ms/1000); 
  questlog.log = JSON.parse(savedata.quests);
  DUTime.setGameClock(savedata.time);
  DU.gameflags = new Gameflags();
  ExtendObject(true,DU.gameflags,savedata.gameflags);
  Listener = new DUListener();
  
  if (savedata.mapmagic) {
    mapmagic = JSON.parse(savedata.mapmagic);
  } else {
    mapmagic = {};
  }

  nowplaying = {};  
  if (Object.keys(ambient).length) { // if ambient is not an empty object
    DecAmbientRawVol(ambient.song);
  }
  ambient = {};  
  let attaches = [];
  
  for (let idx in savedata.events) {
    let val = savedata.events[idx];
    let tmplistener = new DUEar();
    tmplistener.name = idx;
    tmplistener.listenforname = val.listenforname;
    tmplistener.linkedtomap = val.linkedtomap;
    tmplistener.flagsreq = val.flagsreq;
    Listener.addListener(tmplistener);
  }
    
  for (let idx in savedata.maps) {
    let val = savedata.maps[idx];
    //load all the maps
    loadmaps[val] = maps.addMap(val);
    DebugWrite("saveload", "Loaded map: " + val + "<br />");

    if (savedata.mapedits) {
      if (savedata.mapedits[val]) {
        loadmaps[val].edited = 1;
        loadmaps[val].setExitToMap(savedata.mapedits[val].exitToMap);
        loadmaps[val].setExitToX(savedata.mapedits[val].exitToX);
        loadmaps[val].setExitToY(savedata.mapedits[val].exitToY);
        loadmaps[val].setReturnInfused(savedata.mapedits[val].returnInfused);
      }
    }
  }
  
  DebugWrite("saveload", "<br /><h3>Done loading maps, on to objs...</h3>");
  
  // go through all the objects that were saved
  for (let idx in savedata.objs) {
    let val = savedata.objs[idx];
    // idx is the serial, val is the object with only saved properties
    let savename = val.name;
    DebugWrite("saveload", "Loading object: " + savename + ", serial # " + idx + "...<br />");
    let newobj = localFactory.createTile(savename);
    for (let svidx in val) {
      let svval = val[svidx];
      DebugWrite("saveload", "&nbsp;&nbsp;Loading property " + svidx + ", saving " + svval + "...<br />");
      newobj[svidx] = svval;
    }
    universe[idx] = newobj;
  }

  DebugWrite("saveload", "<br />SECOND RUN THROUGH LOADED OBJECTS<br />");
  let topserial = 1;
  for (let idx in universe) {
    let val = universe[idx];
    
    if (val.serial > topserial) { topserial = val.serial; }
    DebugWrite("saveload", "Processing object: " + val.name + ", serial # + " + idx + "...<br />SERIALIZED NEW VERSION: " + JSON.stringify(val) +"<br />");
    if (val.serial == 1) { PC = val; }

    if (val.spawned) {
      let spawnlist = val.spawned;
      val.spawned = new Collection();
      for (let spidx in spawnlist) {
        let spawnval = spawnlist[spidx];
        val.spawned.addTop(universe[spawnval]);
      }
    } 
    if (val.walkonscript) {
      mappages[val.homeMap][val.walkonscript](val);
    }
    if (val.equippedTo) {
      val.equippedTo = universe[val.equippedTo];
    }
    if (val.summoned) {
      val.summoned = universe[val.summoned];
    }
    if (val.linkedItem) {
      val.linkedItem = universe[val.linkedItem];
    }
    if (val.attachedTo) {
      val.attachedTo = universe[val.attachedTo];
    }
    if (val.hasOwnProperty("attachedParts")) {
      for (let i=0;i<val.attachedParts.length;i++) {
        val.attachedParts[i] = universe[val.attachedParts[i]];
      }
    }
    if (val.hasOwnProperty("occupants")) {
      for (let i=0;i<val.occupants.length;i++) {
        if (val.occupants[i] !== "") {
          val.occupants[i] = universe[val.occupants[i]];
        }
      }
    }
    if (val.inventory && !val.inventory.container) {
      // if it has inventory.container, it's a Collection, which means it wasn't overwritten from the loaded game and so is empty
      DebugWrite("saveload", val.name + " has an inventory, processing...");
      let inv = val.inventory;
      val.inventory = new Collection();
      for (let ii in inv) {
        let invval = inv[ii];
        DebugWrite("saveload", "adding " + universe[invval].name + "... ");
        val.addToInventory(universe[invval], 1);
      }
      DebugWrite("saveload", "<br />");
    } 
    if (val.spawnedBy) {
      DebugWrite("saveload", val.name + " was spawned by something, processing...");
      val.spawnedBy = universe[val.spawnedBy];
    }
    if (val.summonedBy) {
      DebugWrite("saveload", val.name + " was summoned by something, processing...");
      val.summonedBy = universe[val.summonedBy];
    }
    if (val.equipment && !val.equipment.container) {
      DebugWrite("saveload", val.name + " has equipment, processing...");
      let inv = val.equipment;
      val.equipment = {};
      let hasring = 0;
      for (let ii in inv) {
        let invval = inv[ii];
        let equipment = universe[invval];
        if (equipment.checkType("Armor")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          val.setEquipment("armor",equipment);
        }
        if (equipment.checkType("Weapon") && !equipment.checkType("Missile")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          val.setEquipment("weapon",equipment);
        }
        if (equipment.checkType("Missile")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          val.setEquipment("missile",equipment);
        }
        if (equipment.checkType("Amulet")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          val.setEquipment("amulet",equipment);
        }
        if (equipment.checkType("Circlet")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          val.setEquipment("circlet",equipment);
        }
        if (equipment.checkType("Ring")) {
          DebugWrite("saveload", "adding " + equipment.name + "... ");
          if (hasring) {
            val.setEquipment("ring2",equipment);
          } else {
            val.setEquipment("ring1",equipment);
            hasring = 1;
          }
        }

      }
      DebugWrite("saveload", "<br />");
    } 
    if (val.spellEffects && !val.spellEffects.container) {
      DebugWrite("saveload", val.name + " has spell effects, processing...");
      let inv = val.spellEffects;
      val.spellEffects = new Collection();
      for (let ii in inv) {
        let invval = inv[ii];
        // don't use addSpellEffect, as that activates it and will double the effect
        DebugWrite("saveload", "adding " + universe[invval].name + "... ");
        val.spellEffects.addBottom(universe[invval]);
        attaches.push(val);
      }
    } else {
      val.spellEffects = new Collection();
    }
    if (val.traceback) {
      for (let ii in val.traceback) {
        let ibval = val.traceback[ii];
        // things will have 0 (if in inventory or the like), 1 (on a map), or 2 (map and timeline) entries here
        if (ibval === "homeMap") {
          DebugWrite("saveload", "&nbsp;&nbsp;Setting home map to " + val.homeMap + "...<br />");
          loadmaps[val.homeMap].placeThing(val.x, val.y, val);
        }
        if (ibval === "timeline") {
          if (!val.timestamp && (val === PC)) { val.timestamp = savedata.time; }
          let newEvent = new GameEvent(val);
          DUTime.addAtTime(newEvent, val.timestamp);
          delete val.timestamp;
        }
        
      }
      delete val.traceback;
    }
    if (val.revealmimic) {
      delete val.revealmimic;
      RevealMimic(val);
    }
    if (val.name === "PC") {
      PC = val;
    }
    
  }

  if (attaches[0]) {
    DebugWrite("saveload", "<br />Adding circular refs to spelleffects:");
    for (let i=0;i<attaches.length;i++) {
      DebugWrite("saveload", "<br />Attaching to " + attaches[i].getName() + "... ");
      let thespells = attaches[i].getSpellEffects();
      if (thespells.length) {
        for (let j=0;j<thespells.length;j++) {
          DebugWrite("saveload", thespells[j].getName() + "... ");
          thespells[j].setAttachedTo(attaches[i]);
        }
      }
    }
  }

  for (let i in loadmaps) {
    let val = loadmaps[i];
    let checknpcs = val.npcs.getAll();
    for (let i=0;i<checknpcs.length;i++) {
      if ((typeof checknpcs[i].getLight === "function") && (checknpcs[i].getLight())) {
        val.moveThing(checknpcs[i].getx(),checknpcs[i].gety(),checknpcs[i]);
      }
    }
    let checkfeas = val.features.getAll();
    for (let i=0;i<checkfeas.length;i++) {
      if ((typeof checkfeas[i].getLight === "function") && (checkfeas[i].getLight())) {
        val.moveThing(checkfeas[i].getx(),checkfeas[i].gety(),checkfeas[i]);
      }
    }
  }
  PC.getHomeMap().moveThing(PC.getx(),PC.gety(),PC);
  
  maxserial = topserial;
  let topplatonic = eidos.getTopSerial();
  if (topplatonic > maxserial) { maxserial = topplatonic; }
  if (DU.gameflags.getFlag("act2")) {
    DUMusic["Dark Towne"] = "Towne";
  } else {
    DUMusic["Dark Towne"] = "Dark Towne";
  }
  if (DU.settings.getSetting("music")) {  
    if (DU.gameflags.getFlag("final_music")) {
      DUPlayMusic("Final");
    } else {
      let song = PC.getHomeMap().getMusic();
      DUPlayMusic(song);
    }
  }

  if (!savedata.version) { savedata.version = "0.10.3"; }
  const savever = savedata.version.split(".");
  if ((parseInt(savever[1]) < 10) || ((parseInt(savever[1]) === 10) && (parseInt(savever[2]) < 4))) {  // fix to versions prior to 0.10.4
    console.log("Upgrading save to 0.10.4.");
    let mmap = maps.getMap("ellusus");
    let fixtile = mmap.getTile(133,79);
    let fea = fixtile.getFeatures();
    let fixcave;
    for (let i=0;i<fea.length;i++) {
      if (fea[i].getName() === "Cave") { fixcave = fea[i]; }
    }
    if (fixcave) {
      console.log(`Old cave entrance coords: ${fixcave.enterx}, ${fixcave.entery}.`);
      fixcave.enterx = 30;
      fixcave.entery = 19;
      console.log(`New cave entrance coords: ${fixcave.enterx}, ${fixcave.entery}.`);
    } else {
      console.log("Couldn't find the cave to fix...?");
    }
  }
  if ((parseInt(savever[1]) < 10) || ((parseInt(savever[1]) === 10) && (parseInt(savever[2]) < 15))) {  // fix to versions prior to 0.10.15
    console.log("Upgrading save to 0.10.15.");
    if (DU.gameflags.getFlag("mvol")) { DU.gameflags.setFlag("mvol", DU.gameflags.getFlag("mvol")*10); }
    if (DU.gameflags.getFlag("svol")) { DU.gameflags.setFlag("svol", DU.gameflags.getFlag("svol")*10); }
  }
  if ((parseInt(savever[1]) < 11) || ((parseInt(savever[1]) === 11) && (parseInt(savever[2]) < 8))) {  // fix to versions prior to 0.11.8
    let paper = localFactory.createTile("AudachtaNemesosPage2");
    let uw = maps.getMap("underworld");
    
    console.log("Replacing lava.");
    let fea = uw.features.getAll();
    for (let i=0;i<fea.length;i++) {
      if (fea[i].getName() === "Lava") {
        if ( ((fea[i].gety() === 85) && ((fea[i].getx() >= 38) && (fea[i].getx()) <= 41)) ||
             ((fea[i].gety() === 86) && ((fea[i].getx() >= 37) && (fea[i].getx()) <= 43)) ||
             ((fea[i].gety() === 87) && ((fea[i].getx() >= 36) && (fea[i].getx()) <= 44)) ||
             ((fea[i].gety() === 88) && ((fea[i].getx() >= 35) && (fea[i].getx()) <= 44)) ||
             ((fea[i].gety() === 89) && ((fea[i].getx() >= 35) && (fea[i].getx()) <= 44)) ||
             ((fea[i].gety() === 90) && ((fea[i].getx() >= 36) && (fea[i].getx()) <= 44)) ||
             ((fea[i].gety() === 91) && ((fea[i].getx() >= 39) && (fea[i].getx()) <= 44)) ) {
          let lx = fea[i].getx();
          let ly = fea[i].gety();
          uw.deleteThing(fea[i]);
          let newlava = localFactory.createTile("Lava");
          uw.placeThing(lx,ly,newlava);
          newlava.activate("noreally");
        } else {
          let lx = fea[i].getx();
          let ly = fea[i].gety();
          uw.deleteThing(fea[i]);
          let newlava = localFactory.createTile("Lava");
          uw.placeThing(lx,ly,newlava);
          newlava.expiresTime = DUTime.getGameClock() + Dice.roll("1d20+20")*SCALE_TIME;
          newlava.activate("noreally");
        }
      }
    }
    
    uw.placeThing(45,114,paper);
  }
  if (DU.merchants["ashbourne"].stock[6].sid === SPELL_CONFUSION_ID) {
    DU.merchants["ashbourne"].stock[6].sid = SPELL_EMPOWER_ID;
    console.log("Updated Ashbourne's stock.");
  }

  ProcessAmbientNoise(PC.getHomeMap().getTile(PC.getx(),PC.gety()));
  startScheduler();
  StartPostLoad();
});

GameStateData.prototype.setMode = function(mode) {
	this.mode = mode;
}

GameStateData.prototype.getMode = function() {
	return this.mode;
}

GameStateData.prototype.setTurn = function(whoseturn) {
	this.turn = whoseturn;
}

GameStateData.prototype.getTurn = function() {
	return this.turn;
}
