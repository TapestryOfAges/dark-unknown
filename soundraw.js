"use strict";

// much knowledge taken from stackoverflow: https://stackoverflow.com/questions/29882907/how-to-seamlessly-loop-sound-with-web-audio-api

function PreloadAmbients() {
  let ambientlist = ["sfx_whirlpool", "sfx_portal_ambient", "sfx_fountain_splash", "sfx_ocean_waves", "sfx_bubbling_lava", "sfx_fire_crackle", "sfx_waterfall"];
  for (let i=0;i<ambientlist.length;i++) {
  //  console.log(`Call to load ${ambientlist[i]}`);
    let loadsound = DUSound[ambientlist[i]];
    OutOfContext.fetch_sound(loadsound);
  }
}

OutOfContext.onGetSound((event, params) => {
  let buffer = params.content;
  let soundname = params.name;
  //console.log(`Received buffer for ${soundname}`);
//  let arraybuff = toArrayBuffer(buffer);
  ambientsfx[soundname] = buffer;
});

function DUPlayAmbientRaw(sounddesc) {

  let context = new AudioContext();
  let source = context.createBufferSource();
  let gainnode = context.createGain();
  gainnode.connect(context.destination);
  source.connect(gainnode);

  let arraybuff = toArrayBuffer(ambientsfx[DUSound[sounddesc]]);
  context.decodeAudioData(arraybuff, function(result) {

    if (ambient.name === sounddesc) { return; }  // This is already playing
    if (ambient.name) { // something is playing and it isn't this
      DecAmbientRawVol(ambient.song); 
    }
    ambient = { name: sounddesc };

    source.buffer = result;
    gainnode.gain.value = 0;
    source.start(0);
    source.loop = true;
    let playing = {context: context, source: source, gainnode: gainnode, name: ambient.name};
    ambient.song =  playing; 
    setTimeout(function() { IncAmbientRawVol(playing,1); }, 500);
  });
}

function IncAmbientRawVol(playing, setstatus) {
  if (playing.name === PC.getHomeMap().getTile(PC.getx(),PC.gety()).getLocalSound()) {  // the sound playing is the ambient sound generated from this space
    if (playing.gainnode.gain.value < DU.settings.getSetting("sound")/10) {
      playing.gainnode.gain.value = Math.min(playing.gainnode.gain.value + .05, DU.settings.getSetting("sound")/10);
      if (playing.gainnode.gain.value < DU.settings.getSetting("sound")/10) {
        setTimeout(function() { IncAmbientRawVol(playing,0); }, 110);
      } else {
        ambient.status = "playing";
      }
    }
  } else {
    DecAmbientRawVol(playing);
  }
}

function DecAmbientRawVol(playing, setstatus) {
  if (!PC.getHomeMap().getTile(PC.getx(),PC.gety()).getLocalSound()) {
    ambient = { name: "" };
  }
  if (playing && (playing.name !== PC.getHomeMap().getTile(PC.getx(),PC.gety()).getLocalSound())) {
    if (setstatus) { 
//      ambient.status = "dec"; 
      ambient = {};  // we only do this if we were called by outside this file (ie, the player has moved off a sound source) and this sound isn't what's supposed to be playing
      // need to make sure this is called before any call to start a different sound
      // might need a check for playing === ambient.song?
    }
    if (playing.gainnode.gain.value > 0) {
      playing.gainnode.gain.value = Math.max(playing.gainnode.gain.value - .05, 0);
      setTimeout(function() { DecAmbientRawVol(playing); }, 110);
    } else {
      playing.source.stop();
      if (playing.context.state !== "closed") {
        playing.context.close();
      } else {
        console.log("would have closed, but it was already so.");
      }
    }
  }
}

function toArrayBuffer(buffer) {
  const arrayBuffer = new ArrayBuffer(buffer.length);
  const view = new Uint8Array(arrayBuffer);
  for (let i = 0; i < buffer.length; ++i) {
    view[i] = buffer[i];
  }
  return arrayBuffer;
}

function DUPlayMusicRaw(songname, loop) {
  nowplaying = { type: "raw", name: songname, song: null, loop: loop };
  OutOfContext.fetch_music(DUMusic[songname] + ".ogg");
}

OutOfContext.onGetMusic((event,params) => {
  let buffer = params.content;
  let soundname = params.name;
  if (`${DUMusic[nowplaying.name]}.ogg` !== soundname) { return; }

  let context = new AudioContext();
  let source = context.createBufferSource();
  let gainnode = context.createGain();
  gainnode.connect(context.destination);
  source.connect(gainnode);

  let arraybuff = toArrayBuffer(buffer);
  context.decodeAudioData(arraybuff, function(result) {
    source.buffer = result;
    gainnode.gain.value = DU.settings.getSetting("music")/10;
    source.start(0);
    source.loop = nowplaying.loop;
    delete nowplaying.loop;

    let playing = {context: context, source: source, gainnode: gainnode, name: nowplaying.name};
    nowplaying.song = playing;
  });
});

function DUStopMusicRaw() {
  nowplaying.song.source.stop();
  if (nowplaying.song.context.state !== "closed") {
    console.log("Would have closed music, but it was already closed.");
    nowplaying.song.context.close();
  }
  nowplaying = {};
}

function DUFadeOutRaw(sound,params) {
  nowplaying.fading = 1;
  if (nowplaying.song.gainnode.gain.value > 0) {
    console.log(nowplaying.song.gainnode.gain.value);
    nowplaying.song.gainnode.gain.value = Math.max(nowplaying.song.gainnode.gain.value - .05, 0);
    console.log(nowplaying.song.gainnode.gain.value);
    setTimeout(function() { DuFadeOutRawContinue(sound,params); }, 110);
  } else {
    console.log("Finished raw fadeout.");
    delete params.fade;
    DUStopMusicRaw();
    DUPlayMusic(sound,params);
  }
}

function DuFadeOutRawContinue(sound,params) {
  console.log(nowplaying.song.gainnode.gain.value);
  if (nowplaying.fading) {
    if (nowplaying.song.gainnode.gain.value > 0) {
      nowplaying.song.gainnode.gain.value = Math.max(nowplaying.song.gainnode.gain.value - .05, 0);
      setTimeout(function() { DuFadeOutRawContinue(sound,params); }, 110);
    } else {
      console.log("Finished raw fadeout.");
      delete params.fade;
      DUStopMusicRaw();
      DUPlayMusic(sound,params);
    }
  }
}