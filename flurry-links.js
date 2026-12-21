import {ID, enabled, run, warn, toolbeltFlurry} from "./shared.js";
import {tr} from "./i18n.js";

// The class feature and the action granted by an archetype are separate
// PF2e documents. "Monk's Flurry" itself is a passive feat.
export const fromSource=(item,id)=>[item?.sourceId,item?._stats?.compendiumSource,item?.flags?.core?.sourceId]
 .some(s=>s?.split?.(".").pop()===id);
export function isFlurry(item){
 return ["action","feat"].includes(item?.type)&&item.system?.actionType?.value!=="passive"&&(
  (item.slug??item.system?.slug)==="flurry-of-blows"||
  fromSource(item,"NLHHHiAcdnZ5ohc2")||fromSource(item,"nbfNETdpee8CVM17")||
  /^(flurry of blows|déluge de coups|rafale de coups)$/i.test(item.name??""));
}
const itemFor=(actor,id)=>actor?.items?.get?.(id)??Array.from(actor?.items??[]).find(i=>i.id===id);

export function installFlurryLinks({hasFlurry,current,launch}){
 const handled=new Set(),spent=new Set(),posted=new Map(),listening=new WeakSet();
 Hooks.once("init",()=>{
  game.settings.register(ID,"autoFlurryCard",{
   name:tr("Déluge depuis le HUD ou une carte d’action","Use Flurry from HUD or action cards"),
   hint:tr("Avec une cible, une carte de Déluge publique envoyée par un HUD ou une macro lance les Frappes. Désactive cette option si une autre macro gère déjà les jets. Le bouton de la fiche reste disponible.",
    "With a target, posting a public Flurry card from a HUD or macro starts the Strikes. Disable this if another macro already rolls them. The character sheet button stays available."),
   config:true,scope:"world",restricted:true,type:Boolean,default:true
  });
 });
 function spentCard(m){
  return m && (spent.has(m.id)||m.flags?.[ID]?.flurryStarted===true);
 }
 function start(actor,m,automatic=false){
  if(spentCard(m))return warn(tr("Ce Déluge a déjà été lancé.","This Flurry has already been rolled."));
  if(!hasFlurry(actor))return warn(tr("Ce personnage n’a pas accès au Déluge de coups.","This character cannot use Flurry of Blows."));
  const token=current();
  if(!token||token.actor.uuid!==actor.uuid){
   if(automatic&&game.user.isGM)return;
   return warn(tr("Pion du moine introuvable. Vérifie la scène et le personnage attribué. Avec plusieurs pions, sélectionne celui à utiliser.","Monk token not found. Check the scene and assigned character. If there are several tokens, select the one to use."));
  }
  return launch(token,false,m?()=>{
   spent.add(m.id);
   for(const b of document.querySelectorAll("button.qm-flurry-launch[data-qm-source]")){
    if(b.dataset.qmSource===m.id)b.remove();
   }
   // No new action card. If persistence is unavailable, keep the local guard.
   if(m.setFlag)Promise.resolve().then(()=>m.setFlag(ID,"flurryStarted",true)).catch(e=>console.warn(ID,e));
  }:null,{automatic});
 }
 function trigger(actor,short=false,m=null){
  const button=document.createElement("button");
  if(m)button.dataset.qmSource=m.id;
  button.type="button";button.className="qm-flurry-launch";
  button.setAttribute("aria-label",tr("Lancer le Déluge de coups","Use Flurry of Blows"));
  button.title=tr("Cible un ou deux adversaires, puis lance les deux Frappes.","Target one or two foes, then roll both Strikes.");
  button.textContent=short?tr("2 Frappes","2 Strikes"):tr("Déluge de coups · 2 Frappes","Flurry of Blows · 2 Strikes");
  button.addEventListener("click",e=>{
   e.preventDefault();e.stopPropagation();run(()=>start(actor,m));
  });
  return button;
 }
 function onSheet(app,html){
  const actor=app.actor??app.document;
  const el=html?.querySelectorAll?html:html?.[0];
  if(!el||!hasFlurry(actor))return;
  for(const row of el.querySelectorAll("li.action[data-item-id]")){
   const item=itemFor(actor,row.dataset.itemId);
   if(!isFlurry(item))continue;
   const group=row.querySelector(".button-group")??row;
   if(!group.querySelector(".qm-flurry-launch"))group.append(trigger(actor,true));
   // An explicit "send to chat" on the sheet must remain a sharing action.
   const share=row.querySelector('[data-action="item-to-chat"]');
   if(share&&!listening.has(share)){
    listening.add(share);
    share.addEventListener("click",()=>{
     const time=Date.now();posted.set(item.uuid,time);
     setTimeout(()=>{if(posted.get(item.uuid)===time)posted.delete(item.uuid)},6000);
    },{capture:true});
   }
  }
 }
 for(const event of ["renderCharacterSheetPF2e","renderActorSheet","renderActorSheetV2"])Hooks.on(event,onSheet);

 function ownAction(m){
  const pf=m?.flags?.pf2e,origin=pf?.origin;
  if(!enabled("flurry")||!origin?.uuid||!["feat","action"].includes(origin.type)||pf.context||
    m.rolls?.length||m.blind||m.isContentVisible===false||m.author?.id!==game.user.id)return null;
  const item=m.item,actor=item?.actor;
  if(!isFlurry(item)||!hasFlurry(actor)||origin.actor!==actor.uuid||origin.uuid!==item.uuid||
    !isFlurry(itemFor(actor,item.id)))return null;
  if(m.speaker?.actor&&m.speaker.actor!==actor.id)return null;
  if(m.speaker?.scene&&m.speaker.scene!==canvas.scene?.id)return null;
  if(!game.user.isGM&&game.user.character&&game.user.character.id!==actor.id)return null;
  return actor;
 }
 Hooks.on("preCreateChatMessage",(m,data,options,userId)=>{
  if(userId!==game.user.id)return;
  const uuid=m.flags?.pf2e?.origin?.uuid;
  if(uuid&&posted.delete(uuid))m.updateSource({["flags."+ID+".shareOnly"]:true});
 });
 Hooks.on("createChatMessage",(m,options,userId)=>{
  if(!m.id||userId!==game.user.id||handled.has(m.id)||spentCard(m)||!canvas?.ready||
     m.whisper?.length||m.flags?.[ID]?.shareOnly||!enabled("autoFlurryCard"))return;
  const actor=ownAction(m);
  if(!actor)return;
  handled.add(m.id);
  // Toolbelt runs the linked macro for an explicit use. Leave the manual
  // button available if that macro did something other than roll Strikes.
  if(toolbeltFlurry(m))return;
  if(!game.user.targets?.size){
   warn(tr("Cible un ou deux adversaires puis clique sur « 2 Frappes » dans le chat.","Target one or two foes, then click “2 Strikes” in chat."));
   return;
  }
  run(()=>start(actor,m,true));
 });
 Hooks.on("deleteChatMessage",m=>{handled.delete(m.id);spent.delete(m.id)});
 Hooks.on("renderChatMessageHTML",(m,root)=>{
  const actor=ownAction(m);
  if(!actor||m.whisper?.length||spentCard(m))return;
  const node=root.querySelector(".message-content")??root;
  if(!node.querySelector(".qm-flurry-launch"))node.append(trigger(actor,false,m));
 });
}
