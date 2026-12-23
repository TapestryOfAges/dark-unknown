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

  let context = new AudioContext();
  let source = context.createBufferSource();
  let gainnode = context.createGain();
  gainnode.connect(context.destination);
  source.connect(gainnode);

  let arraybuff = toArrayBuffer(ambientsfx[DUSound[sounddesc]]);
  context.decodeAudioData(arraybuff, function(result) {

    // if (ambient.hasOwnProperty("status")) {
    //   if (ambient.status === "start") {
    //     // this shouldn't be possible
    //     console.log("AMBIENT: Starting while starting.");
    //     if (ambient.name === sounddesc) { 
    //       // start and same
    //       return;
    //     } else {
    //       // start and different
    //       // don't do anything here, the next Inc for the old sound will respond to the change
    //     }
    //   } else if (ambient.status === "inc") {
    //     if (ambient.name === sounddesc) { 
    //       // inc and same
    //       return;
    //     } else {
    //       // inc and different
    //       // don't do anything here, the next Inc for the old sound will respond to the change
    //     }
    //   } else if (ambient.status === "dec") { // dec
    //     if (ambient.name === sounddesc) {
    //       // dec and same
    //       // don't do anything, just start the new sound and let the dec that is running see that the same song has started and cut out
    //     } else {
    //       // dec and diff
    //       // don't do anything, start the new sound and let the dec finish running
    //     }
    //   } else {
    //     console.log("AMBIENT: starting while status is playing");
    //     if (ambient.name === playing.name) {
    //       console.log("AMBIENT: starting playing a sound that is already playing. Returning.");
    //       return;
    //     } else {
    //       console.log("AMBIENT: Starting to play while another sound is playing. Set that sound to dec.");
    //       DecAmbientRawVol(ambient.playing);
    //     }
    //   }
    // }

//    ambient = { name: sounddesc, status: "start" };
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
  // if (ambient.status === "start") {
  //   console.log("AMBIENT: In INC, coming from Start");
  //   if (ambient.name === playing.name) { 
  //     // Expected, go on. 
  //   } else {
  //     // ramping up but another sound has started. Bail
  //     console.log("AMBIENT: starting sound is not this sound, taper off.");
  //     DecAmbientRawVol(playing,0);
  //     return;
  //   }
  // } else if (ambient.status === "inc") {
  //   console.log("AMBIENT: In INC, current status is INC.");
  //   if (setstatus) { console.log("Somehow here with setstatus?"); }
  //   if (ambient.name === playing.name) {
  //     if (setstatus) {
  //       // first time in for this file, but somehow the status is INC
  //       // bail out because there is a second version of this going on at the same time?
  //       console.log("AMBIENT: Duplicate ambient noise? Returning to allow second version to handle the incrementing.");
  //       return;
  //     } else {
  //       // doing what I do- this is a later rep, still working on the right thing
  //     }
  //   } else {
  //     console.log("AMBIENT: incrementing sound is not this sound, taper off.");
  //     if (setstatus) { console.log("AMBIENT: THIS REALLY, REALLY SHOULDN'T HAPPEN"); }
  //     DecAmbientRawVol(playing,0);
  //     return;
  //   }
  // } else if (ambient.status === "dec") {
  //   console.log("AMBIENT: In INC, coming from Dec");
  //   if (setstatus) { console.log("AMBIENT: Somehow here with setstatus? SHOULD NEVER HAPPEN"); }
  //   if (ambient.name === playing.name) { 
  //     // that's this, but there is a more recent call to dec it. Let that run.
  //     return;
  //   } else {
  //     // there is a more recent sound, which is being decced. Soften this one, too.
  //     DecAmbientRawVol(playing,0);
  //     return;
  //   }
  // } else { 
  //   console.log("AMBIENT: In inc, current status is playing.");
  //   if (ambient.name === playing.name) {
  //     console.log("AMBIENT: same file: should already be at max volume, just exit.");
  //     return;
  //   } else {
  //     console.log("AMBIENT: Different file is playing. Set it to fade.");
  //     DecAmbientRawVol(ambient.playing,0);
  //   }
  // }

//  if (playing.name === ambient.name) {  // should always be true after gauntlet above
  if (playing.name === PC.getHomeMap().getTile(PC.getx(),PC.gety()).getLocalSound()) {  // the sound playing is the ambient sound generated from this space
    // if (setstatus) {
    //   ambient.status = "inc"; 
    // }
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
  // if ((ambient.status === "start") || (ambient.status === "inc")) {
  //   console.log(`AMBIENT: In Dec, current status is ${ambient.status}`);
  //   if (ambient.name === playing.name) { 
  //     // apparently, most recent thing is this sound started playing again. Bail, let the newer edition handle things
  //     console.log("AMBIENT: Same sound. Bailing.");
  //     return;
  //   } else {
  //     // starting a new thing, just do what we're doing
  //     console.log("AMBIENT: Different sound. Keep fading mine, let that one do its thing.");
  //   } 
  // } else if (ambient.status === "dec") {
  //   console.log("AMBIENT: In dec, current status is dec. Doesn't matter whether same or different, keep fading this one.");
  // } else {
  //   console.log("AMBIENT: In dec, current status is playing. Doesn't matter whether same or different, keep fading this one.");
  // }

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