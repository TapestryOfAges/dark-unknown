"use strict";

// stackoverflow: https://stackoverflow.com/questions/29882907/how-to-seamlessly-loop-sound-with-web-audio-api
function DUPlayRaw(src) {
  //this is the webaudio loooooppppppp
  //enter url in the next line
  var url  = 'sfx/Fire 2.wav';

  /* --- set up web audio --- */
  //create the context
  var context = new AudioContext();
  //...and the source
  var source = context.createBufferSource();
  //connect it to the destination so you can hear it.
  source.connect(context.destination);

  /* --- load buffer ---  */
  //var request = new XMLHttpRequest();
  let request = new FileReader();
  //open the request
//  request.open('GET', url, true); 
  //webaudio paramaters
  //request.responseType = 'arraybuffer';
  //Once the request has completed... do this
  request.onload = function() {
      context.decodeAudioData(request.result, function(result) {
          /* --- play the sound AFTER the buffer loaded --- */
          //set the buffer to the response we just received.
          source.buffer = result;
          //start(0) should play asap.
          source.start(0);
          source.loop = true;
      }, function () { console.error('The request failed.'); } );
  }
  //Now that the request has been defined, actually make the request. (send it)
  //request.send();
  request.readAsArrayBuffer(url);
}


function testRawSound() {
  OutOfContext.fetch_sound("whirlpool.ogg");
}

function DUPlayAmbientRaw(sound) {
  ambient = { name: sound };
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
  console.log("inc");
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
  console.log("dec");
  if (playing.gainnode.gain.value > 0) {
    playing.gainnode.gain.value = Math.max(playing.gainnode.gain.value - .05, 0);
    setTimeout(function() { DecAmbientRawVol(playing); }, 110);
  } else {
    playing.source.stop();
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