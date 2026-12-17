import {ID,enabled,option,panel,run,warn} from "./shared.js";
import {tr} from "./i18n.js";

const key="hexTravel";
const minutesValid=minutes=>Number.isSafeInteger(minutes)&&minutes>=1&&minutes<=1440;
const isHexScene=scene=>[CONST.GRID_TYPES.HEXODDR,CONST.GRID_TYPES.HEXEVENR,
 CONST.GRID_TYPES.HEXODDQ,CONST.GRID_TYPES.HEXEVENQ].includes(scene?.grid.type);
const inCombat=scene=>game.combats?.some(combat=>combat.started&&(!combat.scene||combat.scene.id===scene.id));

export function hexTravel(){
 if(!game.user.isGM)return;
 const scene=canvas.scene;
 if(!isHexScene(scene))return warn(tr("Ouvre une carte à grille hexagonale.","Open a hex-grid map."));
 const config=scene.getFlag(ID,key);
 panel(tr("Hexploration","Hexploration"),`
 <label><input type="checkbox" data-enabled ${config?.enabled?"checked":""}>
 ${tr("Avancer l’heure sur cette carte","Advance world time on this map")}</label>
 <label>${tr("Pion représentant le groupe","Party travel token")}
 <select><option value="">${tr("Choisir un pion…","Choose a token…")}</option>
 ${scene.tokens.map(token=>option(token.id,token.name,token.id===config?.tokenId)).join("")}</select></label>
 <label>${tr("Minutes par hexagone","Minutes per hex")}
 <input data-minutes type="number" min="1" max="1440" value="${config?.minutes??480}" required></label>
 <p>${tr("Règle la durée selon la vitesse du groupe et le terrain. Le trajet validé du pion choisi suffit à avancer l’heure.",
 "Set the travel duration for the party’s speed and terrain. A completed move by the chosen token advances world time.")}</p>
 <button data-save>${tr("Enregistrer","Save")}</button>`,dialog=>{
  const button=dialog.querySelector("[data-save]");
  button.onclick=()=>run(async()=>{
   const active=dialog.querySelector("[data-enabled]").checked;
   const tokenId=dialog.querySelector("select").value;
   const minutes=dialog.querySelector("[data-minutes]").valueAsNumber;
   if(active&&(!scene.tokens.has(tokenId)||!minutesValid(minutes)))
    return warn(tr("Choisis un pion et saisis une durée de 1 à 1 440 minutes.","Choose a token and enter a duration of 1 to 1,440 minutes."));
   button.disabled=true;
   try{
    await scene.setFlag(ID,key,{enabled:active,tokenId,minutes:minutesValid(minutes)?minutes:480});
    dialog.close();
   }finally{button.disabled=false}
  });
 });
}

let pending=Promise.resolve();
Hooks.on("moveToken",(token,movement)=>{
 if(!game.user.isGM||game.users.activeGM?.id!==game.user.id||!enabled(key))return;
 const scene=token.parent;
 if(!isHexScene(scene)||inCombat(scene))return;
 const config=scene.getFlag(ID,key);
 if(!config?.enabled||config.tokenId!==token.id||!minutesValid(config.minutes))return;
 if(!["dragging","keyboard"].includes(movement.method))return;
 // Foundry measures the portion traversed in this update, including intermediate hexes.
 const spaces=movement.passed?.spaces;
 if(!Number.isSafeInteger(spaces)||spaces<=0)return;
 if(movement.passed.waypoints?.some(point=>point.action==="teleport"))return;
 const seconds=spaces*config.minutes*60;
 if(!Number.isSafeInteger(seconds))return;
 pending=pending.then(()=>run(()=>game.time.advance(seconds)));
});
