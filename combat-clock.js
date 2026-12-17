import {ID,enabled} from "./shared.js";
import {tr} from "./i18n.js";

const setting="combatClock";
const secondsPerRound=6;
const clocks=new Set();

Hooks.once("init",()=>{
 game.settings.register(ID,setting,{
  scope:"world",restricted:true,config:true,type:Boolean,default:true,requiresReload:true,
  name:tr("Horloge de combat","Combat clock"),
  hint:tr("Affiche l’heure du monde dans le suivi de combat et rétablit les 6 secondes par round PF2e si Foundry n’a aucune durée de combat configurée.",
   "Show the world time in the combat tracker and restore PF2e’s 6 seconds per round if Foundry has no combat duration configured.")
 });
});

Hooks.once("ready",()=>{
 if(!enabled(setting)||game.system?.id!=="pf2e"||!CONFIG.time)return;
 // Foundry advances world time itself. Preserve any durations set by the system or another module.
 if(!(CONFIG.time.roundTime>0) && !(CONFIG.time.turnTime>0))CONFIG.time.roundTime=secondsPerRound;
});

function updateClock(clock){
 const time=game.pf2e?.worldClock?.timeAsString;
 clock.hidden=!time;
 clock.textContent=time ? tr("Heure du monde","World time")+" · "+time : "";
}

Hooks.on("renderCombatTracker",(app,html)=>{
 const root=html?.querySelector ? html : html?.[0];
 if(!root?.querySelector)return;
 const existing=root.querySelector(".qm-combat-clock");
 if(existing){clocks.delete(existing);existing.remove()}
 if(!enabled(setting)||!(app.viewed??game.combat)?.started)return;
 if(!game.user.isGM && !game.pf2e?.settings?.worldClock?.playersCanView)return;
 const clock=document.createElement("p");
 clock.className="qm-combat-clock";
 updateClock(clock);
 const header=root.querySelector(".combat-tracker-header, .combat-tracker-header-container");
 if(header)header.after(clock);
 else root.prepend(clock);
 clocks.add(clock);
});

Hooks.on("updateWorldTime",()=>{
 for(const clock of clocks){
  if(clock.isConnected)updateClock(clock);
  else clocks.delete(clock);
 }
});
