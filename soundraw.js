"use strict";

// much knowledge taken from stackoverflow: https://stackoverflow.com/questions/29882907/how-to-seamlessly-loop-sound-with-web-audio-api

function PreloadAmbients() {
  let ambientlist = ["sfx_whirlpool", "sfx_portal_ambient", "sfx_fountain_splash", "sfx_ocean_waves", "sfx_bubbling_lava", "sfx_fire_crackle", "sfx_waterfall"];
  for (let i=0;i<ambientlist.length;i++) {
    console.log(`Call to load ${ambientlist[i]}`);
    let loadsound = DUSound[ambientlist[i]];
    OutOfContext.fetch_sound(loadsound);
  }
}

OutOfContext.onGetSound((event, params) => {
  let buffer = params.content;
  let soundname = params.name;
  console.log(`Received buffer for ${soundname}`);
//  let arraybuff = toArrayBuffer(buffer);
  ambientsfx[soundname] = buffer;
});

function DUPlayAmbientRaw(sounddesc) {
  ambient = { name: sounddesc };

  let context = new AudioContext();
  let source = context.createBufferSource();
  let gainnode = context.createGain();
  gainnode.connect(context.destination);
  source.connect(gainnode);

  let arraybuff = toArrayBuffer(ambientsfx[DUSound[sounddesc]]);
  context.decodeAudioData(arraybuff, function(result) {
    source.buffer = result;
    gainnode.gain.value = 0;
    source.start(0);
    source.loop = true;
    let playing = {context: context, source: source, gainnode: gainnode, name: ambient.name};
    ambient.song =  playing; 
    setTimeout(function() { IncAmbientRawVol(playing); }, 500);
  });
}

function IncAmbientRawVol(playing) {
  if (playing.name === ambient.name) {
    if (playing.gainnode.gain.value < DU.settings.getSetting("sound")/10) {
      playing.gainnode.gain.value = Math.min(playing.gainnode.gain.value + .05, DU.settings.getSetting("sound")/10);
      if (playing.gainnode.gain.value < DU.settings.getSetting("sound")/10) {
        setTimeout(function() { IncAmbientRawVol(playing); }, 110);
      }
    }
  }
}

function DecAmbientRawVol(playing) {
  if (playing) {
    if (playing.gainnode.gain.value > 0) {
      playing.gainnode.gain.value = Math.max(playing.gainnode.gain.value - .05, 0);
      setTimeout(function() { DecAmbientRawVol(playing); }, 110);
    } else {
      playing.source.stop();
      playing.context.close();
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