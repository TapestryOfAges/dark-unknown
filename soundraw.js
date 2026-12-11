"use strict";

// much knowledge taken from stackoverflow: https://stackoverflow.com/questions/29882907/how-to-seamlessly-loop-sound-with-web-audio-api

function DUPlayAmbientRaw(sounddesc) {
  var sound = DUSound[sounddesc];
  ambient = { name: sounddesc };
  OutOfContext.fetch_sound(sound);
}

OutOfContext.onGetSound((event, buffer) => { 
  let context = new AudioContext();
  let source = context.createBufferSource();
  let gainnode = context.createGain();
  gainnode.connect(context.destination);
  source.connect(gainnode);

  let arraybuff = toArrayBuffer(buffer);
  context.decodeAudioData(arraybuff, function(result) {
    source.buffer = result;
    gainnode.gain.value = 0;
    source.start(0);
    source.loop = true;
    let playing = {context: context, source: source, gainnode: gainnode, name: ambient.name};
    ambient.song =  playing; 
    setTimeout(function() { IncAmbientRawVol(playing); }, 500);
  });
});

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