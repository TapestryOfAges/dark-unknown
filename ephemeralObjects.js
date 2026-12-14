
"use strict";

function EphemeralObject() {

  this.type = "XephemeralX";
// beyond that, types are: Triggered, Spell, Buff, Debuff, OnAttack, OnHit, OnIsAttacked, OnIsHit
  this.name = "";
  this.createTime;
  this.expiresTime = 0; // 0 expires time means won't expire, replace this with a time if it will
  this.lastTime;   // timestamp of spell's last effect, if applicable
  this.power = 1;  // the Int of the caster, usually- this is used to decide which one of several
                   // of the same spell/effect to actually have take effect
  this.active = 0;  // set to 1 if it is being allowed to take effect, see above
  this.instances = 1;  // how many of this spell have stacked their durations
  this.display = "";
  this.zstatdesc = "";
  this.attachedTo;
  this.desc;
  this.level = 0;
  this.dispellable = 0;
}
EphemeralObject.prototype = new ProtoObject();

EphemeralObject.prototype.getDesc = function() {
  return this.desc;
}

EphemeralObject.prototype.setDesc = function(what) {
  this.desc = what;
}

EphemeralObject.prototype.getZstatdesc = function() {
  return this.zstatdesc;
}

EphemeralObject.prototype.setZstatdesc = function(what) {
  this.zstatdesc = what;
}

EphemeralObject.prototype.getZstatFulldesc = function() {
  let desc = this.zstatdesc;
  if (this.moredesc) {
    desc += ` ${this.moredesc}`;
  }
  return desc;
}

EphemeralObject.prototype.setLevel = function(what) {
  this.level = what;
}

EphemeralObject.prototype.getLevel = function() {
  return this.level;
}

EphemeralObject.prototype.setAttachedTo = function(what) {
  this.attachedTo = what;
}

EphemeralObject.prototype.getAttachedTo = function() {
  return this.attachedTo;
}

EphemeralObject.prototype.setCreateTime = function(newtime) {
  this.createTime = newtime;
}

EphemeralObject.prototype.getCreateTime = function() {
  return this.createTime;
}

EphemeralObject.prototype.setLastTime = function(newtime) {
  this.lastTime = newtime;
}

EphemeralObject.prototype.getLastTime = function() {
  return this.lastTime;
}

EphemeralObject.prototype.setExpiresTime = function(newtime) {
  this.expiresTime = newtime;
}

EphemeralObject.prototype.getExpiresTime = function() {
  return this.expiresTime;
}

EphemeralObject.prototype.setPower = function(newpower) {
  this.power = parseFloat(newpower);
  return this.power;
}

EphemeralObject.prototype.getPower = function() {
  return this.power;
}

EphemeralObject.prototype.getDisplay = function() {
  return this.display;
}

EphemeralObject.prototype.getInstances = function() {
  return this.instances;
}

EphemeralObject.prototype.setInstances = function(newval) {
  var nv = parseInt(newval);
  if (nv) { this.instances = nv; }
  return this.instances;
}

EphemeralObject.prototype.setActive = function(active) {
  if (active) {
    this.active = 1;
  } else {
    this.active = 0;
  }
  return this.active;
}

EphemeralObject.prototype.getActive = function() {
  return this.active;
}

EphemeralObject.prototype.onTurn = function() {
  let resp = 0;
  if ((this.getExpiresTime() > 0) && (DUTime.getGameClock() > this.getExpiresTime())) {
    resp = this.endEffect();
    return resp;
  }
  resp = this.eachTurn();
  return resp;
}

EphemeralObject.prototype.eachTurn = function() {
  return 0;
}

EphemeralObject.prototype.mergeSpells = function(oldornew) {
  if (oldornew === "old") {
    
  } else {
    
  }
}

function DamageOverTimeObject() {
  this.damagePerTick = 0;
  this.addType("dot");
}
DamageOverTimeObject.prototype = new EphemeralObject();

DamageOverTimeObject.prototype.setDamagePerTick = function(newDoT) {
  this.damagePerTick = newDoT;
  return this.damagePerTick;
}

DamageOverTimeObject.prototype.getDamagePerTick = function() {
  return this.damagePerTick;
}

DamageOverTimeObject.prototype.onTurn = function() {
  let prev = this.getLastTime();
  if (!prev) { prev = this.getCreateTime(); }
  
  let now = DUTime.getGameClock();
  if ((this.getExpiresTime() > 0) && (now > this.getExpiresTime())) {
    now = this.getExpiresTime();
  }
  let dur = now - prev;
  let dmg = dur * this.getDamagePerTick();
  let who = this.getAttachedTo();
  
  let damagetype = "";
  if (this.damagetype) { damagetype = this.damagetype; }
  let thedmg = prepareSpellDamage(this,who,dmg,damagetype);
  who.dealDamage(thedmg.dmg, this, damagetype);

  if ((this.getExpiresTime() > 0) && (now >= this.getExpiresTime())) {
    return this.endEffect();
  } else {
    this.setLastTime(DUTime.getGameClock());    
  }
  return this.eachTurn();
}

// Called "Tiles" for consistency, not because it'll ever get placed
function BlessingTile() {
  this.addType("buff");
  this.name = "Blessing";
  this.display = "<span style='color:white'>B</span>";
  this.zstatdesc = "You have been blessed.";
  this.desc = "Blessing";
  this.level = 4;
}
BlessingTile.prototype = new EphemeralObject();

BlessingTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModStr(who.getModStr() + power);
  who.setModDex(who.getModDex() + power);
  who.setModInt(who.getModInt() + power);
  this.moredesc = `(+<span style="color:cyan">${power}</span>)`;

  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You are blessed.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

BlessingTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.deleteSpellEffect(this);
  who.setModStr(who.getModStr() - power);
  who.setModDex(who.getModDex() - power);
  who.setModInt(who.getModInt() - power);

  if ((who === PC) && !silent) {
    maintext.addText("The blessing fades.");
  }
  DrawCharFrame();
  return -1;
}

function BlessingStrTile() {
  this.addType("buff");
  this.name = "BlessingStr";
  this.display = "<span style='color:white'>S</span>";
  this.zstatdesc = "Your strength is improved.";
  this.desc = "Strength";
  this.level = 4;
}
BlessingStrTile.prototype = new EphemeralObject();

BlessingStrTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModStr(who.getModStr() + power);
  this.moredesc = `(+<span style="color:cyan">${power}</span>)`;

  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You feel stronger.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

BlessingStrTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.deleteSpellEffect(this);
  who.setModStr(who.getModStr() - power);

  if ((who === PC) && !silent) {
    maintext.addText("Your strength returns to normal.");
  }
  DrawCharFrame();
  return -1;
}

function BlessingDexTile() {
  this.addType("buff");
  this.name = "BlessingDex";
  this.display = "<span style='color:white'>D</span>";
  this.zstatdesc = "Your dexterity is improved.";
  this.desc = "Dexterity";
  this.level = 4;
}
BlessingDexTile.prototype = new EphemeralObject();

BlessingDexTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModDex(who.getModDex() + power);
  this.moredesc = `(+<span style="color:cyan">${power}</span>)`;

  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You feel more agile.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

BlessingDexTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.deleteSpellEffect(this);
  who.setModDex(who.getModDex() - power);

  if ((who === PC) && !silent) {
    maintext.addText("Your dexterity returns to normal.");
  }
  DrawCharFrame();
  return -1;
}

function BlessingIntTile() {
  this.addType("buff");
  this.name = "BlessingInt";
  this.display = "<span style='color:white'>I</span>";
  this.zstatdesc = "Your intelligence is improved.";
  this.desc = "Intelligence";
  this.level = 4;
}
BlessingIntTile.prototype = new EphemeralObject();

BlessingIntTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModInt(who.getModInt() + power);
  this.moredesc = `(+<span style="color:cyan">${power}</span>)`;

  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You feel smarter.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

BlessingIntTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.deleteSpellEffect(this);
  who.setModInt(who.getModInt() - power);

  if ((who === PC) && !silent) {
    maintext.addText("Your intelligence returns to normal.");
  }
  DrawCharFrame();
  return -1;
}

function CharmTile() {
  this.addType("debuff");
  this.name = "Charm";
  this.display = "<span style='color:purple'>C</span>";
  this.zstatdesc = "You are charmed.";
  this.desc = "charm";
  this.level = 7;
  this.dispellable = 1;
}
CharmTile.prototype = new EphemeralObject();

CharmTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  this.oldattitude = who.getAttitude();
  who.setAttitude(this.caster.getAttitude());
  delete this.caster;
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You have been charmed!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

CharmTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setAttitude(this.oldattitude);
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are once more in control of yourself!");
  }
  DrawCharFrame();
}

function ConfusedTile() {
  this.addType("debuff");
  this.name = "Confused";
  this.display = "<span style='color:grey'>C</span>";
  this.zstatdesc = "You are confused.";
  this.desc = "confuse";
  this.level = 6;
  this.dispellable = 1;
}
ConfusedTile.prototype = new EphemeralObject();

ConfusedTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You have become confused!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

ConfusedTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your head is clear of its confusion!");
  }
  DrawCharFrame();
}

function ClumsyTile() {
  this.addType("debuff");
  this.name = "Clumsy";
  this.display = "<span style='color:darkred'>C</span>";
  this.zstatdesc = "You are clumsy due to being overburdened by your armor.";
  this.desc = "clumsy";
  this.level = 1;
  this.expiresTime = -1;
}
ClumsyTile.prototype = new EphemeralObject();

ClumsyTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.addText("Your armor is too heavy for you! You feel clumsy under the burden.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

ClumsyTile.prototype.eachTurn = function() {
  let wearer = this.getAttachedTo();
  if (wearer.getStr() >= wearer.getEquipment("armor").getStrReq()) {
    this.endEffect();
  }
}

ClumsyTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You no longer feel clumsy!");
  }
  DrawCharFrame();
}

function CrystalTrapTile() {
  this.addType("debuff");
  this.name = "CrystalTrap";
  this.display = "<span style='color:silver'>C</span>";
  this.zstatdesc = "You are trapped in crystal.";
  this.desc = "Crystal Trap";
  this.level = 5;  
}
CrystalTrapTile.prototype = new EphemeralObject();

CrystalTrapTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("Magic erupts around you and you are encased in crystal!");
  }
  if (who === PC) { DrawCharFrame(); }
  who.oldoverlay = who.getOverlay();
  who.setOverlay("crystal-trap.gif");
  return 1;
}

CrystalTrapTile.prototype.onDamaged = function(hitby, dmg) { 
  if (dmg >= 1) {
    let who = this.getAttachedTo();
    if (who === PC) {
      maintext.addText("The crystal prison shatters to pieces around you!");
    }
    else if (GetDistance(who,PC) <=6) {
      maintext.addText("The crystal prison shatters!");
    }
    this.endEffect(1);
    DrawCharFrame();
  }
}

CrystalTrapTile.prototype.getReduceResist = function() {
  return 0; 
}

CrystalTrapTile.prototype.onTurn = function() {
  if (DUTime.getGameClock() > this.getExpiresTime()) {
    DebugWrite("magic", "CrystalPrison drops.");
    this.endEffect();
  }
  let who = this.getAttachedTo();
  let chance = 30 + who.getStr() - this.getPower();
  if (chance < 5) { chance = 5; }
  let rollresult = Dice.roll("1d100");
  DebugWrite("magic", who.getName() + " tries to break free of crystal prison with chance " + chance + ". Rolls: " + rollresult + ".<br />");
  if (rollresult <= chance) { 
    if (who === PC) {
      maintext.delayedAddText("With a burst of strength, you break free of the crystal prison!");
    } else {
      maintext.addText("With a burst of strength, the " + who.getDesc() + " breaks free!");
    }
    let localdmg;
    if (this.infused) { localdmg = prepareSpellDamage(this, who, DMG_HEAVY, "physical"); }
    else { localdmg = prepareSpellDamage(this, who, DMG_MEDIUM, "physical"); }

    DealandDisplayDamage(who,this,localdmg.dmg,"physical");
    this.endEffect(1);
  }
  DrawCharFrame();
  // else, didn't break free, nothing happens.
}

CrystalTrapTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  who.setOverlay(who.oldoverlay);
  if ((who === PC) && !silent) {
    maintext.addText("The crystal falls to pieces around you.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function CurseTile() {
  this.addType("debuff");
  this.name = "Curse";
  this.display = "<span style='color:red'>C</span>";
  this.zstatdesc = "You have been cursed.";
  this.desc = "Curse";
  this.level = 6;
  this.dispellable = 1;
}
CurseTile.prototype = new EphemeralObject();

CurseTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModInt(who.getModInt() - power);
  who.setModStr(who.getModInt() - power);
  who.setModDex(who.getModInt() - power);
  this.moredesc = `(-<span style="color:orange">${power}</span>)`;

  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You have been cursed!");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

CurseTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.deleteSpellEffect(this);
  who.setModInt(who.getModInt() + power);
  who.setModStr(who.getModInt() + power);
  who.setModDex(who.getModInt() + power);

  if ((who === PC) && !silent) {
    maintext.addText("You are no longer cursed.");
  }
  DrawCharFrame();
  return -1;
}

function DiseaseTile() {
  this.addType("debuff");
  this.name = "Disease";
  this.display = "<span style='color:#58FA58'>D</span>";
  this.zstatdesc = "You have been infected by a disease. (<span class='sysconv'>Mana does not regenerate.</span>)";
  this.desc = "disease";
}
DiseaseTile.prototype = new DamageOverTimeObject();

DiseaseTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (IsNonLiving(who)) {
    this.endEffect();
  }
  return 1;
}

DiseaseTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer diseased.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function DisorientedTile() {
  this.addType("debuff");
  this.name = "Disoriented";
  this.display = "<span style='color:cyan'>D</span>";
  this.zstatdesc = "You are disoriented.";
  this.desc = "Disoriented";
  this.level = 1;
}
DisorientedTile.prototype = new EphemeralObject();

DisorientedTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are disoriented as the floor spins beneath you!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

DisorientedTile.prototype.doEffect = function() {
  let resp = 0;
  let dir = Dice.roll("1d3");
  if (dir === 1) { PC.moveMe(-1,0,0); }
  if (dir === 2) { PC.moveMe(1,0,0); }
  if (dir === 3) { PC.moveMe(0,1,0); }

  return resp;
}

DisorientedTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function DistractTile() {
  this.addType("debuff");
  this.name = "Distract";
  this.display = "<span style='color:777777'>D</span>";
  this.zstatdesc = "You are distracted.";
  this.desc = "Distract";
  this.level = 1;
  this.dispellable = 1;
}
DistractTile.prototype = new EphemeralObject();

DistractTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You have become distracted.");
  }
  if (who === PC) { DrawCharFrame(); }
  this.moredesc = `(-<span style="color:orange">${this.power}</span>)`;
  return 1;
}

DistractTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer distracted!");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function DizzyTile() {
  this.addType("debuff");
  this.name = "Dizzy";
  this.display = "<span style='color:purple'>D</span>";
  this.zstatdesc = "You are dizzy.";
  this.desc = "Dizzy";
  this.level = 1;
}
DizzyTile.prototype = new EphemeralObject();

DizzyTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("The whirlpool makes you dizzy!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

DizzyTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer dizzy.");
  }
  DrawCharFrame();
  return -1;
}

function DrunkTile() {
  this.addType("debuff");
  this.name = "Drunk";
  this.display = "<span style='color:brown'>D</span>";
  this.zstatdesc = "You are tipsy.";
  this.desc = "drunk";
}
DrunkTile.prototype = new DamageOverTimeObject();

DrunkTile.prototype.getZstatdesc = function() {
  if (this.getPower() <= 2) { return "You are tipsy."; }
  if (this.getPower() <= 4) { return "You are inebriated."; }
  return "You are drunk.";
}

DrunkTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (IsNonLiving(who)) {
    this.endEffect();
  }
  let power = this.getPower();
  who.setModDex(who.getModDex() - power);
  who.setModInt(who.getModInt() - power);
  if (who === PC) { DrawCharFrame(); }

  return 1;
}

DrunkTile.prototype.doEffect = function() {
  let who = this.getAttachedTo();
  let retval = {};
  if (Dice.roll("1d10") <= this.getPower()) {
    retval["txt"] = "You stumble drunkenly!";
    let dir = Dice.roll("1d6");
    if (dir === 1) { who.moveMe(0,-1,0); }
    if (dir === 2) { who.moveMe(1,0,0); }
    if (dir === 3) { who.moveMe(0,1,0); }
    if (dir === 4) { who.moveMe(-1,0,0); }  
    retval["fin"] = 1;
    return retval;
  }
  retval["fin"] = 0;
  return retval;
}

DrunkTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  who.setModDex(who.getModDex() + power);
  who.setModInt(who.getModInt() + power);
  who.deleteSpellEffect(this);
  if (who === PC) { DrawCharFrame(); }
  if ((who === PC) && !silent) {
    maintext.addText("You sober up.");
  }
}

function EntangleTile() {
  this.addType("debuff");
  this.name = "Entangle";
  this.display = "<span style='color:darkgreen'>E</span>";
  this.zstatdesc = "You are entangled.";
  this.desc = "Entangle";
  this.level = 4;
}
EntangleTile.prototype = new EphemeralObject();

EntangleTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
//    maintext.delayedAddText("Tentacles from the ground grip your legs!");
    targetCursor.sayAfterAttack = "Tentacles from the ground grip your legs!";
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

EntangleTile.prototype.onTurn = function() {
  let resp = 0;
  if ((this.getExpiresTime() > 0) && (DUTime.getGameClock() > this.getExpiresTime())) {
    console.log(this.getExpiresTime());
    resp = this.endEffect();
  } else {
    let who = this.getAttachedTo();
    let source;
    let themap = who.getHomeMap();
    for (let i=-1;i<=1;i++) {
      for (let j=-1;j<=1;j++) {
        // is it still around to be gripping you?
        let tile = themap.getTile(who.getx()+i,who.gety()+j);
        if (tile !== "OoB") {
          let npcs = tile.getNPCs();
          for (let k=0;k<npcs.length;k++) {
            if (npcs[k].getSerial() === this.tentacleSerial) { source = npcs[k]; }
          }
        }
      }
    }
    if (!source) { resp = this.endEffect(); }
    else {
      // STR check to escape
      let chance = 30 + who.getStr() - source.getStr();
      let roll = Dice.roll("1d100");
      if (roll <= chance) {
        if (who === PC) { maintext.addText("You struggle and break free!"); }
        else { 
          let txt = who.getFullDesc() + " struggles and breaks free!";
          txt = txt.charAt(0).toUpperCase() + txt.slice(1);
          maintext.addText(txt);
        }
        resp = this.endEffect();
      }
    }
  }

  DrawCharFrame();
  return resp;
}

EntangleTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer entangled in tentacles.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function EtherealVisionTile() {
  this.addType("buff");
  this.name = "EtherealVision";
  this.display = "<span style='color:white'>E</span>";
  this.zstatdesc = "You can see through solid objects.";
  this.desc = "Ethereal Vision";
  this.level = 3;
}
EtherealVisionTile.prototype = new EphemeralObject();

EtherealVisionTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("Your mind expands.");
    }
    if (who === PC) {
      DUCamera.Draw(PC.getHomeMap(),PC.getx(),PC.gety(),PC);
      DrawCharFrame();
      //DrawMainFrame("draw",PC.getHomeMap(),PC.getx(),PC.gety());
    }
  }
  return 1;
}

EtherealVisionTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your mind contracts.");
  }
  if (who === PC) {
    DUCamera.Draw(PC.getHomeMap(),PC.getx(),PC.gety(),PC);
    DrawCharFrame();
    //DrawMainFrame("draw",PC.getHomeMap(),PC.getx(),PC.gety());
  }
  return -1;
}

function FearTile() {
  this.addType("debuff");
  this.name = "Fear";
  this.display = "<span style='color:purple'>F</span>";
  this.zstatdesc = "You are afraid.";
  this.desc = "fear";
  this.level = 7;
  this.dispellable = 1;
}
FearTile.prototype = new EphemeralObject();

FearTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who !== PC) {
    who.specials.coward = 1;
  }
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are terrified!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

FearTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  delete who.specials.coward;
  if ((who === PC) && !silent) {
    maintext.addText("You are once more in control of yourself!");
  }
  if (who === PC) { DrawCharFrame(); }
}

function FireArmorTile() {
  this.addType("buff");
  this.name = "FireArmor";
  this.display = "<span style='color:red'>A</span>";
  this.zstatdesc = "You are surrounded with flames.";
  this.desc = "Fire Armor";
  this.level = 3;
}
FireArmorTile.prototype = new EphemeralObject();

FireArmorTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You are surrounded with flames.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

FireArmorTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("The flames that surround you fade away.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

FireArmorTile.prototype.flashback = function(attacker) {
//  let dmg = RollDamage(this.getPower());
  if (attacker.checkType("NPC") || attacker.checkType("PC")) {
    let tmpdmg = prepareSpellDamage(this,attacker,this.getPower(),"fire");
    let dmg = tmpdmg.dmg;
    if (attacker === PC) {
      maintext.delayedAddText("Flames burn you!");
    }
    //let dead = attacker.dealDamage(dmg, this.getAttachedTo(), "fire");
    let dead = DealandDisplayDamage(attacker, this.getAttachedTo(), dmg, "fire");
    ShowEffect(attacker, 700, "static.gif", RED_SPLAT_X, RED_SPLAT_Y);
    return dead;
  }
  return;
}

function FlameBladeTile() {
  this.addType("buff");
  this.name = "FlameBlade";
  this.display = "<span style='color:#df0101'>F</span>";
  this.zstatdesc = "Your weapon is sheathed in flame.";
  this.desc = "Flame Blade";
  this.level = 1;
}
FlameBladeTile.prototype = new EphemeralObject();

FlameBladeTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  this.moredesc = `(+<span style="color:cyan">${this.damage}</span>)`;
  if (who) {
    who.setLight(who.getLight() + .5);
    if ((who === PC) && !silent) {
      maintext.addText("Your weapon is sheathed in flame.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

FlameBladeTile.prototype.doEffect = function() {
  if (this.getExpiresTime() === -1) { return 0; }
  this.uses--;
  let resp = 0;
  if (this.uses) {
    if (DUTime.getGameClock() > this.getExpiresTime()) {
      resp = this.endEffect();
    }
  } else {
    resp = this.endEffect(1);
    maintext.delayedAddText("The flames on your weapon are consumed!");
  }
  return resp;
}

FlameBladeTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setLight(who.getLight() - .5);
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("The flames on your weapon flicker and die.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function FrozenTile() {
  this.addType("debuff");
  this.name = "Frozen";
  this.display = "<span style='color:lightblue'>F</span>";
  this.zstatdesc = "You are frozen.";
  this.desc = "frozen";
  this.level = 7;
  this.dispellable = 1;
}
FrozenTile.prototype = new EphemeralObject();

FrozenTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are frozen!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

FrozenTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer frozen.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function GripOfDarknessTile() {
  this.addType("debuff");
  this.name = "GripOfDarkness";
  this.display = "<span style='color:DarkGrey'>D</span>";
  this.zstatdesc = "You are gripped by darkness.";
  this.desc = "grip of darkness";
  this.level = 8;
  this.dispellable = 0;
}
GripOfDarknessTile.prototype = new EphemeralObject();

GripOfDarknessTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are gripped by darkness.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

GripOfDarknessTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("The darkness has released its grip.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function CheckGrip(code, ctrl) {
// list of passthrough codes: 191, 66, 68, 69, 72, 74, 75, 76, 77, 78, 81, 82, 83+, 84, 85, 86, 87, 88, 89, 90, 32, 13
  if (((code >= 37) && (code <= 40)) || (code === 65) || (code === 67) || (code === 71) || (code === 73) || (code === 79) || (code === 80)) {  
    // move, attack, cast, get, infuse, open, push
    let retval = {};
    retval["txt"] = "You struggle against the darkness but find you cannot move!";
    retval["fin"] = -2;
    return retval;
  } else if (code === 70) { // focus
    let retval = {};
    retval["txt"] = "You strive to focus, but your mind slips and stutters away from it.";
    retval["fin"] = -2;
    return retval;
  } else if ((code === 83) && !ctrl) {
    let retval = {};
    retval["txt"] = "The darkness defeats your eyes.";
    retval["fin"] = -2;
    return retval;
  }
  return 0;
}

function InvulnerableTile() {
  this.addType("buff");
  this.name = "Invulnerable";
  this.display = "<span style='color:cyan'>I</span>";
  this.zstatdesc = "You are invulnerable.";
  this.desc = "invulnerable";
  this.level = 7;
}
InvulnerableTile.prototype = new EphemeralObject();

InvulnerableTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are invulnerable to damage!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

InvulnerableTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are once more vulnerable to damage.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function IronFleshTile() {
  this.addType("buff");
  this.name = "IronFlesh";
  this.display = "<span style='color:#aaaaaa'>I</span>";
  this.zstatdesc = "Your skin is like iron.";
  this.desc = "Iron Flesh";
  this.level = 2;
}
IronFleshTile.prototype = new EphemeralObject();

IronFleshTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  this.moredesc = `(<span style="color:green">${this.power}</span>)`;
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("Your skin becomes hard as iron.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

IronFleshTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your skin returns to normal.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function LevitateTile() {
  this.addType("buff");
  this.name = "Levitate";
  this.display = "<span style='color:#00FFFF'>W</span>";
  this.zstatdesc = "You are able to walk on water.";
  this.desc = "Water Walk";
  this.level = 4;
}
LevitateTile.prototype = new EphemeralObject();

LevitateTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who) {
    who.addMovetype(MOVE_LEVITATE);
    if ((who === PC) && !silent) {
      maintext.addText("You begin to float a few inches off the ground.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

LevitateTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.removeMovetype(MOVE_LEVITATE);
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You sink back to the ground.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function LightTile() {
  this.addType("buff");
  this.name = "Light";
  this.display = "<span style='color:#ffff00'>L</span>";
  this.power = 2;
  this.zstatdesc = "You are followed by a glowing sphere of light.";
  this.desc = "Light";
  this.level = 1;
}
LightTile.prototype = new EphemeralObject();

LightTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  if (who) {
    who.setLight(who.getLight() + power);
    if ((who === PC) && !silent) {
      let lightdesc = "a sphere of light";
      if (power > 2) { 
        lightdesc = "a bright sphere of light"; 
        this.zstatdesc = "You are followed by a brightly glowing sphere of light.";
      }
  
      maintext.addText("You conjure " + lightdesc + ".");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

LightTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setLight(who.getLight() - this.getPower());
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your light blinks out.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function MirrorWardTile() {
  this.addType("buff");
  this.name = "MirrorWard";
  this.display = "<span style='color:#EEEEEE'>W</span>";
  this.zstatdesc = "You are protected by a mirror ward.";
  this.desc = "Mirror Ward";
  this.level = 5;
}
MirrorWardTile.prototype = new EphemeralObject();

MirrorWardTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("Ethereal mirrors surround and protect you.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

MirrorWardTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("The mirror ward fades.");
  }
  if (who === PC) { DrawCharFrame(); }
}

MirrorWardTile.prototype.findNewTarget = function(caster) {
  let curtarget = this.getAttachedTo();
  
  let localnpcs = curtarget.getHomeMap().npcs.getAll();
  let newtgt = [];
  let displayspecs = getDisplayCenter(curtarget.getHomeMap(),caster.getx(),caster.gety());
//  let pcdisplay = getDisplayCenter(curtarget.getHomeMap(),PC.getx(),PC.gety()); // just in case
  
  if ((curtarget !== PC) && (GetDistance(curtarget.getx(),curtarget.gety(),PC.getx(),PC.gety()) < 8.5 )) { newtgt.push(PC); }

  DebugWrite("magic", "MIRROR WARD is reflecting the spell...<br />");
  for (let i=0;i<localnpcs.length;i++){ 
    let val=localnpcs[i];
    if ((val !== curtarget) && (!val.specials.noact)) {
      if (GetDistance(val.getx(), val.gety(), curtarget.getx(), curtarget.gety()) < 8.5) {
        // check for on screen from caster
        if ((displayspecs.leftedge <= val.getx()) && (val.getx() <= displayspecs.rightedge) && (displayspecs.topedge <= val.gety()) && (val.gety() <= displayspecs.bottomedge)) {
          // check for LoE from curtarget 
          if (curtarget.getHomeMap().getLOS(curtarget.getx(), curtarget.gety(), val.getx(), val.gety(), 1) <= LOS_THRESHOLD) { 
            newtgt.push(val);
          }
        }
      }
    }
  };
  
  let reflectto = curtarget;
  if (newtgt.length) {
    let roll = Math.floor(Math.random()*(newtgt.length-1));
    reflectto = newtgt[roll];
    
    if (curtarget === PC) {
      maintext.addText("Your mirror ward flashes!");
    }
    if ((caster === PC) || (caster.getAttitude === "friendly")) {
      maintext.addText("The " + curtarget.getDesc() + " is protected by a mirror ward!");
    }
  }
  
  
  this.endEffect(1); // end silently
  
  return reflectto;
}

function NegateMagicTile() {
  this.addType("buff");
  this.name = "NegateMagic";
  this.display = "";
  this.power = 1;
  this.zstatdesc = "Magic has been negated.";
  this.desc = "Negate Magic";
  this.level = 6;
  this.negatedmap = "";
}
NegateMagicTile.prototype = new EphemeralObject();

NegateMagicTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  who.invisible = 1;
  return 1;
}

NegateMagicTile.prototype.eachTurn = function() {
  let negated = DU.gameflags.getFlag("negate");
  if (!negated[this.negatedmap]) {
    this.endEffect();
  } else if (DUTime.getGameClock() > negated[this.negatedmap]) {
    this.endEffect();
  }
}

NegateMagicTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  let negmap = this.negatedmap;
  let negated = DU.gameflags.getFlag("negate");
  delete negated[negmap];
  DU.gameflags.setFlag("negate", negated);
  who.deleteSpellEffect(this);
  who.expiresTime = DUTime.getGameClock();  // on gnome's next turn, it will be removed
  
  if (PC.getHomeMap().getName() === negmap) {
    maintext.addText("The ether is accessible again.");
  }

  DrawCharFrame();  
  return;
}

function ParalyzeTile() {
  this.addType("debuff");
  this.name = "Paralyze";
  this.display = "<span style='color:cyan'>P</span>";
  this.zstatdesc = "You are paralyzed.";
  this.desc = "paralyze";
  this.level = 5;
  this.dispellable = 1;
}
ParalyzeTile.prototype = new EphemeralObject();

ParalyzeTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are paralyzed!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

ParalyzeTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You can move again!");
  }
  if (who === PC) { DrawCharFrame(); }
}

function PhasedTile() {
  this.addType("buff");
  this.name = "Phased";
  this.display = "<span style='color:white'>P</span>";
  this.zstatdesc = "You have phased out.";
  this.desc = "Phased";
  this.level = 6;
}
PhasedTile.prototype = new EphemeralObject();

PhasedTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  who.invisible = 1;
  
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You phase out.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

PhasedTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  delete who.invisible;
  who.deleteSpellEffect(this);

  if ((who === PC) && !silent) {
    maintext.addText("You phase in.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function PoisonTile() {
  this.addType("debuff");
  this.name = "Poison";
  this.damagePerTick = 2;  // will deal very slow damage in combat maps
  this.damagetype = "poison";
  this.display = "<span style='color:#58FA58'>P</span>";
  this.zstatdesc = "Poison courses through your veins.";
  this.desc = "poison";
  this.level = 2;
  this.power = 1;
}
PoisonTile.prototype = new DamageOverTimeObject();

PoisonTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (IsNonLiving(who)) {
    this.endEffect();
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

PoisonTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if (who === PC) { DrawCharFrame(); }
  if ((who === PC) && !silent) {
    maintext.addText("The poison wears off.");
  }
}

function ProtectionTile() {
  this.addType("buff");
  this.name = "Protection";
  this.display = "<span style='color:#ffffff'>P</span>";
  this.zstatdesc = "You are protected by magic.";
  this.desc = "Protection";
  this.level = 1;
}
ProtectionTile.prototype = new EphemeralObject();

ProtectionTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  this.moredesc = `(+<span style="color:cyan">${this.power}</span>)`;
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("You are protected by magic.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

ProtectionTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your protective shield wears off.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function AlacrityTile() {
  this.addType("buff");
  this.name = "Alacrity";
  this.display = "<span style='color:c0c0c0'>A</span>";
  this.power = .75;
  this.zstatdesc = "You move extremely quickly.";
  this.desc = "Alacrity";
  this.level = 8;
}
AlacrityTile.prototype = new EphemeralObject();


AlacrityTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  
  who.initmult *= power;
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You begin to move more quickly.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

AlacrityTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.initmult *= (1/this.getPower());
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You slow down again.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function ReincarnateTile() {
  this.addType("buff");
  this.name = "Reincarnate";
  this.display = "<span style='color:c0c0c0'>R</span>";
  this.power = .5;
  this.zstatdesc = "You will revive upon your next death.";
  this.desc = "Reincarnate";
  this.level = 8;
}
ReincarnateTile.prototype = new EphemeralObject();


ReincarnateTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();

  if ((who === PC) && !silent) {
    maintext.delayedAddText("You will revive upon your next death.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

ReincarnateTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You die... but before you fall, you revive. The Reincarnation spell protects you, and then fades.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function ResistMagicTile() {
  this.addType("buff");
  this.name = "ResistMagic";
  this.display = "<span style='color:silver'>R</span>";
  this.power = 35;
  this.zstatdesc = "You are more resistant to magic.";
  this.desc = "Resist Magic";
  this.level = 1;
}
ResistMagicTile.prototype = new EphemeralObject();

ResistMagicTile.prototype.applyEffect = function(silent) {
  DrawCharFrame();
  this.moredesc = `(+<span style="color:cyan">${this.power}</span>)`;
  return 1;
}

ResistMagicTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You feel less resistant to magic.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function RubyLightTile() {
  this.addType("buff");
  this.name = "RubyLight";
  this.display = "<span style='color:red'>R</span>";
  this.power = 10;
  this.zstatdesc = "The space around you is lit by the power of the ruby.";
  this.desc = "Ruby's Light";
  this.level = 1;
  this.turns = 1;
}
RubyLightTile.prototype = new EphemeralObject();

RubyLightTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  if (who) {
    who.setLight(who.getLight() + power);
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

RubyLightTile.prototype.eachTurn = function() {
  if (this.turns) { this.turns = 0; }
  else {
    this.endEffect();
    DrawCharFrame();
  }
}

RubyLightTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setLight(who.getLight() - this.getPower());
  who.deleteSpellEffect(this);
  if (who === PC) { DrawCharFrame(); }
}

function SleepTile() {
  this.addType("debuff");
  this.name = "Sleep";
  this.display = "<span style='color:#e600e5'>S</span>";
  this.zstatdesc = "You are asleep.";
  this.desc = "sleep";
  this.level = 1;
  this.dispellable = 1;
}
SleepTile.prototype = new EphemeralObject();

SleepTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You fall asleep.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

SleepTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You wake up!");
  }
  if (who === PC) { DrawCharFrame(); }
}

function SlowTile() {
  this.addType("debuff");
  this.name = "Slow";
  this.display = "<span style='color:777777'>S</span>";
  this.power = 2.25;
  this.zstatdesc = "You are moving more slowly.";
  this.desc = "Slow";
  this.level = 3;
  this.dispellable = 1;
}
SlowTile.prototype = new EphemeralObject();


SlowTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  
  who.initmult *= power;
  if ((who === PC) && !silent) {
    maintext.addText("You are moving more slowly.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

SlowTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.initmult *= (1/this.getPower())
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You speed up again.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function StunnedTile() {
  this.addType("debuff");
  this.name = "Stunned";
  this.display = "<span style='color:red'>S</span>";
  this.zstatdesc = "You are stunned.";
  this.desc = "stunned";
  this.level = 5;
  this.dispellable = 0;
}
StunnedTile.prototype = new EphemeralObject();

StunnedTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You are stunned!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

StunnedTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You are no longer stunned.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function TelepathyTile() {
  this.addType("buff");
  this.name = "Telepathy";
  this.display = "<span style='color:white'>T</span>";
  this.zstatdesc = "You can detect nearby minds.";
  this.desc = "Telepathy";
  this.level = 3;
}
TelepathyTile.prototype = new EphemeralObject();

TelepathyTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if (who) {
    if ((who === PC) && !silent) {
      maintext.addText("Your mind expands.");
    }
    if (who === PC) { DrawCharFrame(); }
  }
  return 1;
}

TelepathyTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your mind contracts.");
  }
  if (who === PC) { DrawCharFrame(); }
  return -1;
}

function TimeStopTile() {
  this.addType("buff");
  this.name = "TimeStop";
  this.display = "<span style='color:cyan'>T</span>";
  this.zstatdesc = "Time bends to your will.";
  this.desc = "time stop";
  this.level = 8;
}
TimeStopTile.prototype = new EphemeralObject();

TimeStopTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You have caused time itself to stop!");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

TimeStopTile.prototype.eachTurn = function() {
  console.log("Time tick: " + PC.getMana());
  let who = this.getAttachedTo();
  if (who.getHomeMap().getScale()) {
    who.modMana(-5);
  } else {
    who.modMana(-(who.getMana()));
  }
  if (who.getMana() <= 0) {
    this.endEffect();
  }
}

TimeStopTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Time flows once more.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function TorchLightTile() {
  this.addType("buff");
  this.name = "TorchLight";
  this.display = "<span style='color:red'>T</span>";
  this.power = 1.5;
  this.zstatdesc = "You are carrying a lit torch.";
  this.desc = "Torch light";
}
TorchLightTile.prototype = new EphemeralObject();

TorchLightTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  let power = this.getPower();
  if (who) {
    who.setLight(who.getLight() + power);
    DrawCharFrame();
  }
  return 1;
}

TorchLightTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setLight(who.getLight() - this.getPower());
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("Your torch goes out.");
  }
  if (who === PC) { DrawCharFrame(); }
}

function UnconsciousEndActTile() {
  this.addType("debuff");
  this.name = "UnconsciousEndAct";
  this.display = "<span style='color:#e600e5'>U</span>";
  this.zstatdesc = "You are unconscious.";
  this.desc = "unconscious";
  this.level = 1;
}
UnconsciousEndActTile.prototype = new EphemeralObject();

UnconsciousEndActTile.prototype.applyEffect = function(silent) {

}

UnconsciousEndActTile.prototype.endEffect = function(silent) {

}

function VulnerabilityTile() {
  this.addType("debuff");
  this.name = "Vulnerability";
  this.display = "<span style='color:#0000ee'>V</span>";
  this.zstatdesc = "You are vulnerable to attack.";
  this.desc = "Vulnerability";
  this.level = 1;
  this.dispellable = 1;
}
VulnerabilityTile.prototype = new EphemeralObject();

VulnerabilityTile.prototype.applyEffect = function(silent) {
  let who = this.getAttachedTo();
  this.moredesc = `(-<span style="color:orange">${this.power}</span>)`;
  if ((who === PC) && !silent) {
    maintext.delayedAddText("You feel vulnerable.");
  }
  if (who === PC) { DrawCharFrame(); }
  return 1;
}

VulnerabilityTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
  if ((who === PC) && !silent) {
    maintext.addText("You no longer feel vulnerable.");
  }
  if (who === PC) { DrawCharFrame(); }
}



// Pseudo spell effects

function CourierFleeTile() {
  this.addType("debuff");
  this.name = "CourierFlee";
  this.display = "<span style='color:#0000ee'>C</span>";
  this.zstatdesc = "You will flee at low hp.";
  this.desc = "Courier Flee";
  this.level = 1;
  this.dispellable = 0;
}
CourierFleeTile.prototype = new EphemeralObject();

CourierFleeTile.prototype.applyEffect = function(silent) {
  return 1;
}

CourierFleeTile.prototype.doEffect = function() {
  let who = this.getAttachedTo();
  if (who.getHP() < who.getMaxHP()-30) {
    who.setHP(15);
    if (!who.specials.coward) {
      maintext.addText("The courier guard panics!");
    }
    who.specials.coward = 1;
  }
}

CourierFleeTile.prototype.eachTurn = function() {
  return this.doEffect();
}

CourierFleeTile.prototype.endEffect = function(silent) {
  return 1;
}

function CourierSurrenderTile() {
  this.addType("debuff");
  this.name = "CourierSurrender";
  this.display = "<span style='color:#0000ee'>C</span>";
  this.zstatdesc = "You will surrender without guards.";
  this.desc = "Courier Surrender";
  this.level = 1;
  this.dispellable = 0;
}
CourierSurrenderTile.prototype = new EphemeralObject();

CourierSurrenderTile.prototype.applyEffect = function(silent) {
  return 1;
}

CourierSurrenderTile.prototype.doEffect = function() {
  let who = this.getAttachedTo();
  who.setCurrentAI("Courier");
  who.setAggro(0);
  DebugWrite("ai","Set courier's AI to 'courier'.");
  if (who.getHP() < who.getMaxHP()) { who.setHP(who.getMaxHP()-1); }
}

CourierSurrenderTile.prototype.eachTurn = function() {
  return this.doEffect();
}

CourierSurrenderTile.prototype.endEffect = function(silent) {
  return 1;
}

function DelayTurnStartTile() {
  this.addType("debuff");
  this.name = "DelayTurnStart";
  this.display = "<span style='color:#0000ee'></span>";
  this.zstatdesc = "";
  this.desc = "Delay turn start";
  this.level = 1;
  this.dispellable = 0;
}
DelayTurnStartTile.prototype = new EphemeralObject();

DelayTurnStartTile.prototype.applyEffect = function(silent) {
  return 1;
}

DelayTurnStartTile.prototype.doEffect = function() {
  
}

DelayTurnStartTile.prototype.eachTurn = function() {
  return this.doEffect();
}

DelayTurnStartTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.deleteSpellEffect(this);
}

function JusticeCollapseTile() {
  this.addType("debuff");
  this.name = "JusticeCollapse";
  this.display = "<span style='color:#0000ee'>J</span>";
  this.zstatdesc = "The map is collapsing.";
  this.desc = "Map collapse";
  this.level = 1;
  this.dispellable = 0;
}
JusticeCollapseTile.prototype = new EphemeralObject();

JusticeCollapseTile.prototype.applyEffect = function(silent) {
  return 1;
}

JusticeCollapseTile.prototype.doEffect = function() {
  let npcs = PC.getHomeMap().npcs.getAll();
  let who = this.getAttachedTo();
  for (let i=0;i<npcs.length;i++) {
    if (npcs[i].getName() === "JusticeNPC") { console.log("Justice still up, orb doesn't start to end the world."); return; }
  }
  if (this.level === 1) {
    maintext.addText("This strange place begins shaking itself apart!");
    Earthquake();
  } else if (this.level === 3) {
    Earthquake();
  } else if (this.level === 5) {
    maintext.addText("Cracks appear in every surface, and a bright light shines through, overwhelming your vision! When you come to, you are... back where you started.");
    let newmap;
    if (maps.getMap(PC.returntomap)) {
      newmap = maps.getMap(PC.returntomap);
    } else {
      newmap = maps.addMap(PC.returntomap);
    }
    MoveBetweenMaps(PC,PC.getHomeMap(),newmap,PC.returntox,PC.returntoy);		  
    delete PC.returntomap;
    delete PC.returntox;
    delete PC.returntoy;
    FadeOut();
    let jc2 = localFactory.createTile("DelayTurnStart");
    jc2.setExpiresTime(-1);
    PC.addSpellEffect(jc2,1);
    setTimeout(function() { 
      DUCamera.Draw(newmap, PC.getx(), PC.gety(),PC);
      //DrawMainFrame("draw", newmap, PC.getx(), PC.gety());
      FadeIn(); 
      setTimeout(function() {
        gamestate.setMode("player");
        who.getHomeMap().deleteThing(who);
        DUTime.removeEntityFrom(who); 
      }, 1500);
    }, 1500);
  }
    
  this.level++;
}

JusticeCollapseTile.prototype.eachTurn = function() {
  return this.doEffect();
}

JusticeCollapseTile.prototype.endEffect = function(silent) {
  return 1;
}

function RemovePeterTile() {
  this.addType("debuff");
  this.name = "RemovePeter";
  this.display = "<span style='color:#0000ee'></span>";
  this.zstatdesc = "";
  this.desc = "Remove Peter when player's back is turned";
  this.level = 1;
  this.dispellable = 0;
}
RemovePeterTile.prototype = new EphemeralObject();

RemovePeterTile.prototype.applyEffect = function(silent) {
  return 1;
}

RemovePeterTile.prototype.doEffect = function() {
  let who = this.getAttachedTo();
  let distant = 0;
  if (who.getHomeMap() !== PC.getHomeMap()) { distant = 1; }
  if (GetDistance(PC.getx(),PC.gety(),who.getx(),who.gety()) > 8) { distant = 1; }
  if (distant) {
    who.getHomeMap().deleteThing(who);
    DUTime.removeEntityFrom(who);
  }
}

RemovePeterTile.prototype.eachTurn = function() {
  return this.doEffect();
}

RemovePeterTile.prototype.endEffect = function(silent) {

}

function ScouringBeldskaeTile() {
  this.addType("debuff");
  this.name = "ScouringBeldskae";
  this.display = "<span style='color:#0000ee'></span>";
  this.zstatdesc = "";
  this.desc = "Timer on the Beldskae attack";
  this.level = 1;
  this.dispellable = 0;
}
ScouringBeldskaeTile.prototype = new EphemeralObject();

ScouringBeldskaeTile.prototype.applyEffect = function(silent) {
  let applytime = DUTime.getGameClock();
  this.expiresTime = applytime + 300;

  let mainmap = maps.getMap("ellusus");
  let fea = mainmap.features.getAll();
  for (let i=0;i<fea.length;i++){
    if ((fea[i].getName() === "Towne2") && (fea[i].getEnterMap().entermap === "beldskae")) {
      fea[i].setEnterMap("beldskae_scour", fea[i].getEnterMap().enterx, fea[i].getEnterMap().entery);
      console.log("changed Beldskae's map");

      return 1;
    }
  }
  return 1;
}

ScouringBeldskaeTile.prototype.doEffect = function() {
  
}

ScouringBeldskaeTile.prototype.eachTurn = function() {
  return this.doEffect();
}

ScouringBeldskaeTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.getHomeMap().deleteThing(who);
  DUTime.removeEntityFrom(who); 

  let mainmap = maps.getMap("ellusus");
  let fea = mainmap.features.getAll();
  for (let i=0;i<fea.length;i++){
    if (fea[i].getEnterMap) {
      if (fea[i].getEnterMap().entermap === "beldskae_scour") {
        let bx = fea[i].getx();
        let by = fea[i].gety();
        let ex = fea[i].getEnterMap().enterx;
        let ey = fea[i].getEnterMap().entery;
        mainmap.deleteThing(fea[i]);
        let newbeld = localFactory.createTile("Ruins");
        newbeld.setEnterMap("beldskae_razed", ex, ey);
        newbeld.setDesc("ruins of Beldskae");
        mainmap.placeThing(bx,by,newbeld);

        if (PC.getHomeMap() === mainmap) {
          DUCamera.DrawOne(mainmap,fea[i].getx(),fea[i].gety());
          //DrawMainFrame("one",mainmap,fea[i].getx(),fea[i].gety());
        }

        DU.gameflags.setFlag("beldskae_razed",1);
        DU.gameflags.setFlag("beldskae",1);

        console.log("Beldskae has been razed.");
        return 1;
      }
    }
  }

}

function UtterlyDarkTile() {
  this.addType("buff");
  this.name = "UtterlyDark";
  this.display = "";
  this.power = 0;
  this.zstatdesc = "";
  this.desc = "Darkness";
  this.level = 1;
}
UtterlyDarkTile.prototype = new EphemeralObject();

UtterlyDarkTile.prototype.applyEffect = function(silent) {

  return 1;
}

UtterlyDarkTile.prototype.eachTurn = function() {
  let who = this.getAttachedTo();
  if (who.getHomeMap().getName() !== "uttermostdark") {
    this.endEffect(1);
    return 1;
  }
  let shepherd = who.getHomeMap().getTile(18,32).getTopNPC();
  let dist = GetDistance(PC.getx(),PC.gety(),shepherd.getx(),shepherd.gety(),"manhatten");
  let newpower = Math.max(5-dist,0);
  who.setLight(who.getLight() - (newpower-this.getPower()));
  this.setPower(newpower);
  return 1;
}

UtterlyDarkTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.setLight(who.getLight() - this.getPower());
  who.deleteSpellEffect(this);
  if (who === PC) { DrawCharFrame(); }
}

function WandBreakTile() {
  this.addType("buff");
  this.name = "WandBreak";
  this.display = "<span style='color:#0000ee'></span>";
  this.zstatdesc = "";
  this.desc = "Wand supercharged";
  this.level = 1;
  this.dispellable = 0;
}
WandBreakTile.prototype = new EphemeralObject();

WandBreakTile.prototype.applyEffect = function(silent) {
  if (!silent && (this.getAttachedTo() === PC)) {
    maintext.delayedAddText("The glow from your wand blazes in your hand!");
    this.olddam = PC.getMissile().damage;
    PC.getMissile().damage = "6d10+12";
    this.olddesc = PC.getMissile().desc;
    PC.getMissile().desc = "brightly glowing wand";
    this.oldlongdesc = PC.getMissile().longdesc;
    PC.getMissile().longdesc = "A wand that channels thunder, its energy blazing. In your hands, it does %ave% damage on average.";
  }
  return 1;
}

WandBreakTile.prototype.doEffect = function() {
  
}

WandBreakTile.prototype.eachTurn = function() {
  return this.doEffect();
}

WandBreakTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.getMissile().damage = this.olddam;
  who.getMissile().desc = this.olddesc;
  who.getMissile().longdesc = this.oldlongdesc;
  who.deleteSpellEffect(this);
  maintext.delayedAddText("Your wand's glow returns to normal.");

  return 1;
}

function WindChangeTile() {
  this.addType("buff");
  this.name = "WindChange";
  this.display = "<span style='color:cyan'>W</span>";
  this.zstatdesc = "You have controlled the direction of the winds.";
  this.desc = "Active Wind Change Spell";
  this.level = 2;
  this.dispellable = 0;

  this.winddirx = 0;
  this.winddiry = 0;
}
WindChangeTile.prototype = new EphemeralObject();

WindChangeTile.prototype.applyEffect = function(silent) {
  if (this.getAttachedTo().getHomeMap().getName() === "airplane") {
    let windstr = WindChangeGetDesc(this.winddirx,this.winddiry)
    this.getAttachedTo().getHomeMap().setUndergroundDesc(windstr);
  }
  return 1;
}

WindChangeTile.prototype.endEffect = function(silent) {
  if (this.getAttachedTo().getHomeMap().getName() === "airplane") {
    this.getAttachedTo().getHomeMap().setUndergroundDesc("  ");
  }
  this.getAttachedTo().deleteSpellEffect(this);
  return 1;
}

function WindChangeGetDesc(wx,wy) {
  if ((wx === 0) && (wy === 0)) { return "  "; }
  if ((wx === 1) && (wy === 0)) { return "West wind"; }
  if ((wx === 2) && (wy === 0)) { return "Strong west wind"; }
  if ((wx === -1) && (wy === 0)) { return "East wind"; }
  if ((wx === -2) && (wy === 0)) { return "Strong east wind"; }
  if ((wx === 0) && (wy === 1)) { return "North wind"; }
  if ((wx === 0) && (wy === 2)) { return "Strong north wind"; }
  if ((wx === 0) && (wy === -1)) { return "South wind"; }
  if ((wx === 0) && (wy === -2)) { return "Strong south wind"; }
  return "  "; 
}

// WORKING HERE: this alters the "Wind Direction" notification so show the wind direction in blue,
// and as the spell wears off the blue changes color until it expires
// Air plane needs to put the wind dir in the UI, too

function YewWandBreakTile() {
  this.addType("debuff");
  this.name = "YewWandBreak";
  this.display = "<span style='color:#0000ee'></span>";
  this.zstatdesc = "";
  this.desc = "Yew Wand on the fritz";
  this.level = 1;
  this.dispellable = 0;
}
YewWandBreakTile.prototype = new EphemeralObject();

YewWandBreakTile.prototype.applyEffect = function(silent) {
  if (!silent && (this.getAttachedTo() === PC)) {
    maintext.delayedAddText("The glow from your wand grows wan and dim.");
    this.olddam = PC.getMissile().damage;
    PC.getMissile().damage = "2d10+0";
    this.olddesc = PC.getMissile().desc;
    PC.getMissile().desc = "dimly glowing wand";
    this.oldlongdesc = PC.getMissile().longdesc;
    PC.getMissile().longdesc = "A yew wand, its energy depleted. In your hands, it does %ave% damage on average.";
  }
  return 1;
}

YewWandBreakTile.prototype.doEffect = function() {
  
}

YewWandBreakTile.prototype.eachTurn = function() {
  return this.doEffect();
}

YewWandBreakTile.prototype.endEffect = function(silent) {
  let who = this.getAttachedTo();
  who.getMissile().damage = this.olddam;
  who.getMissile().desc = this.olddesc;
  who.getMissile().longdesc = this.oldlongdesc;
  who.deleteSpellEffect(this);

  maintext.delayedAddText("Your wand's glow returns to normal.");

  return 1;
}
