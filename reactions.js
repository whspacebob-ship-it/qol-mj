import {incomingDamage,blockDamage,managedByZone,validateZoneBlock,appliedByToolbelt} from "./shield-block.js";
import {announceReaction,beginReaction,externalReactionSpent,markReaction,spentReaction} from "./reaction-tracking.js";
import {active,chatClass,enabled,list,esc,run,warn,panel,option} from "./shared.js";
import {tr} from "./i18n.js";
const types={
 "reactive-strike":"move","attack-of-opportunity":"move","stand-still":"move",
 "shield-block":"damage","nimble-dodge":"attack","opportune-riposte":"miss","riposte":"miss",
 "retributive-strike":"ally","glimpse-of-redemption":"ally","liberating-step":"ally","champions-reaction":"ally"
};
const available=a=>Array.from(a.items).filter(i=>!i.isSuppressed&&(i.system?.actionType?.value==="reaction"||types[i.slug]));
const near=(t,x,reach)=>t===x||t.distanceTo?.(x)<=reach;
const reach=t=>Number(t.actor.getReach?.({action:"attack"})??t.actor.system.attributes?.reach?.base??5);
const pending=new Map();
function offer(t,x,kind,items,message){
 if(!items.length||spentReaction(t))return;
 const key=t.id+kind;
 if(pending.has(key))pending.get(key).remove();
 const b=document.createElement("button");b.className="qm-alert";
 const reason={
  move:tr("Déplacement possible","Possible movement"),
  damage:tr("Dégâts à vérifier","Check damage"),
  attack:tr("Attaque ciblée","Targeted by an attack"),
  miss:tr("Échec critique adverse","Enemy’s critical failure"),
  ally:tr("Allié touché ?","Ally hit?"),
  ranged:tr("Attaque à distance","Ranged attack"),
  manipulate:tr("Manipulation possible","Possible manipulate action")
 }[kind];
 b.textContent=t.name+" · "+reason+" — "+items.map(i=>i.name).join(", ");
 b.title=tr("Vérifier les conditions et choisir une réaction","Check the requirements and choose a reaction");
 const remove=()=>{b.remove();if(pending.get(key)===b)pending.delete(key)};
 b.onclick=()=>{remove();run(()=>reactions(t,x,items,message))};
 pending.set(key,b);
 let box=document.getElementById("qm-alerts");
 if(!box){box=document.createElement("div");box.id="qm-alerts";document.body.append(box)}
 box.append(b);setTimeout(remove,16000);
}
function actors(){
 return enabled("reactions")&&globalThis.canvas?.ready&&game.combat?.started?
 list().filter(t=>game.combat.turns.some(c=>c.tokenId===t.id)&&(!game.user.isGM||!t.actor.hasPlayerOwner)): [];
}
function move(x,kind){
 if(!x?.isVisible)return;
 for(const t of actors()){
  if(t===x||t.document.disposition===x.document.disposition||!near(t,x,reach(t)))continue;
  offer(t,x,kind,available(t.actor).filter(i=>types[i.slug]==="move"&&(kind==="move"||i.slug!=="stand-still")));
 }
}
const positions=new Map();
function remember(doc){
 positions.set(doc.id,{x:doc.x,y:doc.y});
}
Hooks.on("canvasReady",()=>{positions.clear();for(const t of canvas.tokens.placeables)remember(t.document)});
Hooks.on("createToken",doc=>{if(doc.parent===canvas.scene)remember(doc)});
Hooks.on("updateToken",(doc,ch)=>{
 if(!("x" in ch||"y" in ch)||doc.parent!==canvas.scene)return;
 const x=doc.object;
 const old=positions.get(doc.id);remember(doc);
 if(!old||!x?.isVisible||!canvas.scene.grid.size)return;
 const grid=canvas.scene.grid;
 for(const t of actors()){
  if(t===x||t.document.disposition===doc.disposition)continue;
  const dx=Math.max(0,t.document.x-old.x-doc.width*grid.size,old.x-t.document.x-t.document.width*grid.size);
  const dy=Math.max(0,t.document.y-old.y-doc.height*grid.size,old.y-t.document.y-t.document.height*grid.size);
  if((Math.max(dx,dy)/grid.size+1)*grid.distance<=reach(t))
   offer(t,x,"move",available(t.actor).filter(i=>types[i.slug]==="move"));
 }
});
Hooks.on("createChatMessage",m=>{
 if(!enabled("reactions")||!game.combat?.started||!m.isContentVisible||m.blind||m.whisper?.length)return;
 const c=m.flags?.pf2e?.context;if(!c)return;
 const x=canvas.tokens.get(m.speaker?.token??c.token);
 if(!x?.isVisible)return;
 if(c.traits?.includes("manipulate"))move(x,"manipulate");
 else if(c.type==="attack-roll"&&c.options?.includes("item:ranged"))move(x,"ranged");
 const y=canvas.tokens.placeables.find(t=>t.document.uuid===c.target?.token);
 if(!y?.isVisible)return;
 for(const t of actors()){
  const items=available(t.actor);
  if(y===t&&c.type==="attack-roll"){
   offer(t,x,"attack",items.filter(i=>types[i.slug]==="attack"));
   if(c.outcome==="criticalFailure")offer(t,x,"miss",items.filter(i=>types[i.slug]==="miss"));
  }
  if(c.type==="damage-roll"&&x!==t){
   if(y===t){
    if(!appliedByToolbelt(t,m))offer(t,x,"damage",items.filter(i=>types[i.slug]==="damage"),m);
   }
   else if(y.document.disposition===t.document.disposition&&near(t,y,15)&&near(t,x,15))
    offer(t,x,"ally",items.filter(i=>types[i.slug]==="ally"));
  }
 }
});
export function reactions(t,x,subset,message){
 const hit=message??incomingDamage(t);
 const tracked=managedByZone(hit);
 const items=subset??available(t.actor);
 const strikes=(t.actor.system.actions??[]).filter(s=>s.ready!==false&&s.variants?.[0]&&s.item?.isMelee!==false);
 const spent=spentReaction(t);
 const target=x??[...game.user.targets][0];
 panel(tr("Réactions","Reactions")+" · "+t.name,`<p>${spent?tr("Réaction signalée comme utilisée.","Reaction marked as used."):tr("Vérifie le déclencheur, la portée et les exceptions avant de confirmer.","Check the trigger, reach and exceptions before confirming.")}</p>
 ${items.map((i,j)=>`<div class="qm-item"><b>${esc(i.name)}</b><button data-info="${j}">${tr("Lire","Read")}</button><button data-use="${j}" ${spent?(game.user.isGM?"data-gm-override":"disabled"):""}>${spent&&game.user.isGM?tr("Forcer (MJ)","Force (GM)"):types[i.slug]==="move"?tr("Frapper","Strike"):i.slug==="shield-block"?(tracked?tr("Annoncer dans Zone MJ","Announce in Zone MJ"):tr("Bloquer les dégâts","Block damage")):tr("Signaler","Announce")}</button></div>`).join("")||`<p>${tr("Aucune réaction sur la fiche.","No reactions on the character sheet.")}</p>`}
 ${items.some(i=>types[i.slug]==="move")?`<label>${tr("Frappe sans pénalité contre","Strike without a multiple attack penalty against")} ${esc(target?.name??tr("une cible à désigner","a target of your choice"))}<select>${strikes.map((s,j)=>option(j,s.label??s.item.name)).join("")}</select></label>`:""}
 <small>${tr("« Signaler » publie la réaction. Pour les dégâts gérés par Zone MJ, le MJ valide le blocage et applique les dégâts dans son suivi. Pour Aider, utilise la carte préparée dans le chat.","“Announce” posts the reaction to chat. For damage managed by Zone MJ, the GM confirms the block and applies damage from its tracker. To Aid, use the prepared card in chat.")}</small>
 ${game.combat?.started&&enabled("localReactions")&&!externalReactionSpent(t)?`<button data-toggle>${spent?tr("Rétablir la réaction","Restore reaction"):tr("Marquer comme utilisée","Mark as used")}</button>`:""}`,d=>{
 d.onclick=e=>run(async()=>{
  const b=e.target.closest("button");if(!b||!t.actor.isOwner)return;
  if(b.hasAttribute("data-toggle")){
   const used=spentReaction(t);
   if(externalReactionSpent(t))return warn(tr("Rétablis la réaction dans le compteur qui la suit.","Restore the reaction in its action tracker."));
   d.close();
   if(used)return markReaction(t,false);
   if(!active("pf2e-auto-action-tracker"))return markReaction(t);
   const message=await announceReaction(t,tr("Réaction utilisée","Reaction used"));
   return markReaction(t,true,{recorded:!!message});
  }
  if(b.dataset.info!==undefined){d.close();return items[b.dataset.info].sheet.render(true)}
  const i=items[b.dataset.use];if(!i)return;
  if(spentReaction(t)&&!(game.user.isGM&&b.hasAttribute("data-gm-override")))
   return warn(tr("Réaction déjà utilisée. Rouvre le panneau pour actualiser les options.","Reaction already used. Reopen the panel to refresh your options."));
  const release=beginReaction(t);
  if(!release)return;
  try{
   if(types[i.slug]==="move"){
    const strike=strikes[d.querySelector("select").value];
    if(!strike||!target||target===t)return warn(tr("Choisis une cible et une Frappe de mêlée.","Choose a target and a melee Strike."));
    d.close();if(!await strike.variants[0].roll({target,options:["action:"+i.slug,"action:reaction","qol-mj:reaction"]}))return;
   }else{
    d.close();
    // Preserve the original item's PF2e card and annotate it before publishing.
    const draft=await i.toMessage(null,{create:false});
    if(!draft?.toObject)return;
    const data=draft.toObject();
    data.flags??={};
    data.flags.pf2e??={};
    data.flags.pf2e.context={...data.flags.pf2e.context,type:"reaction",options:["action:reaction","qol-mj:reaction"]};
    const originOptions=data.flags.pf2e.origin?.rollOptions;
    if(Array.isArray(originOptions)&&!originOptions.includes("origin:action:slug:use-action")){
     originOptions.push("origin:action:slug:use-action");
    }
    data.flavor=(data.flavor??"")+' <span class="action-glyph">R</span>';
    if(active("pf2e-auto-action-tracker"))data.flags["pf2e-auto-action-tracker"]={...data.flags["pf2e-auto-action-tracker"],isExplicitUse:true};
    if(i.slug==="shield-block"){
     const source=hit?.id?game.messages.get(hit.id)??hit:hit;
     if(managedByZone(source)){
      validateZoneBlock(t,source);
      data.speaker=chatClass().getSpeaker({token:t.document,actor:t.actor});
      data.flags["zone-mj"]={reaction:{source:source.id,token:t.document.uuid,slug:i.slug}};
     }else await blockDamage(t,source);
    }
    if(!await chatClass().create(data))return;
   }
   await markReaction(t,true,{recorded:true});
  }finally{release()}
 });
 });
}
