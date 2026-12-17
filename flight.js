import {ID, enabled, esc, panel, run, warn} from "./shared.js";
import {tr} from "./i18n.js";

const ground = token => token.document.getFlag(ID, "flight")?.ground;
const flying = token => Number.isFinite(ground(token)) && token.document.elevation > ground(token);
const flySpeed = actor => {
 const speed = actor.system?.movement?.speeds?.fly
   ?? actor.system?.attributes?.speed?.otherSpeeds?.find(entry => entry.type === "fly");
 return Number(speed?.total ?? speed?.value ?? 0);
};
const editable = token => token?.document?.isOwner && token.actor?.isOwner &&
 ["character", "npc"].includes(token.actor.type) && (!token.document.hidden || game.user.isGM);
const canFly = token => editable(token) && flySpeed(token.actor) > 0;
const sceneUnit = () => canvas.scene.grid.units ?? "";
const length = value => Number.isFinite(value) ? value + (sceneUnit() ? " " + sceneUnit() : "") : "—";
function tokenFromUuid(uuid) {
 if(typeof uuid!=="string")return null;
 const token=canvas.tokens.get(uuid.split(".").at(-1));
 return token?.document?.uuid===uuid?token:null;
}

// Observe the native PF2e attack after it is posted. Leave the roll and its
// range handling to the actor sheet and the system.
Hooks.on("createChatMessage",(message,_options,userId)=>{
 if(userId!==game.user.id||!enabled("flight")||!globalThis.canvas?.ready||
    message.speaker?.scene!==canvas.scene?.id)return;
 const context=message.flags?.pf2e?.context;
 if(context?.type!=="attack-roll")return;
 const source=tokenFromUuid(context.origin?.token)??canvas.tokens.get(message.speaker.token);
 const target=tokenFromUuid(context.target?.token);
 if(!source||!target||source===target||(!game.user.isGM&&(!target.isVisible||target.document.hidden)))return;
 const difference=Math.abs(source.document.elevation-target.document.elevation);
 if(!Number.isFinite(difference)||difference===0)return;
 warn(esc(tr("Écart d’altitude de "+length(difference)+" entre "+source.name+" et "+target.name+".",
  "Elevation difference of "+length(difference)+" between "+source.name+" and "+target.name+".")));
});

export function flight(token) {
 if(!enabled("flight")||!editable(token))return;
 const scene=canvas.scene;
 const step=Number(scene.grid.distance)||5;
 const altitude=token.document.elevation;
 const base=ground(token);
 const speed=flySpeed(token.actor);
 const controls=canFly(token)||Number.isFinite(base);
 panel(tr("Vol · ","Flight · ")+token.name,`
  <div class="qm-flight-summary"><b>${tr("Altitude","Elevation")} · ${esc(length(altitude))}</b>
  <small>${speed?tr("Vitesse de vol ","Fly Speed ")+esc(length(speed)):tr("Aucune vitesse de vol active","No active Fly Speed")}</small></div>
  ${controls?`<label>${tr("Altitude souhaitée","Desired elevation")}
    <input type="number" step="any" required data-altitude value="${Number.isFinite(base)?altitude:altitude+step}"></label>
   <div class="qm-flight-buttons"><button type="button" data-step="-1">− ${esc(length(step))}</button>
    <button type="button" data-step="1">+ ${esc(length(step))}</button></div>
   <button class="qm-main" data-flight="set">${Number.isFinite(base)?tr("Appliquer l’altitude","Set elevation"):tr("Décoller","Take off")}</button>
   ${Number.isFinite(base)?`<button data-flight="land">${tr("Atterrir","Land")} · ${esc(length(base))}</button>`:""}`:""}
  <small>${tr("Lance les attaques depuis la fiche PF2e.","Roll attacks from the PF2e sheet.")}</small>`,d=>{
  const input=d.querySelector("[data-altitude]");
  for(const button of d.querySelectorAll("[data-step]"))button.onclick=()=>{input.value=Number(input.value)+step*Number(button.dataset.step)};
  for(const button of d.querySelectorAll("[data-flight]"))button.onclick=()=>run(async()=>{
   const current=canvas.scene===scene&&canvas.tokens.get(token.id);
   if(!editable(current))return warn(tr("Pion indisponible.","Token unavailable."));
   const currentGround=ground(current);
   const land=button.dataset.flight==="land";
   if(land&&!Number.isFinite(currentGround))return;
   if(!land&&(!canFly(current)||!input.reportValidity()))return;
   const home=Number.isFinite(currentGround)?currentGround:current.document.elevation;
   const elevation=land?home:input.valueAsNumber;
   if(!Number.isFinite(elevation))return;
   if(!land&&elevation<=home)return warn(tr("Choisis une altitude au-dessus du sol ou utilise Atterrir.","Choose an elevation above the landing point or use Land."));
   const buttons=[...d.querySelectorAll("[data-flight]")];
   buttons.forEach(b=>b.disabled=true);
   try{
    await current.document.update({elevation,["flags."+ID+".flight"]:land?null:{ground:home}});
    d.close();
   }finally{buttons.forEach(b=>b.disabled=false)}
  });
 });
}

Hooks.on("renderTokenHUD",(hud,html)=>{
 if(!enabled("flight"))return;
 const root=html?.querySelector?html:html?.[0];
 const token=hud.object;
 if(!root||(!canFly(token)&&!(editable(token)&&Number.isFinite(ground(token))))||root.querySelector(".qm-flight-hud"))return;
 const column=root.querySelector(".col.left,.column.left,.col.right,.column.right");
 if(!column)return;
 const button=document.createElement("button");
 button.type="button";button.className="control-icon qm-flight-hud";
 button.dataset.tooltip=tr("Vol et altitude","Flight and elevation");
 button.setAttribute("aria-label",button.dataset.tooltip);
 button.innerHTML='<i class="fa-solid fa-feather-pointed" aria-hidden="true"></i>';
 button.onclick=e=>{e.preventDefault();e.stopPropagation();run(()=>flight(token))};
 column.append(button);
});

const markers=new Map();
let ticker=null;
function removeMarker(token){
 const marker=markers.get(token);
 if(!marker)return;
 markers.delete(token);
 if(!marker.root.destroyed)marker.root.destroy({children:true});
 if(!markers.size){ticker?.remove(animate);ticker=null}
}
function animate(){
 const time=performance.now();
 const reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 for(const [token,marker] of markers){
  if(marker.root.destroyed||token.destroyed){removeMarker(token);continue}
  if(!token.isVisible)continue;
  const phase=reduced?0:Math.sin(time/420);
  marker.wings.y=phase*marker.lift;
  marker.shadow.alpha=.75+phase*.12;
 }
}
function mark(token){
 if(!token?.document)return;
 if(!globalThis.PIXI?.Graphics||!enabled("flight")||!flying(token)){
  removeMarker(token);return;
 }
 const width=token.w,height=token.h;
 if(!(width>0&&height>0))return;
 const old=markers.get(token);
 if(old&&!old.root.destroyed&&old.width===width&&old.height===height)return;
 removeMarker(token);
 const root=new PIXI.Container();
 root.eventMode="none";root.interactiveChildren=false;
 const shadow=new PIXI.Graphics();
 const wings=new PIXI.Graphics();
 const lineWidth=Math.max(2,width*.023);
 if(typeof shadow.ellipse==="function"&&typeof shadow.fill==="function"){
  shadow.ellipse(width/2,height*.84,width*.31,height*.1).fill({color:0x0b0d11,alpha:.56});
 }else{
  shadow.beginFill(0x0b0d11,.56).drawEllipse(width/2,height*.84,width*.31,height*.1).endFill();
  wings.lineStyle(lineWidth,0x83e7de,.88);
 }
 wings.moveTo(width*.18,height*.51).lineTo(width*.32,height*.35).lineTo(width*.43,height*.48);
 wings.moveTo(width*.57,height*.48).lineTo(width*.68,height*.35).lineTo(width*.82,height*.51);
 wings.stroke?.({color:0x83e7de,alpha:.88,width:lineWidth,cap:"round",join:"round"});
 root.addChild(shadow,wings);token.addChild(root);
 markers.set(token,{root,wings,shadow,width,height,lift:Math.min(7,height*.07)});
 if(!ticker){ticker=canvas.app?.ticker??null;ticker?.add(animate)}
}

Hooks.on("drawToken",mark);
Hooks.on("refreshToken",mark);
Hooks.on("updateToken",document=>mark(document.object));
Hooks.on("canvasReady",()=>{for(const token of canvas.tokens.placeables)mark(token)});
Hooks.on("destroyToken",removeMarker);
Hooks.on("canvasTearDown",()=>{for(const token of [...markers.keys()])removeMarker(token)});
