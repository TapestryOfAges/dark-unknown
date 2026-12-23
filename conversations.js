
"use strict";

function Conversation() {
  
}
Conversation.prototype = new Object();

// keep_talking values:
// 0  : conv ends
// 1  : normal conv
// 2  : [more]
// 3  : switch to buy
// 4  : switch to sell

Conversation.prototype.respond = function(speaker, keyword, skipahead) { 
  if (!targetCursor.hasOwnProperty("skipahead")) { targetCursor.skipahead = 0; }
  if (!skipahead) { skipahead = targetCursor.skipahead; }
  let flags_met;
  let necessary_item;
  let keep_talking = 0;
  if (!keyword) { keyword = "bye"; }
    
  keyword = keyword.toLowerCase();

  let checkkeyword = 1;
  let addtolog = { hasResponse: 1, flagsmet: "", itemsowned: ""};

  let re = /^[a-z]/;
  if (re.test(keyword)) { 
    keyword = keyword.slice(0,6);
  }

  let noshowmainspeaker = 0;
  let altspeaker = "";

  while (checkkeyword)  {
    flags_met = 1;
    if (!this.hasOwnProperty(keyword)) {
      keyword = "_confused";
      addtolog.hasResponse = 0;
    } else {
      targetCursor.convsaid[keyword] = 1;
    }
  
    let flags = this[keyword].flags;
    if (flags.hasOwnProperty("flags_met")) {
      if (flags.flags_met.indexOf("self_") !== -1) {
        let tmpflag = flags.flags_met.replace(/self_/, "");
        if (!speaker.flags[tmpflag]) { flags_met = 0; }
      }      
      else if (!DU.gameflags.getFlag(flags.flags_met)) { flags_met = 0; }  
      else { addtolog.flagsmet += " " + flags.flags_met; }
    }
    if (flags.hasOwnProperty("has_item")) {
      necessary_item = PC.checkInventory(flags.has_item);
      if (!necessary_item) { flags_met = 0; }
      else { addtolog.itemsowned += " " + flags.has_item; }
    }
    if (flags.hasOwnProperty("has_gold")) {
      if (PC.getGold() < parseInt(flags.has_gold)) { flags_met = 0; }
      else { addtolog.itemsowned += " gold"; }
    }
    if (flags.hasOwnProperty("has_condition")) {
      if (!PC.getSpellEffectsByName(flags.has_condition)) { flags_met = 0; }
      else { addtolog.flagsmet += " " + flags.has_condition; }
    }
    if (flags.hasOwnProperty("function_call")) {
      let funcval;
      let funcname = flags.function_call;
      if (flags.function_call.includes("-")) {
        let tmparray = flags.function_call.split("-");
        funcname = tmparray[0];
        funcval = tmparray[1];
      }
      if (typeof ConvTestFlags[funcname] === "function") {
        if (!ConvTestFlags[funcname](speaker, keyword, funcval)) {
          flags_met = 0;
        } else { addtolog.flagsmet += " " + flags.function_call; }
      } else { flags_met = 0; }
    }
    if (flags.hasOwnProperty("between_times")) {
      let times = flags.between_times.split("-");
      if (!CheckTimeBetween(times[0],times[1])) { flags_met = 0; }
      else { addtolog.flagsmet += " " + flags.between_times; }
    }

    if (this[keyword].responses[flags_met].indexOf("->") != -1) {
      let holder = this[keyword].responses[flags_met];
      holder = holder.replace(/\-\>/, "");
      keyword = holder;
    } else {
      checkkeyword = 0;
    }
    
  }
  
  let triggers = this[keyword].triggers[flags_met];
  if (triggers.hasOwnProperty("altspeaker") || (keyword === "_start") || (keyword === "look")) {
    noshowmainspeaker = 1;
//    console.log(noshowmainspeaker);
    if ((triggers.altspeaker !== 1) && (triggers.altspeaker !== "1")) { altspeaker = this[keyword].flags.altspeaker; }
  }  // this one trigger needs to be checked before speech 
  // Technically I should rewrite so this is neither a flag nor a trigger, but that's a much larger code refactor, and this hack should suffice

  if (beta) {
    if (!convlog[convlog.length-1].hasOwnProperty("hasResponse")) { 
      convlog[convlog.length-1].hasResponse = addtolog.hasResponse;
      convlog[convlog.length-1].flagsmet = addtolog.flagsmet;
      convlog[convlog.length-1].itemsowned = addtolog.itemsowned;
    }
  }
  keep_talking = this.say(speaker, this[keyword].responses[flags_met], skipahead, noshowmainspeaker, altspeaker);

  if (keep_talking === 2) { 
    targetCursor.keyword = keyword;
    targetCursor.skipahead = ++skipahead;
    return keep_talking; 
  }  // don't execute end of response triggers until actually at end of response
  targetCursor.keyword = "";
  targetCursor.skipahead = 0;
  // handle triggers
  triggers = this[keyword].triggers[flags_met];  // should be redundant, but just to be sure
  
  if (triggers.hasOwnProperty("give_item")) {
    let newitem = localFactory.createTile(triggers.give_item);
    PC.addToInventory(newitem,1);
    maintext.addText("<span class='sysconv'>You have obtained: " + newitem.getFullDesc() + ".</span>");
  }
  if (triggers.hasOwnProperty("take_item")) {
    let takeme = PC.checkInventory(triggers.take_item);
    if (takeme) {
      PC.removeFromInventory(takeme);
      maintext.addText("<span class='sysconv'>You no longer have one: " + takeme.getDesc() + ".</span>");
    }
  }
  if (triggers.hasOwnProperty("give_gold")) {
    PC.addGold(parseInt(triggers.give_gold));
    if (triggers.give_gold > 0) {
      maintext.addText("<span class='sysconv'>You have obtained: " + triggers.give_gold + " gold.</span>");
    } else {
      let amt = Math.abs(triggers.give_gold);
      maintext.addText("<span class='sysconv'>You have lost: " + amt + " gold.</span>");
    }
    DrawCharFrame();
  }
  if (triggers.hasOwnProperty("give_karma")) {
    PC.diffKarma(parseInt(triggers.give_karma));
    addToKarmaLog("Karma",triggers.give_karma,`Conversation with ${speaker}, saying ${keyword}.`);
  }
  if (triggers.hasOwnProperty("give_xp")) {
    PC.addxp(parseInt(triggers.give_xp));
    maintext.addText("<span class='sysconv'>You have gained: " + triggers.give_xp + " XP.</span>");
  }
  if (triggers.hasOwnProperty("yes_no")) {
    inputText.subcmd = "yn";
  }
  if (triggers.hasOwnProperty("set_flag")) {
    if (triggers.set_flag.indexOf("unset_") !== -1) {
      let tmpflag = triggers.set_flag.replace(/unset_/, "");
      if (tmpflag.indexOf("self_") !== -1) {
        tmpflag = tmpflag.replace(/self_/, "");
        if (speaker.flags[tmpflag]) {
          delete speaker.flags[tmpflag];
        }
      } else {
        if (DU.gameflags.getFlag(tmpflag)) {
          DU.gameflags.deleteFlag(tmpflag);
        }
      }
    } else {
      if (triggers.set_flag.indexOf("self_") !== -1) {
        let tmpflag = triggers.set_flag.replace(/self_/, "");
        speaker.flags[tmpflag] = 1;
      } else {
        DU.gameflags.setFlag(triggers.set_flag, 1);
      }
    
      // special cases
      if (typeof OnConvTriggers[triggers.set_flag] === "function") {
        let modkeep = OnConvTriggers[triggers.set_flag](speaker,keyword);
        if (modkeep) { keep_talking = modkeep; }
      }

    } 
  }
  if (triggers.hasOwnProperty("questlog")) {
    let logs = triggers["questlog"].split(",");
    for (let i=0;i<logs.length;i++) {
      let lognum = parseInt(logs[i]);
      questlog.activate(lognum);
    }
  }
  if (triggers.hasOwnProperty("questcomp")) {
    let logs = triggers["questcomp"].split(",");
    for (let i=0;i<logs.length;i++) {
      let lognum = parseInt(logs[i]);
      questlog.complete(lognum);
    }
  }
  if (triggers.hasOwnProperty("end_convo")) {
    if ((triggers.end_convo !== 1) && (triggers.end_convo !== "1")) {
      this.say(speaker, triggers.end_convo, 0, noshowmainspeaker, altspeaker);
      targetCursor.skipahead = 0;
    }
    maintext.addText(" ");
    if (keep_talking !== -1) {
      keep_talking = 0;
    }
  }
  if (triggers.hasOwnProperty("start_shop")) {
    if (HasStock(speaker.getMerch())) {
      let sell = DisplayWares(speaker);
    
      if (sell) {
        targetCursor.alreadyBought = {};
        keep_talking = 3; 
        // set up merchanting!
      }
    } else {
      keep_talking = this.say(speaker, this["_soldout"].responses[flags_met], skipahead, noshowmainspeaker, altspeaker);
      if (keep_talking !== 2) { targetCursor.skipahead = 0; }
    }

  }
  if (triggers.hasOwnProperty("start_sell")) {

    let selllist = [];
    selllist = GetSellBack(PC,speaker);
    
    if (selllist.length) {
      maintext.addText(" ");
      maintext.addText("This merchant will buy:");
      for (let i=0; i<selllist.length; i++) {
        maintext.addText(selllist[i]);
      }
    } else {
      let convo = targetCursor.talkingto.getConversation();
      maintext.addText(" ");
      let genderterms = targetCursor.talkingto.getGenderedTerms();
      maintext.addText("You have nothing " + genderterms.pronoun + " would like to buy.");
      let retval = PerformTalk(targetCursor.talkingto, convo, "bye");
      maintext.addText(retval["txt"]);
      maintext.setInputLine("&gt; ");
      maintext.drawTextFrame();
        
      if (retval["fin"] === 1) {
        PC.endTurn(retval["initdelay"]);
        targetCursor.alreadyEnded = 1;
        return;
      }
 
    }


    keep_talking = 4;
  }


  if ((keep_talking === 0) || (keep_talking === -1)) { HideTurnFrame(); }  
  return keep_talking;
  
}

Conversation.prototype.say = function(speaker, saywhat, skipahead, nospeaker, altspeaker) {
  let gterms = PC.getGenderedTerms();
  let pcname = PC.getPCName();
  let npcterms = speaker.getGenderedTerms();
  let npcname = speaker.getNPCName();
  let speakertext = speaker.getFullDesc();
  speakertext = speakertext.charAt(0).toUpperCase() + speakertext.slice(1);
  speakertext = "<span class='mainspeaker'>" + speakertext + "</span>: ";
  
  let foo = saywhat.match(/=(\w+)=/g);
  if (foo) {
    for (const term of foo) {
      let t2 = term.replace(/=/g, "");
      targetCursor.convprompts[t2] = 1;
    }
  }
  saywhat = saywhat.replace(/=(\w+)=/g, "<span style='color:cyan'>$1</span>");
  saywhat = saywhat.replace(/%FORMAL%/g, gterms.formal);
  saywhat = saywhat.replace(/%TITLED%/g, gterms.titled);
  saywhat = saywhat.replace(/%NAME%/g, pcname);
  saywhat = saywhat.replace(/%BR%/g, "<br />");
  if (DU.gameflags.getFlag("knows_" + speaker.conversation)) {
    saywhat = saywhat.replace(/%MYNAME%/g, npcname); 
  } else {
    saywhat = saywhat.replace(/%MYNAME%/g, "the " + speaker.getDesc());
  }
  saywhat = saywhat.replace(/%MYREALNAME%/g, npcname);
  saywhat = saywhat.replace(/%PRONOUN%/g, gterms.pronoun);
  saywhat = saywhat.replace(/%POSSESSIVE%/g, gterms.possessive);
  saywhat = saywhat.replace(/%POSSSING%/g, gterms.possessivesingular);
  saywhat = saywhat.replace(/%OBJ%/g, gterms.objective);
  saywhat = saywhat.replace(/%SIBLING%/g, gterms.sibling);
  saywhat = saywhat.replace(/%KIDDIE%/g, gterms.kiddie);
  saywhat = saywhat.replace(/%REFLEX%/g, gterms.reflexive);
  saywhat = saywhat.replace(/%SELF_PRONOUN%/g, npcterms.pronoun);
  saywhat = saywhat.replace(/%SELF_POSSESSIVE%/g, npcterms.possessive);
  saywhat = saywhat.replace(/%SELF_POSSSING%/g, npcterms.possessivesingular);
  saywhat = saywhat.replace(/%SYS%(.+?)%SYS%/g, "<span class='sysconv'>$1</span>");
  saywhat = saywhat.replace(/%MS%/g, speakertext);
  saywhat = saywhat.replace(/%AS:(.+?)%/g, "<span class='offspeaker'>$1</span>:");
  saywhat = saywhat.replace(/%DRK%(.+?)%DRK%/g, "<span class='daemontext'>$1</span>");

  let diffspeak = /\@\w+/.exec(saywhat);
  if (diffspeak) {
    diffspeak = diffspeak.replace(/\@/, "");
    if (diffspeak === "me") {
      if (IsObjectVisibleOnScreen(speaker)) {
        ShowTurnFrame(speaker);
      } else {
        HideTurnFrame();
      }
    } else {
      let findme = FindNPCByName(diffspeak,speaker.getHomeMap());
      if (findme) {
        ShowTurnFrame(findme);
      } else {
        DebugWrite("all", "Conversation with " + speaker.getNPCName() + " failed to find conversation partner. Trying to say: " + saywhat + " .<br />");
      }
    }
  }
  
  let speech = saywhat.split("%%");
  let skipped = "";
  let whospoke = "";
  if (!nospeaker) {
    whospoke = speakertext;
  }
  if (altspeaker) {
    whospoke = "<span class='altspeaker'>" + altspeaker + "</span>: ";
  }
  while (skipahead) {
    speech.shift();
    skipahead--;
    skipped = "<br />";
    whospoke = "";
  }
  speech[0] = speech[0].charAt(0).toUpperCase() + speech[0].slice(1);
  maintext.addText(whospoke + skipped + "<span class='conv'>" + speech[0] + "</span>");
  speech.shift();
  
  if (speech[0]) {
    return 2;  // has more to say, waiting on any keypress
  } 

  return 1; // full response
}


// Permitted flags: flag_set -- checks DU.gameflags to see if a flag has been set
//                  has_item -- checks PC inventory

// Permitted triggers: end_convo -- conversation ends after response given
//                     give_item, take_item -- alter the PC inventory
//                     set_flag -- set a flag
//                     start_shop -- change game state, do merchanty things
//                     start_sell -- change game state, sell stuff to merchant

function InnRoom(xc,yc,doors,innmap) {
  if (DU.settings.getSetting("music")) {
//    StopMusic();
    DUPlayMusic("Lullaby", {fade:1});
  }
  if (!innmap) { console.log("Replace innmap with PC's map.");  innmap = PC.getHomeMap(); }
  maintext.setInputLine("&gt;");
  maintext.drawTextFrame();

  FadeOut();
  setTimeout(function() {
    maintext.addText("ZZZZZZ...");
    if (DU.settings.getSetting("music")) {
      QueueMusic(PC.getHomeMap().getMusic());
    }
    while(doors[0]) {
      let inndoor = innmap.getTile(doors[0],doors[1]);
      inndoor = inndoor.getTopFeature();
      if (inndoor.open) {
        inndoor.use(PC,1);
      }
      doors.shift();
      doors.shift();
    }
    let pcacre = PC.getHomeMap().getTile(PC.getx(1),PC.gety(1));
    pcacre.executeWalkoffs(PC);
    if (innmap !== PC.getHomeMap()) { 
      MoveBetweenMaps(PC,PC.getHomeMap(), innmap, xc, yc);
    } else {
      innmap.moveThing(xc,yc,PC);
    }
    let feapile = innmap.getTile(xc,yc).features.getAll();
    for (let i=0;i<feapile.length;i++) {
      if (feapile[i].getName() === "BedHead") { feapile[i].walkon(PC); break; }
    }
    DUCamera.Draw(PC.getHomeMap(), PC.getx(),PC.gety(),PC);
    //DrawMainFrame("draw", PC.getHomeMap(), PC.getx(),PC.gety());
    PC.endTurn();
  }, 1500);

}

function OnConvTriggers() {};

OnConvTriggers["ash_password"] = function(speaker,keyword) {
  let door = PC.getHomeMap().getTile(25,21).getTopFeature();

  PC.getHomeMap().deleteThing(door);
  door = localFactory.createTile("Door");
  PC.getHomeMap().placeThing(25,21,door);
      
  // replicating a door's Use code without a user
  door.setGraphicArray(door.opengraphic);
  door.closedLOS = door.getBlocksLOSArray();
  let seethru = [];
  seethru[0] = 0;
  door.setBlocksLOSArray(seethru);
  door.addPassable(MOVE_WALK);
  DUPlaySound("sfx_open_door"); 
  door.open = 1;
			
  DUCamera.Draw(PC.getHomeMap(),PC.getx(),PC.gety(),PC);
  //DrawMainFrame("draw",PC.getHomeMap(),PC.getx(),PC.gety());
  DU.gameflags.deleteFlag("ash_password");
  
  return;
}

OnConvTriggers["spellbook"] = function(speaker,keyword) {
  PC.addSpell(SPELL_LIGHT_LEVEL,SPELL_LIGHT_ID); 
  return;
}

OnConvTriggers["king_heal"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("king_heal");
  PC.healMe(1000);
  let effects = PC.getSpellEffects();
  if (effects) {
    for (let i=0; i<effects.length; i++) {
      if (effects[i].getName() === "Poison") {
        effects[i].endEffect();
      }
      if (effects[i].getName() === "Disease") {
        effects[i].endEffect();
      }
    }
  }
  ShowEffect(PC, 1000, "spellsparkles-anim.gif", 0, COLOR_YELLOW);
  DrawCharFrame();
  
  return;
}

OnConvTriggers["hazel_cure"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("hazel_cure");
  let effects = PC.getSpellEffects();
  if (effects) {
    for (let i=0; i<effects.length; i++) {
      if (effects[i].getName() === "Poison") {
        effects[i].endEffect();
      }
      if (effects[i].getName() === "Disease") {
        effects[i].endEffect();
      }
    }
  }
  ShowEffect(PC, 1000, "spellsparkles-anim.gif", 0, COLOR_YELLOW);
  DrawCharFrame();
  
  return;
}

OnConvTriggers["train_int"] = function(speaker,keyword) {
  if (PC.gettp() === 0) {
    alert("Somehow training Int without any tp.");
  } else if ((PC.getBaseInt() < STAT_MAX) && (PC.gettp() > 0)) {
    PC.setBaseInt(PC.getBaseInt()+1);
    PC.setMaxMana(PC.getInt());
    PC.settp(PC.gettp()-1);
    maintext.addText("<span class='sysconv'>Your intelligence is now " + PC.getInt() + ".</span>");
  } else {
    maintext.addText("<span class='sysconv'>Your intelligence cannot be raised further by training.</span>");
  }
  if (PC.gettp() === 0) {
    DU.gameflags.deleteFlag("can_train");
  }
  DU.gameflags.deleteFlag("train_int");
  return;
}

OnConvTriggers["train_dex"] = function(speaker,keyword) {
  if (PC.gettp() === 0) {
    alert("Somehow training Dex without any tp.");
  } else if ((PC.getBaseDex() < STAT_MAX) && (PC.gettp() > 0)) {
    PC.setBaseDex(PC.getBaseDex()+1);
    PC.settp(PC.gettp()-1);
    maintext.addText("<span class='sysconv'>Your dexterity is now " + PC.getDex() + ".</span>");
  } else {
    maintext.addText("<span class='sysconv'>Your dexterity cannot be raised further by training.</span>");
  }
  if (PC.gettp() === 0) {
    DU.gameflags.deleteFlag("can_train");
  }
  DU.gameflags.deleteFlag("train_dex");
  return;
}

OnConvTriggers["train_str"] = function(speaker,keyword) {
  if (PC.gettp() === 0) {
    alert("Somehow training Str without any tp.");
  } else if ((PC.getBaseStr() < STAT_MAX) && (PC.gettp() > 0)) {
    PC.setBaseStr(PC.getBaseStr()+1);
    PC.settp(PC.gettp()-1);
    maintext.addText("<span class='sysconv'>Your strength is now " + PC.getStr() + ".</span>");
  } else {
    maintext.addText("<span class='sysconv'>Your strength cannot be raised further by training.</span>");
  }
  if (PC.gettp() === 0) {
    DU.gameflags.deleteFlag("can_train");
  }
  DU.gameflags.deleteFlag("train_str");
  return;
}

OnConvTriggers["inn_cl"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_cl");
  if (PC.getGold() < 7) {
    maintext.addText("You don't have enough gold!");
    return 1;
  } else {
    PC.addGold(-7);
    DrawCharFrame();
    let pronoun = "She";
    maintext.addText(pronoun + " takes you to your room.");
    InnRoom(23,17,[25,15,36,21]);
  }
  return -1;
}

OnConvTriggers["inn_swain"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_swain");
  if (PC.getGold() < 6) {
    maintext.addText("You don't have enough gold!");
    return 1;
  } else {
    PC.addGold(-6);
    DrawCharFrame();
    let pronoun = "She";
    maintext.addText(pronoun + " takes you to your room.");
    InnRoom(17,30,[20,30,23,23]);
  }
  return -1;
}

OnConvTriggers["inn_20_y"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_20_y");
  DU.gameflags.deleteFlag("inn_20");
  if (PC.getGold() < 5) {
    maintext.addText("You don't have enough gold!");
    return 1;
  } else {
    PC.addGold(-5);
    DrawCharFrame();
    let pronoun = "He";
    if (speaker.getNPCName() === "Sand") { pronoun = "She"; }
    maintext.addText(pronoun + " leads you to your room.");
//    targetCursor.inndest = {x: 93, y: 38};
//    setTimeout(function() { InnRoom(93,38,[91,38,88,29]); }, 50);
    InnRoom(93,38,[91,38,88,29]);
  }
  return -1;
}

OnConvTriggers["inn_onyx_y"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_onyx_y");
  DU.gameflags.deleteFlag("inn_onyx");
  if (PC.getGold() < 8) {
    maintext.addText("You don't have enough gold!");
    return 1;
  } else {
    PC.addGold(-8);
    DrawCharFrame();
    maintext.addText("He leads you to your room.");
//    targetCursor.inndest = {x: 14, y: 11};
//    setTimeout(function() { InnRoom(14,11,[13,9,10,12]); }, 50);
    InnRoom(14,11,[13,9,10,12]);
  }
  return -1;
}

OnConvTriggers["inn_25"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_25");
  delete speaker.flags["room"];

  let upstairs = maps.getMap("hildendain2");
  if (PC.getGold() < 10) {
    maintext.addText("You don't have enough gold!");
    return 1;
  } 
  PC.addGold(-10);
  DrawCharFrame();
//  targetCursor.inndest = {x: 23, y: 40};
//  setTimeout(function() { InnRoom(23,40,[27,42], upstairs); }, 50);
  InnRoom(23,40,[27,42], upstairs);
  
  return -1;
}

OnConvTriggers["inn_beldskae"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("inn_beldskae");

  let destmap = "beldskae2";
  if (PC.getHomeMap().getName() === "beldskae_saved") {
    destmap = "beldskae2_saved";
  }
  let upstairs = maps.getMap(destmap);
  PC.addGold(-50);
  DrawCharFrame();
//  targetCursor.inndest = {x: 39, y: 13};
//  setTimeout(function() { InnRoom(39,13,[38,15], upstairs); }, 50);
  InnRoom(39,13,[38,15], upstairs);

  if (PC.getHomeMap().getName() === "beldskae") {
    let roomdoor = PC.getHomeMap().getTile(32,25).getTopFeature();
    if (roomdoor.open) {
      roomdoor.use(PC,1);
    }
  }
  return -1;
}

OnConvTriggers["gambling"] = function(speaker,keyword) {
  PerformGambling();
}

OnConvTriggers["health_kylee"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("all_health")){
    CheckAllHealth();
  }
}

OnConvTriggers["health_garen"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("all_health")){
    CheckAllHealth();
  }
}

OnConvTriggers["health_warren"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("all_health")){
    CheckAllHealth();
  }
}

OnConvTriggers["health_dora"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("all_health")){
    CheckAllHealth();
  }
}

OnConvTriggers["shield_gotten"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("get_shield");
  DU.gameflags.deleteFlag("shield_gotten");
}

function CheckAllHealth() {
  if (DU.gameflags.getFlag("health_garen") && DU.gameflags.getFlag("health_kylee") && DU.gameflags.getFlag("health_warren") && DU.gameflags.getFlag("health_dora")) {
    DU.gameflags.setFlag("all_health", 1);
  }
}

OnConvTriggers["ash_get_book"] = function(speaker,keyword) {
  DU.gameflags.setFlag("ash_olcrann",1);
  let morebark = PC.checkInventory("OlcrannBark");
  if (morebark) {
    morebark.setQuantity(1);
    PC.removeFromInventory(morebark);
  }
  let ashmap = PC.getHomeMap(); // he has to be on the PC's map since they just talked to him
  let npcs = ashmap.npcs.getAll();
  let ash;
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getNPCName() === "Asharden") { ash = npcs[i]; }
  }
  if (!ash) { alert("Couldn't find Asharden to change his AI."); }
  else {
    ash.prevai = ash.getCurrentAI();
    ash.setCurrentAI("AshardenBook");
//    ash.setConversation("asharden_book");
    DebugWrite("plot", "Asharden's AI changes to AshardenBook.<br />");
  }        
}

OnConvTriggers["spellbook2"] = function(speaker,keyword) {
  PC.addSpell(SPELL_AUDACHTA_SCRIBE_LEVEL, SPELL_AUDACHTA_SCRIBE_ID);
}

OnConvTriggers["learned_palimpsest"] = function(speaker,keyword) {
  let strangemap = PC.checkInventory("MagicMapUnknown");
  strangemap.setDesc("Palimpsest Map");
  strangemap.longdesc = "A faded Palimpsest Map you found behind a bookshelf.";
}

OnConvTriggers["map_uncharged"] = function(speaker,keyword) {
  PC.removeFromInventory(PC.checkInventory("MagicMapUnknown"));
  PC.addToInventory(localFactory.createTile("MagicMapUncharged"),1);
}

OnConvTriggers["anna_return"] = function(speaker,keyword) {
  let annamap = PC.getHomeMap(); // she has to be on the PC's map since they just talked to her
  let npcs = annamap.npcs.getAll();
  let anna;
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getNPCName() === "Anna") { anna = npcs[i]; }
  }
  if (!anna) { alert("Couldn't find Anna to change her AI."); }
  else {
    if ((anna.getx() >= 5) && (anna.getx() <= 15) && (anna.gety() >= 42) && (anna.gety() <= 45)) {
      let feas = annamap.getTile(14,41).getFeatures();
      for (let i=0;i<=feas.length;i++) {
        if (feas[i].getName().includes("Door")) {
          feas[i].unlockMe();
        }
      }

    }
    anna.setSchedule("anna_leaves");
    anna.setCurrentScheduleIndex(0);
  }
}

OnConvTriggers["garrick_flipout"] = function(speaker,keyword) {
  let garrickmap = PC.getHomeMap();
  let npcs = garrickmap.npcs.getAll();
  let garrick;
  let aoife;
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getNPCName() === "Garrick") { garrick = npcs[i]; }
    if (npcs[i].getNPCName() === "Aoife") { aoife = npcs[i]; }
  }
  if (!garrick) { alert("Couldn't find Garrick to change his AI."); }
  else {
    garrick.setCurrentAI("GarrickAttack");
    DebugWrite("plot", "Garrick's AI changes to GarrickAttack.<br />");
    garrick.setHP(garrick.getHP()+20);
    garrick.specials.unkillable = 1;
    garrick.setAttitude("enraged");
  }
  if (!aoife) { alert("Couldn't find Aoife to change her AI."); }
  else {
    aoife.setCurrentAI("AoifeAttack");
    DebugWrite("plot", "Aoife's AI changes to AoifeAttack.<br />");
    let mace = localFactory.createTile("Shortsword");
    aoife.addToInventory(mace,1);
    aoife.setEquipment("weapon", mace);  // no longer actually a mace
    aoife.setAttitude("defensive");
    aoife.specials.unkillable = 1;
    // to set her back, just reset to PeaceAI
  }
}

OnConvTriggers["dave_ring"] = function(speaker,keyword) {
  if (!PC.checkInventory("RingOfEtherealFocus")) {
    questlog.activate(69);
  }
}

OnConvTriggers["chits_exchanged"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("exchange_chits")) {
    DU.gameflags.deleteFlag("exchange_chits");
  }
}

OnConvTriggers["kiba_rumor"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("kiba_question")) {
    DU.gameflags.deleteFlag("kiba_question");
  }
}

OnConvTriggers["franklin_karma"] = function(speaker,keyword) {
  DU.gameflags.setFlag("franklin_offered",1);
}

OnConvTriggers["franklin_debt_paid"] = function(speaker,keyword) {
  DU.gameflags.setFlag("franklin_debt_paid",DUTime.getGameClock());
}

OnConvTriggers["met_prince"] = function(speaker,keyword) {
  DU.gameflags.setFlag("knows_lance",1);
}

OnConvTriggers["knows_olivia"] = function(speaker,keyword) {
  DU.gameflags.setFlag("knows_olivia_naurglen",1);
}

OnConvTriggers["clear_gem_flags"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("clear_gem_flags");
  if (DU.gameflags.getFlag("cut_ruby")) {
    DU.gameflags.deleteFlag("cut_ruby");
  }
  if (DU.gameflags.getFlag("cut_small_ruby")) {
    DU.gameflags.deleteFlag("cut_small_ruby");
  }
  if (DU.gameflags.getFlag("cut_sapphire")) {
    DU.gameflags.deleteFlag("cut_sapphire");
  }
  if (DU.gameflags.getFlag("cut_gems")) {
    DU.gameflags.deleteFlag("cut_gems");
  }
}

OnConvTriggers["knows_horses"] = function(speaker,keyword) {
  DU.gameflags.setFlag("knows_feather",1);
  DU.gameflags.setFlag("knows_sunlight",1);
  DU.gameflags.setFlag("knows_emperor",1);
  DU.gameflags.setFlag("knows_graceful",1);
}

OnConvTriggers["knows_arlan"] = function(speaker,keyword) {
  DU.gameflags.setFlag("knows_elora",1);
}

OnConvTriggers["start_courier"] = function(speaker,keyword) {
  let worldmap = maps.getMap("ellusus");
  let npcs = worldmap.npcs.getAll();
  let courierexists = 0;
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getName() === "CourierGroup") { courierexists = 1; }
  }
  
  if (!courierexists) {
    let courier = localFactory.createTile("CourierGroup");
    worldmap.placeThing(28,102,courier);
    courier.setCurrentAI("CourierPath");
    DebugWrite("plot","Courier spawned.<br />");
  } else {
    DebugWrite("plot","Courier already exists.<br />");
  }
}

OnConvTriggers["teach_illusion"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("spellbook") && (PC.getLevel() >= 2) && (!PC.knowsSpell(SPELL_ILLUSION_LEVEL,SPELL_ILLUSION_ID))) {
    maintext.addText("Sirius teaches you Illusion!");
    PC.addSpell(SPELL_ILLUSION_LEVEL,SPELL_ILLUSION_ID);
  } else if (!DU.gameflags.getFlag("spellbook")) {
    maintext.addText('"Alas, you will need a spellbook, to properly learn."');
  } else if (PC.getLevel() === 1) {
    maintext.addText('"Alas, you may not yet be strong enough. Return when you have grown stronger!"');
  }
}

OnConvTriggers["learned_ww"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("spellbook") && (PC.getLevel() >= 2) && (!PC.knowsSpell(SPELL_WATER_WALK_LEVEL,SPELL_WATER_WALK_ID))) {
    maintext.addText("Ashbourne teaches you Water Walk!");
    PC.addSpell(SPELL_WATER_WALK_LEVEL,SPELL_WATER_WALK_ID);
  } else if (!DU.gameflags.getFlag("spellbook")) {
    maintext.addText('"Alas, you will need a spellbook, to properly learn. Though that makes me wonder however you got here..."');
    DU.gameflags.deleteFlag("learned_ww");
  } else if (PC.getLevel() === 1) {
    maintext.addText('"Alas, you may not yet be strong enough. Return when you have grown stronger!"');
    DU.gameflags.deleteFlag("learned_ww");
  }
}

OnConvTriggers["jharden_teaches"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("jharden_teaches");
  let taught = 0;
  let blocked = 0;
  if ((PC.getLevel() >= 2) && (!PC.knowsSpell(SPELL_CURE_LEVEL,SPELL_CURE_ID))) {
    maintext.addText("<span style='sysconv'>Jharden teaches you Cure Ailment!</span>");
    PC.addSpell(SPELL_CURE_LEVEL,SPELL_CURE_ID);
    taught = 1;
  }
  if ((PC.getLevel() >= 3) && (!PC.knowsSpell(SPELL_RETURN_LEVEL,SPELL_RETURN_ID))) {
    maintext.addText("<span style='sysconv'>Jharden teaches you Return!</span>");
    PC.addSpell(SPELL_RETURN_LEVEL,SPELL_RETURN_ID);
    taught = 1;
  }
  if ((PC.getLevel() >= 4) && (!PC.knowsSpell(SPELL_FIREBALL_LEVEL,SPELL_FIREBALL_ID))) {
    maintext.addText("<span style='sysconv'>Jharden teaches you Fireball!</span>");
    PC.addSpell(SPELL_FIREBALL_LEVEL,SPELL_FIREBALL_ID);
    taught = 1;
  }
  if ((PC.getLevel() >= 5) && (DU.gameflags.getFlag("spellbook2")) && (!PC.knowsSpell(SPELL_BLESSING_LEVEL,SPELL_BLESSING_ID))) {
    maintext.addText("<span style='sysconv'>Jharden teaches you Blessing!</span>");
    PC.addSpell(SPELL_BLESSING_LEVEL,SPELL_BLESSING_ID);
    taught = 1;
  } else if (!DU.gameflags.getFlag("spellbook2")) { blocked = 1; }
  if ((PC.getLevel() >= 6) && (DU.gameflags.getFlag("spellbook2")) && (!PC.knowsSpell(SPELL_PEER_LEVEL,SPELL_PEER_ID))) {
    maintext.addText("<span style='sysconv'>Jharden teaches you Peer!</span>");
    PC.addSpell(SPELL_PEER_LEVEL,SPELL_PEER_ID);
    taught = 1;
  } else if (!DU.gameflags.getFlag("spellbook2")) { blocked = 1; }
  if ((PC.getLevel() >= 7) && (DU.gameflags.getFlag("spellbook2")) && (!PC.knowsSpell(SPELL_MASS_CURSE_LEVEL,SPELL_MASS_CURSE_ID))) {
    maintext.addText('"This is a spell I have only just mastered myself!"');
    maintext.addText("<span style='sysconv'>Jharden teaches you Mass Curse!</span>");
    PC.addSpell(SPELL_MASS_CURSE_LEVEL,SPELL_MASS_CURSE_ID);
    taught = 1;
  } else if (!DU.gameflags.getFlag("spellbook2")) { blocked = 1; }
  if ((PC.getLevel() >= 8) && (DU.gameflags.getFlag("spellbook2")) && (!PC.knowsSpell(SPELL_STORM_LEVEL,SPELL_STORM_ID))) {
    maintext.addText('"This is a spell I have only just mastered myself!"');
    maintext.addText("<span style='sysconv'>Jharden teaches you Storm!</span>");
    PC.addSpell(SPELL_STORM_LEVEL,SPELL_STORM_ID);
    taught = 1;
  } else if (!DU.gameflags.getFlag("spellbook2")) { blocked = 1; }
  if (blocked && !taught) {
    maintext.addText('"I have taught you all that I will while you remain an apprentice."');
  } else if (!taught) {
    maintext.addText("<span style='sysconv'>Jharden has nothing to teach you.</span>");
  } else {
    DU.gameflags.deleteFlag("jharden_newspell");
  }
}

OnConvTriggers["ash_teaches"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("ash_teaches");
  DU.gameflags.deleteFlag("ash_newspell");
  let taught = 0;
  if ((PC.getLevel() >= 3) && (!PC.knowsSpell(SPELL_DISPEL_LEVEL,SPELL_DISPEL_ID))) {
    maintext.addText("<span style='sysconv'>Asharden teaches you Dispel!</span>");
    PC.addSpell(SPELL_DISPEL_LEVEL,SPELL_DISPEL_ID);
    taught = 1;
  }
  if ((PC.getLevel() >= 4) && (!PC.knowsSpell(SPELL_BLINK_LEVEL,SPELL_BLINK_ID))) {
    maintext.addText("<span style='sysconv'>Asharden teaches you Blink!</span>");
    PC.addSpell(SPELL_BLINK_LEVEL,SPELL_BLINK_ID);
    taught = 1;
  }
  if ((PC.getLevel() >= 5) && (!PC.knowsSpell(SPELL_SUMMON_ALLY_LEVEL,SPELL_SUMMON_ALLY_ID))) {
    maintext.addText("<span style='sysconv'>Asharden teaches you Summon Ally!</span>");
    PC.addSpell(SPELL_SUMMON_ALLY_LEVEL,SPELL_SUMMON_ALLY_ID);
    taught = 1;
  }
  if (!taught) {
    maintext.addText("<span style='sysconv'>Asharden has nothing to teach you.</span>");
  }  
}

OnConvTriggers["open_bdc_gate"] = function(speaker,keyword) {
  DU.gameflags.setFlag("been_in_bdc",1);
  DU.gameflags.deleteFlag("open_bdc_gate");
  if (DU.gameflags.getFlag("bdc_gate_open")) { return; }
  DU.gameflags.setFlag("bdc_gate_open",1);
  
  Open_BDC_Gate(speaker.getHomeMap());
}

OnConvTriggers["place_mal"] = function(speaker,keyword) {
  let tile = speaker.getHomeMap().getTile(30,34);
  let shelf = tile.getTopFeature();
  if (shelf.getName() !== "MapsAndLegends") {
    shelf.setSearchYield(["MapsAndLegends"]);
  }
  DU.gameflags.deleteFlag("place_mal");
}

OnConvTriggers["place_tod"] = function(speaker,keyword) {
  let tile = speaker.getHomeMap().getTile(38,32);
  let shelf = tile.getTopFeature();
  if (shelf.getName() !== "ATreatiseOnDragons") {
    shelf.setSearchYield(["ATreatiseOnDragons"]);
  }
  DU.gameflags.deleteFlag("place_tod");
}

OnConvTriggers["place_wod"] = function(speaker,keyword) {
  let tile = speaker.getHomeMap().getTile(36,36);
  let shelf = tile.getTopFeature();
  if (shelf.getName() !== "AWarningOnDaemons") {
    shelf.setSearchYield(["AWarningOnDaemons"]);
  }
  DU.gameflags.deleteFlag("place_wod");
}

OnConvTriggers["place_wim"] = function(speaker,keyword) {
  let tile = speaker.getHomeMap().getTile(28,36);
  let shelf = tile.getTopFeature();
  if (shelf.getName() !== "WhatIsMagic") {
    shelf.setSearchYield(["WhatIsMagic"]);
  }
  DU.gameflags.deleteFlag("place_wim");
}

OnConvTriggers["clear_returns"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("clear_returns");
  DU.gameflags.deleteFlag("place_wim");
  DU.gameflags.deleteFlag("place_wod");
  DU.gameflags.deleteFlag("place_tod");
  DU.gameflags.deleteFlag("place_mal");
}

OnConvTriggers["warduke_engaged"] = function(speaker,keyword) {
  let smap = speaker.getHomeMap();
  let enemy = smap.getTile(36,6).getTopNPC();
  enemy.setAggro(1);
  enemy = smap.getTile(36,3).getTopNPC();
  enemy.setAggro(1);
  enemy = smap.getTile(36,9).getTopNPC();
  enemy.setAggro(1);
}

OnConvTriggers["jharden_abyss"] = function(speaker,keyword) {
  let sanc = maps.getMap("yggdras2");
  let door = sanc.getTile(62,23).getTopFeature();
  door.unlockMe();
}

OnConvTriggers["search_justice"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("got_tome_sight")) {
    questlog.activate(119);
  } else {
    questlog.complete(119);
  }
}

OnConvTriggers["knows_severyn"] = function(speaker,keyword) {
  let locket = PC.checkInventory("GoldLocket");
  if (locket) {
    locket.longdesc = "A locket. Inside is a portrait of someone you believe is Severyn, from Swainhil.";
  }
}

OnConvTriggers["rebuild_decide"] = function(speaker,keyword) {
  let q = questlog.findQuest(28);
  if ((q > -1) && questlog.log[q].active && !questlog.log[q].replaced && !questlog.log[q].completed) { questlog.complete(28); }
  else { questlog.complete(27); }
}

OnConvTriggers["rebuild_poverty"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("rebuild_decide");
  let dumap = maps.getMap("ellusus");
  let feas = dumap.features.getAll();
  for (let i=0;i<feas.length;i++) {
    if (feas[i].getDesc() === "Towne of Poverty") {
      feas[i].entermap = "poverty2";
    }
  }
}

OnConvTriggers["rebuild_no"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("rebuild_decide");
  let dumap = maps.getMap("ellusus");
  
  // The guards turn out to fight a lot of enemies, let's try not retuning the spawners as well
//  let feas = dumap.features.getAll();
//  for (let i=0; i<feas.length; i++) {
//    if (feas[i].getName() === "Spawner") {
//      if (feas[i].getMaxSpawns() > 1) {
//        feas[i].setMaxSpawns(feas[i].getMaxSpawns()-1);
//      }
//    }
//  }

  let spawn = localFactory.createTile("Spawner");
  let sgroup = ["OnyxToHildendainGuardsGroup"];

  spawn.setSpawngroup(sgroup);
  spawn.setMaxSpawns(1);
  spawn.setSpawnRadius(1);
  
  let freq = Dice.roll("1d20");
  spawn.setSpawnFreq(freq);
  
  dumap.placeThing(61,118,spawn);

  spawn = localFactory.createTile("Spawner");
  sgroup = ["NaurglenToPovertyGuardsGroup"];

  spawn.setSpawngroup(sgroup);
  spawn.setMaxSpawns(1);
  spawn.setSpawnRadius(1);
  
  freq = Dice.roll("1d20");
  spawn.setSpawnFreq(freq);
  
  dumap.placeThing(71,75,spawn);
console.log(spawn);

  spawn = localFactory.createTile("Spawner");
  sgroup = ["ClearLakeGuardsGroup"];

  spawn.setSpawngroup(sgroup);
  spawn.setMaxSpawns(1);
  spawn.setSpawnRadius(1);
  
  freq = Dice.roll("1d20");
  spawn.setSpawnFreq(freq);
  
  dumap.placeThing(81,25,spawn);

  spawn = localFactory.createTile("Spawner");
  sgroup = ["BeldskaeGuardsGroup"];

  spawn.setSpawngroup(sgroup);
  spawn.setMaxSpawns(1);
  spawn.setSpawnRadius(1);
  
  freq = Dice.roll("1d20");
  spawn.setSpawnFreq(freq);
  
  dumap.placeThing(125,17,spawn);

  spawn = localFactory.createTile("Spawner");
  sgroup = ["SwainhilGuardsGroup"];

  spawn.setSpawngroup(sgroup);
  spawn.setMaxSpawns(1);
  spawn.setSpawnRadius(1);
  
  freq = Dice.roll("1d20");
  spawn.setSpawnFreq(freq);
  
  dumap.placeThing(121,102,spawn);

}

OnConvTriggers["wisp_grant"] = function(speaker, keyword) {
  PC.addSpell(SPELL_ARMAGEDDON_LEVEL,SPELL_ARMAGEDDON_ID);
}

OnConvTriggers["ashardenprimer"] = function(speaker, keyword) {
  DU.gameflags.setFlag("ashardenprimer",DUTime.getGameClock());
  speaker.setCurrentAI("AshardenGate");
}

OnConvTriggers["planarkey"] = function(speaker,keyword) {
  let pkey = localFactory.createTile("PlanarKey");
  PC.addToInventory(pkey,1);
  maintext.addText("<span class='sysconv'>You have obtained: Planar Key.</span>");
  maintext.addText("<span class='sysconv'>You have learned the spell: Ethereal Travel.</span>");
  PC.addSpell(SPELL_ETHEREAL_TRAVEL_LEVEL, SPELL_ETHEREAL_TRAVEL_ID);
  speaker.setConversation("asharden");
}

OnConvTriggers["speak_crystal"] = function(speaker, keyword) {
  DU.gameflags.deleteFlag("speak_crystal");
  if (DU.gameflags.getFlag("need_crystal")) {
    questlog.activate(118);
  }
}


function HasLibraryBooks() {
  let hasbook = 0;
  if (PC.checkInventory("MapsAndLegends")) {
    hasbook = 1;
    PC.removeFromInventory("MapsAndLegends");
  }
  if (PC.checkInventory("ATreatiseOnDragons")) {
    hasbook = 1;
    PC.removeFromInventory("ATreatiseOnDragons");
  }
  if (PC.checkInventory("AWarningOnDaemons")) {
    hasbook = 1;
    PC.removeFromInventory("AWarningOnDaemons");
  }
  if (PC.checkInventory("WhatIsMagic")) {
    hasbook = 1;
    PC.removeFromInventory("WhatIsMagic");
  }
  return hasbook;

}

OnConvTriggers["sirius_book1"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("sirius_book1");
  let bookshelfLeft = localFactory.createTile("BookshelfLeft");
  let bookshelfRight = localFactory.createTile("BookshelfRight");
  let thismap = speaker.getHomeMap();
  thismap.placeThing(32,41,bookshelfLeft);
  thismap.placeThing(33,41,bookshelfRight);
  if (!PC.checkInventory("AdelusLetter")) {
    bookshelfLeft.setSearchYield(["AdelusLetter"]);
  }
  let lightsource = localFactory.createTile("TorchWest");
  thismap.placeThing(31,41,lightsource);
  
  DUCamera.Draw(thismap, PC.getx(), PC.gety(),PC);
  //DrawMainFrame("draw", thismap, PC.getx(), PC.gety());
}

OnConvTriggers["talked_shelaria"] = function(speaker,keyword) {
  if (DU.settings.getSetting("music")) {
//    StopMusic(nowplaying);
    DUPlayMusic("Lament", {fade:1});
  }
}

OnConvTriggers["rescued_sam"] = function(speaker,keyword) {
  speaker.setCurrentAI("Sam_escape");
}

OnConvTriggers["reset_music"] = function(speaker,keyword) {
  if (DU.settings.getSetting("music")) {
    let song = speaker.getHomeMap().getMusic();
//    StopMusic(nowplaying);
    DUPlayMusic(song, {fade:1});
  }
}

OnConvTriggers["franklin_offered"] = function(speaker, keyword) {
  // grant karma only once
  if (!DU.gameflags.getFlag("franklin_karma")) {
    if (!DU.gameflags.getFlag("franklin_yn")) {  // flag is set if you are lying about being able to afford it 
      PC.diffkarma(1);
      DU.gameflags.deleteFlag("franklin_yn");
    }
    DU.gameflags.setFlag("franklin_karma",1);
  }
}

OnConvTriggers["paladin_stage1"] = function(speaker,keyword) {
  DU.gameflags.setFlag("paladin_stage1", DUTime.getGameClock());
}

OnConvTriggers["give_tip"] = function(speaker,keyword) {
  gamestate.setMode("singlenumber");
  DU.gameflags.deleteFlag("give_tip");
  targetCursor.overrideMode = 1;
}

OnConvTriggers["kyvek_fetch"] = function(speaker,keyword) {
  speaker.setCurrentAI("Trevor");
}

OnConvTriggers["taran_serene"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("garden_wait");
}

OnConvTriggers["given_box"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("kyvek_fetch_incomplete");
}

OnConvTriggers["bard_commended"] = function(speaker,keyword) {
  DU.gameflags.setFlag("bard_simon_confirmed",1);
  DU.gameflags.setFlag("bard_book_alison",1);
  questlog.complete(45);
  questlog.complete(47);
}

OnConvTriggers["paladin_initiation"] = function(speaker,keyword) {
  DU.gameflags.setFlag("paladin_initiation_time", DUTime.getGameClock() + 120*.2);
  speaker.setCurrentAI("Isaac_initiate");
}

OnConvTriggers["chera_disappear"] = function(speaker,keyword) {
  let chera = FindNPCByName("Chera", speaker.getHomeMap());
  let cherax = chera.getx();
  let cheray = chera.gety();
  speaker.getHomeMap().deleteThing(chera);
  DU.gameflags.deleteFlag("chera_disappear");
  DUCamera.DrawOne(speaker.getHomeMap(),cherax,cheray);
  //DrawMainFrame("one",speaker.getHomeMap(),cherax,cheray);
}

OnConvTriggers["don_disappear"] = function(speaker,keyword) {
  let don = FindNPCByName("Don", speaker.getHomeMap());
  let donx = don.getx();
  let dony = don.gety();
  speaker.getHomeMap().deleteThing(don);
  DU.gameflags.deleteFlag("don_disappear");
  DUCamera.DrawOne(speaker.getHomeMap(),donx,dony);
  //DrawMainFrame("one",speaker.getHomeMap(),donx,dony);
}

OnConvTriggers["solved_pheran"] = function(speaker,keyword) {
  let themap = speaker.getHomeMap();
  let chera = FindNPCByName("Chera", themap);
  themap.deleteThing(chera);
  let olin = FindNPCByName("Olin", themap);
  themap.deleteThing(olin);
  let hylga = FindNPCByName("Hylga", themap);
  themap.deleteThing(hylga);
  DUCamera.Draw(PC.getHomeMap(),PC.getx(),PC.gety(),PC);
  //DrawMainFrame("draw",PC.getHomeMap(),PC.getx(),PC.gety());
}

OnConvTriggers["oracle_tome"] = function(speaker,keyword) {
  questlog.activate(80);
}

OnConvTriggers["given_regalia"] = function(speaker,keyword) {
  CheckOracleQuest();
  speaker.wornlayers.body = "QueenNoCrown";
  speaker.makeLayers();
  DUCamera.DrawOne(speaker.getHomeMap(),speaker.getx(),speaker.gety());
  //DrawMainFrame("one",speaker.getHomeMap(),speaker.getx(),speaker.gety());
}

OnConvTriggers["returned_crown"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("gave_two")) { DU.gameflags.setFlag("gave_three",1); }
  else if (DU.gameflags.getFlag("gave_one")) { DU.gameflags.setFlag("gave_two",1); }
  else { DU.gameflags.setFlag("gave_one",1); }
  speaker.wornlayers.body = "Queen";
  speaker.makeLayers();
  DUCamera.DrawOne(speaker.getHomeMap(),speaker.getx(),speaker.gety());
  //DrawMainFrame("one",speaker.getHomeMap(),speaker.getx(),speaker.gety());
}

OnConvTriggers["returned_amulet"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("gave_two")) { DU.gameflags.setFlag("gave_three",1); }
  else if (DU.gameflags.getFlag("gave_one")) { DU.gameflags.setFlag("gave_two",1); }
  else { DU.gameflags.setFlag("gave_one",1); }
}

OnConvTriggers["returned_scepter"] = function(speaker,keyword) {
  if (DU.gameflags.getFlag("gave_two")) { DU.gameflags.setFlag("gave_three",1); }
  else if (DU.gameflags.getFlag("gave_one")) { DU.gameflags.setFlag("gave_two",1); }
  else { DU.gameflags.setFlag("gave_one",1); }
}

OnConvTriggers["oracle_firstquests"] = function(speaker,keyword) {
  questlog.activate(83);
  questlog.activate(84);
  questlog.activate(91);
}

OnConvTriggers["connor_visit"] = function(speaker,keyword) {
  DU.gameflags.setFlag("connor_visit",DUTime.getGameClock());
}

OnConvTriggers["where_king"] = function(speaker,keyword) {
  let speakertext = speaker.getFullDesc();
  speakertext = speakertext.charAt(0).toUpperCase() + speakertext.slice(1);
  speakertext = "<span class='mainspeaker'>" + speakertext + "</span>: ";
  if (CheckTimeBetween("6:15","7:30")) {
    maintext.addText(speakertext + '"The King is at his morning meeting with the chancellor. He will soon make his way to the throne room."');
  } else if (CheckTimeBetween("7:31","12:00")) {
    maintext.addText(speakertext + '"Your father can be found in the throne room."');
  } else if (CheckTimeBetween("12:01","17:00")) {
    maintext.addText(speakertext + '"Your father can be found in the great hall."');
  } else if (CheckTimeBetween("17:01","19:00")) {
    maintext.addText(speakertext + '"Your father can be found in the throne room."');
  } else {
    maintext.addText(speakertext + '"The King has retired for the night."');
  }
  DU.gameflags.deleteFlag("where_king");
}

OnConvTriggers["where_queen"] = function(speaker,keyword) {
  if (CheckTimeBetween("6:15","7:30")) {
    maintext.addText('"She is here. But perhaps speak with her after our meeting."');
  } else if (CheckTimeBetween("7:31","11:20")) {
    maintext.addText('"Your mother is in her sitting room, behind the museum."');
  } else if (CheckTimeBetween("11:21","15:30")) {
    maintext.addText('"Your mother is in the throne room."');
  } else if (CheckTimeBetween("15:31","15:45")) {
    maintext.addText('"She should be on her way to the great hall."');  
  } else if (CheckTimeBetween("15:46","17:00")) {
    maintext.addText('"She is right here!"');
  } else if (CheckTimeBetween("17:01","17:30")) {
    maintext.addText('"Your mother is probably still in the great hall."');
  } else if (CheckTimeBetween("17:31","19:00")) {
    maintext.addText('"Your mother has retired upstairs."');
  } else {
    maintext.addText(`"She's here."`);
  }
  DU.gameflags.deleteFlag("where_queen");
}

OnConvTriggers["tyler_task"] = function(speaker,keyword) {
  let br = PC.checkInventory("BeldskaeReport");
  PC.removeFromInventory(br);
  let sr = PC.checkInventory("SwainhilReport");
  PC.removeFromInventory(sr);
  let clr = PC.checkInventory("ClearLakeReport");
  PC.removeFromInventory(clr);
  maintext.addText("<span class='sysconv'>You no longer have one: report from Clear Lake.</span>");
  maintext.addText("<span class='sysconv'>You no longer have one: report from Beldskae.</span>");
  maintext.addText("<span class='sysconv'>You no longer have one: report from Swainhil.</span>");
}

OnConvTriggers["infinite_scroll"] = function(speaker,keyword) {
  questlog.complete(53);  // usually, will already be complete. But just in case you got here without triggering its completion
}

OnConvTriggers["BDC_open_gate"] = function(speaker,keyword) {
  let feas = speaker.getHomeMap().getTile(12,38).getFeatures();
  let gate;
  for (let i=0;i<feas.length;i++) {
    if (feas[i].getName() === "WallPortcullis") {
      gate = feas[i];
    }
  }
  gate.unlockMe();
  gate.use(speaker);
  DU.gameflags.deleteFlag("BDC_open_gate");
  DUCamera.Draw(PC.getHomeMap(),PC.getx(),PC.gety(),PC);
  //DrawMainFrame("draw",PC.getHomeMap(),PC.getx(),PC.gety());
}

OnConvTriggers["infusion_learned"] = function(speaker,keyword) {
  PC.knowsInfusion = 1;
  maintext.addText("<span class='sysconv'>You have learned Infusion.</span>");
}

OnConvTriggers["give_arrow"] = function(speaker,keyword) {
  DU.gameflags.deleteFlag("give_arrow");
  let arrow = localFactory.createTile("BrokenArrow");
  arrow.break();
  PC.addToInventory(arrow,1);
  maintext.addText("<span class='sysconv'>Ladonna hands you a broken arrow.</span>");
}

OnConvTriggers["consolation_test"] = function(speaker,keyword) {
  Listener.createListener("OpenCons", "Spellcast", [], "consolation");
}

OnConvTriggers["enter_consolation"] = function(speaker,keyword) {
  let themap = speaker.getHomeMap();
  themap.moveThing(0,0,speaker);
  let moongate = localFactory.createTile("Moongate");
  moongate.destmap = "consolation";
  moongate.destx = 14;
  moongate.desty = 24;
  themap.placeThing(14,24,moongate);
  AnimateMoongate(moongate,0,"down",300,1,1);
  let field = themap.getTile(16,25).getTopFeature();
  themap.deleteThing(field);
  field = themap.getTile(17,25).getTopFeature();
  themap.deleteThing(field);
  DUCamera.DrawOne(themap,16,25);
  DUCamera.DrawOne(themap,17,25);
  //  DrawMainFrame("one",themap,16,25);
  //DrawMainFrame("one",themap,17,25);

}

OnConvTriggers["prince_awake"] = function(speaker,keyword) {
  speaker.sleep = 1;
}

OnConvTriggers["cult_attack"] = function(speaker,keyword) {
  // add 2 imps, 2 cultists, and sfx destroy the walls
  let themap = speaker.getHomeMap();
  if (themap.getName() !== "shadow3") { alert("Somehow on the wrong map- cult_attack"); }
  let imp1 = localFactory.createTile("ImpNPC");
  imp1.onDeath = "cult";
  themap.placeThing(15,16,imp1);
  let imp2 = localFactory.createTile("ImpNPC");
  imp2.onDeath = "cult";
  themap.placeThing(15,17,imp2);
  let cultist1 = localFactory.createTile("CultistNPC");
  cultist1.onDeath = "cult";
  themap.placeThing(16,16,cultist1);
  let cultist2 = localFactory.createTile("CultistNPC");
  cultist2.onDeath = "cult";
  themap.placeThing(16,17,cultist2);
  let rhys = FindNPCByName("Rhys",themap);
  rhys.setMaxHP(10000);
  rhys.setHP(10000); 
  Earthquake();
  let wall1 = themap.getTile(14,15).getTopFeature();
  let wall2 = themap.getTile(14,16).getTopFeature();
  themap.deleteThing(wall1);
  themap.deleteThing(wall2);
  DUCamera.Draw(themap,PC.getx(),PC.gety(),PC);
  //DrawMainFrame("draw",themap,PC.getx(),PC.gety());
  DUPlaySound("sfx_earthquake");
  maintext.addText("With a strangely muted roar, the eastern wall collapses!");
}

OnConvTriggers["cult_atk_convo"] = function(speaker,keyword) {
  speaker.setAggro(0);
}

OnConvTriggers["justice_teleport"] = function(speaker,keyword) {
  DUPlaySound("sfx_teleport");
  PC.returntox = PC.getx();
  PC.returntoy = PC.gety();
  PC.returntomap = PC.getHomeMap().getName();
  let newmap = new GameMap();
  if (maps.getMap("justice_battle")) {
    newmap = maps.getMap("justice_battle");
  } else {
    newmap = maps.addMap("justice_battle");
  }
  MoveBetweenMaps(PC,PC.getHomeMap(),newmap,7,9);		  
  DUCamera.Draw(newmap, PC.getx(), PC.gety(),PC);
  //DrawMainFrame("draw", newmap, PC.getx(), PC.gety());

}

OnConvTriggers["rhys_return"] = function(speaker,keyword) {
  PC.replaceTurnWith = function(who) {
    let rhys = localFactory.createTile("RangerVillagerNPC");
    rhys.setGraphic("305.gif");
    rhys.setConversation("rhys_group");
    rhys.setNPCName("Rhys");
    rhys.wornlayers = {};
    rhys.wornlayers.body = "LeatherArmor";
    rhys.wornlayers.head = "ShortBlackDark";
    rhys.wornlayers.realhead = "ShortBlackDark";
    rhys.wornlayers.mainhand = "BowDark";
    rhys.wornlayers.offhand = "OffhandDark";
    let bdcmap = who.getHomeMap();
    bdcmap.placeThing(28,35,rhys);
    bdcmap.getTile(28,35).executeWalkons(rhys);

    FadeOut();
    gamestate.setMode("null");

    setTimeout(function() {
      let npcs=bdcmap.npcs.getAll();
      let lance;
      for (let i=0;i<npcs.length;i++) {
        if (npcs[i].getName() === "PrinceNPC") { lance = npcs[i]; }
      }
      bdcmap.getTile(lance.getx(),lance.gety()).executeWalkoffs(lance);
      bdcmap.moveThing(29,33,lance);
      bdcmap.getTile(29,33).executeWalkons(lance);

      bdcmap.getTile(PC.getx(),PC.gety()).executeWalkoffs(PC);
      bdcmap.moveThing(30,35,PC);
      bdcmap.getTile(30,35).executeWalkons(PC);
      DUCamera.Draw(bdcmap,PC.getx(),PC.gety(),PC);
      //DrawMainFrame("draw",bdcmap,PC.getx(),PC.gety());
      FadeIn();

      setTimeout(function() {
        PC.setForcedTalk(rhys);
        delete PC.replaceTurnWith;
        PC.myTurn();
      }, 1500);
    }, 1500);
  }
}

OnConvTriggers["rhys_summoned"] = function(speaker,keyword) {
  PC.replaceTurnWith = function(who) {
    let bdcmap = who.getHomeMap();

    FadeOut();
    gamestate.setMode("null");

    setTimeout(function() {
      let npcs=bdcmap.npcs.getAll();
      let lance, rhys;
      for (let i=0;i<npcs.length;i++) {
        if (npcs[i].getName() === "PrinceNPC") { lance = npcs[i]; }
        if (npcs[i].getNPCName() === "Rhys") { rhys = npcs[i]; }
      }
      let lanceacre = lance.getHomeMap().getTile(lance.getx(),lance.gety());
      lanceacre.executeWalkoffs(lance);
      bdcmap.moveThing(28,11,lance);
      let pcacre = PC.getHomeMap().getTile(PC.getx(),PC.gety());
      pcacre.executeWalkoffs(PC);
      bdcmap.moveThing(27,9,PC);
      let rhysacre = rhys.getHomeMap().getTile(rhys.getx(),rhys.gety());
      rhysacre.executeWalkoffs(rhys);
      bdcmap.moveThing(28,10,rhys);
      let door=bdcmap.getTile(29,13).getTopFeature();
      door.lockMe(2);
      DUCamera.Draw(bdcmap,PC.getx(),PC.gety(),PC);
      //DrawMainFrame("draw",bdcmap,PC.getx(),PC.gety());
      FadeIn();

      setTimeout(function() {
        delete PC.replaceTurnWith;
        PC.replaceTurnWith = function(who) {
          gamestate.setMode("anykey");
          gamestate.setTurn(PC);
          targetCursor.command = "summon";
          targetCursor.phase = 1;
          maintext.addText("The three of you progress to the back room, sealing the door behind you, and stand in an arc around the pentagram.");
          maintext.setInputLine("&gt;[MORE]");
          maintext.drawTextFrame();

          delete PC.replaceTurnWith;
          return;
        }
        PC.myTurn();
      }, 1500);
    }, 1500);
  }
}


OnConvTriggers["rhys_moved"] = function(speaker,keyword) {
  let bdcmap = speaker.getHomeMap();
  let rhys = FindNPCByName("Rhys",bdcmap);
  rhys.setConversation("rhys_bdc");
  let lance = FindNPCByName("Prince Lance",bdcmap);
  delete lance.flags.closedoor;
  // In case he was summoned here while prepping to close a door. Means the door will hang open until map
  // unload, but no big deal.

  rhys.setSchedule("rhys");
  rhys.setPeaceAI("scheduled");
  let loc = DU.schedules["rhys"].getNPCLocationByTime(GetClockTime(), 1, 1, bdcmap);
  rhys.flags = loc.flags;

}

OnConvTriggers["guard_sent"] = function(speaker,keyword) {
  let yggdras = maps.getMap("yggdras1");
  let coll = FindNPCByName("Coll",yggdras);
  if (coll) {
    yggdras.deleteThing(coll);
    DUTime.removeEntityFrom(coll);
  }
  let coll2 = localFactory.createTile("TownGuardNPC");
  coll2.setNPCName("Coll");
  coll2.setConversation("coll2");
  yggdras.placeThing(76,38,coll2);
}

OnConvTriggers["self_coll_open"] = function(speaker,keyword) {
  speaker.setPeaceAI("coll_open");
  speaker.setCurrentAI("coll_open");
  speaker.step = 1;
}

OnConvTriggers["peter_caught"] = function(speaker,keyword) {
  let yggdras = maps.getMap("yggdras1");
  let peter = FindNPCByName("Peter",yggdras);
  let petereffect = localFactory.createTile("RemovePeter");
  petereffect.setExpiresTime(-1);
  peter.addSpellEffect(petereffect);

  let basement = maps.getMap("yggdras0");
  peter = FindNPCByName("Peter",basement);
  peter.setSchedule("peter2");
  basement.moveThing(24,18,peter);
}

OnConvTriggers["pc_abyss"] = function(speaker,keyword) {

  FadeOut();
  setTimeout(function() {
    PC.setHP(PC.preabysshp);
    let newmap = new GameMap();
    if (maps.getMap(PC.preabyssmap)) {
      newmap = maps.getMap(PC.preabyssmap);
    } else {
      newmap = maps.addMap(PC.preabyssmap);
    }
    MoveBetweenMaps(PC,PC.getHomeMap(), newmap, PC.preabyssx, PC.preabyssy);
    AdjustStartingLocations(newmap);
    delete PC.preabyssmap;
    delete PC.preabyssx;
    delete PC.preabyssy;
    delete PC.preabysshp;
    
    DUCamera.Draw(PC.getHomeMap(), PC.getx(),PC.gety(),PC);
    //DrawMainFrame("draw", PC.getHomeMap(), PC.getx(),PC.gety());
		DrawTopbarFrame("<p>" + PC.getHomeMap().getDesc() + "</p>");
    FadeIn();
    PC.endTurn();
  }, 1500);

  return -1;
}

OnConvTriggers["given_crystal"] = function(speaker,keyword) {
  let fromx = speaker.getx();
  let fromy = speaker.gety();
  speaker.getHomeMap().moveThing(65,0,speaker);
  DUCamera.DrawOne(speaker.getHomeMap(),fromx,fromy);
  //DrawMainFrame("one",speaker.getHomeMap(),fromx,fromy);
}

function ConvTestFlags() {};

OnConvTriggers["self_armor"] = function(speaker,keyword) {  
  let tile = speaker.getHomeMap().getTile(9,10);
  let y = 10;
  if (tile.getTopNPC()) {
    y=9;
  }
  let armor = localFactory.createTile("DecorativeArmor");
  speaker.getHomeMap().placeThing(9,y,armor);
  DUCamera.DrawOne(speaker.getHomeMap(),9,y);
  //DrawMainFrame("one",speaker.getHomeMap(),9,y);
}

OnConvTriggers["automaton"] = function(speaker,keyword) {
  let mymap = speaker.getHomeMap();
  let auto = mymap.getTile(10,10).getTopNPC();
  if (auto) {
    speaker.getHomeMap().deleteThing(auto);
    DUTime.removeEntityFrom(auto);
  }
  let disauto = localFactory.createTile("DisabledAutomaton");
  mymap.placeThing(10,10,disauto);
  DUCamera.DrawOne(mymap,10,10);
  //DrawMainFrame("one",mymap,10,10);
}

OnConvTriggers["sacrifice_hilden"] = function(speaker,keyword) {
  let crown = PC.checkInventory("Crown");
  maintext.addText("<span class='sysconv'>You no longer have one: " + crown.getDesc() + ".</span>");
  PC.removeFromInventory(crown);

  let crownj = PC.checkInventory("CrownJewel");
  maintext.addText("<span class='sysconv'>You no longer have one: " + crownj.getDesc() + ".</span>");
  PC.removeFromInventory(crownj);

  let scept = PC.checkInventory("Scepter");
  maintext.addText("<span class='sysconv'>You no longer have one: " + scept.getDesc() + ".</span>");
  PC.removeFromInventory(scept);

  DU.gameflags.setFlag("oracle_sacrifice",1);

  questlog.complete(80);
}

ConvTestFlags["on_quest"] = function(speaker,keyword,questnum) {
  questnum = parseInt(questnum);
  console.log(questnum);
  let dq = questlog.findQuest(questnum);
  console.log(dq);
  if ((dq > -1) && questlog.log[dq].active && !questlog.log[dq].completed) {
    return 1;
  }
  return 0;
}

ConvTestFlags["warren_close"] = function(speaker,keyword) {
  let warren;
  let garen;
  let npcs = speaker.getHomeMap().npcs.getAll();
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getNPCName() === "Warren") { warren = npcs[i]; }
    if (npcs[i].getNPCName() === "Garen") { garen = npcs[i]; }
  }
  if (warren && garen) {
    if (GetDistance(warren.getx(),warren.gety(),garen.getx(),garen.gety(),"square") <= 5) {
      return 1;
    }
  }
  return 0;
}

ConvTestFlags["in_stable"] = function(speaker,keyword) {
  if ((speaker.getx() >= 62) && (speaker.getx() <= 72) && (speaker.gety() >= 42) && (speaker.gety() <= 51)) { return 1; }

  return 0;
}

ConvTestFlags["in_prison"] = function(speaker,keyword) {
  if ((speaker.getx() >= 19) && (speaker.getx() <= 21) && (speaker.gety() >= 7) && (speaker.gety() <= 19)) { return 1; }
  return 0;
}

ConvTestFlags["in_garden"] = function(speaker,keyword) {
  if ((speaker.getx() >= 10) && (speaker.getx() <= 21) && (speaker.gety() >= 6) && (speaker.gety() <= 15)) { return 1; }

  return 0;
}

ConvTestFlags["is_arlan_asleep"] = function(speaker,keyword) {
  let arlan = FindNPCByName("Arlan",speaker.getHomeMap());
  if ((arlan.flags.sleep === 1) && !arlan.flags.awakened) { 
    arlan.flags.awakened = 1;
    ais.WakeFromFloor(arlan);
    return 1; 
  }

  return 0;
}

ConvTestFlags["is_elora_asleep"] = function(speaker,keyword) {
  let elora = FindNPCByName("Elora",speaker.getHomeMap());
  if ((elora.flags.sleep === 1) && !elora.flags.awakened) { 
    elora.flags.awakened = 1;
    ais.WakeFromFloor(elora);
    return 1; 
  }

  return 0;
}

ConvTestFlags["need_another_scroll"] = function(speaker,keyword) {
  if (!DU.gameflags.getFlag("infinite_scroll")) { return 0; }  // you haven't gotten the first scroll yet
  if (PC.checkInventory("InfiniteScroll")) {  return 0; }  // you have a scroll
  if (DU.gameflags.getFlag("act2")) { return 0; }  // you've used the scroll
  let wildcard = PC.checkInventory("ScrollWildcard");  
  if (wildcard) {
    if ((wildcard.spelllevel === SPELL_NEGATE_MAGIC_LEVEL) && (wildcard.spellnum = GetSpellId(SPELL_NEGATE_MAGIC_ID))) { return 0; }
    // You have an infinite scroll aspected to Negate Magic
  }
  return 1;
}

ConvTestFlags["is_jennifer_nearby"] = function(speaker,keyword) {
  let poverty = speaker.getHomeMap();
  let jennifer = FindNPCByName("Jennifer",poverty);
  let brooke = FindNPCByName("Brooke",poverty);
  let jinroom = 0;
  let binroom = 0;
  if ((jennifer.getx() === 25) && ((jennifer.gety() === 26) || (jennifer.gety() === 28))) { 
    return 0; // jennifer is in bed 
  }
  if ((brooke.getx() === 25) && ((brooke.gety() === 26) || (brooke.gety() === 28))) { 
    return 0; // brooke is in bed 
  }
  if ((jennifer.getx() >= 20) && (jennifer.getx() <= 26) && (jennifer.gety() >= 24) && (jennifer.gety() <= 28)) {
    jinroom = 1;
  }
  if ((brooke.getx() >= 20) && (brooke.getx() <= 26) && (brooke.gety() >= 24) && (brooke.gety() <= 28)) {
    binroom = 1;
  }
  if (jinroom && binroom) { return 1; }
  if (!jinroom && !binroom && (GetDistance(jennifer.getx(),jennifer.gety(),brooke.getx(),brooke.gety() <= 3))) { return 1; }
  return 0;
}

ConvTestFlags["BDC_gate_open"] = function(speaker,keyword) {
  let feas = speaker.getHomeMap().getTile(12,38).getFeatures();
  let gate;
  for (let i=0;i<feas.length;i++) {
    if (feas[i].getName() === "WallPortcullis") {
      gate = feas[i];
    }
  }
  if (!gate.open) {
    return 1;
  }
  return 0;
}

ConvTestFlags["fixed_arrow"] = function(speaker,keyword) {
  let arrow = PC.checkInventory("BrokenArrow");
  if (arrow) {
    if (!arrow.broken) { return 1; }
  }
  return 0;
}

ConvTestFlags["shadow_safe"] = function(speaker,keyword) {
  let npcs = speaker.getHomeMap().npcs.getAll();
  let safe = 1;
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getAttitude() === "hostile") {
      safe = 0;
    }
  };
  if (safe === 1) { return 1; } 

}

ConvTestFlags["is_still_broken"] = function(speaker,keyword) {
  let sword = PC.checkInventory("UnenchantedSword");
  if (sword.broken) { return 1; }

  return 0;
}

function SetAct2Convos(mapref) {
  if (DU.gameflags.getFlag("act2")) {
    let npcs = mapref.npcs.getAll();
    for (let i=0;i<npcs.length;i++){
      let convo = npcs[i].conversation;
      convo = convo + "_act2";
      if (conversations[convo]) {
        npcs[i].conversation = convo;
      }
    }
  }
}