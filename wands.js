import {ID,chatClass,enabled,esc,panel,run,warn} from "./shared.js";
import {tr} from "./i18n.js";

const key="wandOvercharge";
const busy=new Map();
const casting=new Map();

const isWand=item=>item?.type==="consumable"&&item.category==="wand"&&!!item.system.spell;
const day=()=>game.pf2e?.worldClock?.worldTime?.toISODate?.()??String(Math.floor(game.time.worldTime/86400));
const state=item=>item.getFlag(ID,key);
const present=item=>item.actor?.items.get(item.id);
const canUse=item=>isWand(item)&&item.actor?.isOwner&&(item.isIdentified||game.user.isGM);

export function wandAction(item){
 const entry=state(item);
 if(["casting","check","result"].includes(entry?.phase))return "resume";
 if(item.isDestroyed)return null;
 if(item.uses.value>0)return item.isBroken?null:"cast";
 if(entry?.day===day()&&entry.phase==="done")return "repeat";
 return item.isBroken?null:"overcharge";
}

const labels=()=>({
 cast:tr("Lancer le sort","Cast spell"),
 overcharge:tr("Surcharger","Overcharge"),
 resume:tr("Reprendre la surcharge","Resume overcharge"),
 repeat:tr("Surcharger de nouveau","Overcharge again")
});

function status(item){
 const count=`${item.uses.value}/${item.uses.max}`;
 if(item.isDestroyed)return tr("Détruite","Destroyed");
 if(item.isBroken)return tr("Brisée","Broken")+" · "+count;
 if(state(item)?.day===day()&&state(item)?.phase==="done")return count+" · "+tr("Déjà surchargée aujourd’hui","Already overcharged today");
 return count;
}

Hooks.on("preCreateChatMessage",(message,_data,_options,userId)=>{
 if(userId!==game.user.id)return;
 const flags=message.flags?.pf2e;
 const actor=flags?.origin?.actor;
 const attempt=casting.get(actor);
 if(!attempt||flags.casting?.embeddedSpell?._id!==attempt.spellId||
    !flags.origin.rollOptions?.includes("origin:action:slug:cast-a-spell"))return;
 message.updateSource({[`flags.${ID}.wandCast`]:attempt.id});
});

const castRecorded=id=>game.messages.find(message=>message.getFlag?.(ID,"wandCast")===id);

const report=(item,content)=>chatClass().create({
 speaker:chatClass().getSpeaker({actor:item.actor}),
 content:`<p><strong>${esc(item.name)}</strong> · ${esc(content)}</p>`
});

async function destroy(item,content){
 const data={actor:item.actor,name:item.name};
 if(!await item.delete())throw Error(tr("La baguette n’a pas pu être détruite.","The wand could not be destroyed."));
 await report(data,content);
}

async function resolveCheck(item,entry) {
 if(entry.phase==="check"){
  const {Check,CheckModifier}=game.pf2e;
  const roll=await Check.roll(new CheckModifier(tr("Surcharge · ","Overcharge · ")+item.name,{modifiers:[]}),{
   actor:item.actor,item,type:"flat-check",dc:{value:10},skipDialog:true
  });
  if(!Number.isFinite(roll?.total))return warn(tr("Jet interrompu. Tu peux reprendre la surcharge.","Roll interrupted. You can resume the overcharge."));
  entry={...entry,phase:"result",success:roll.total>=10};
  if(!await item.setFlag(ID,key,entry))throw Error(tr("Impossible d’enregistrer le résultat.","Could not save the result."));
 }
 if(!entry.success)return destroy(item,tr("Échec de la surcharge · baguette détruite.","Overcharge failed · wand destroyed."));
 // Generic PF2e wands have no configured HP. Use the standard thin wooden item values.
 const {max,brokenThreshold,value}=item.hitPoints;
 const hp=max>=2?{value:Math.max(1,Math.min(value,brokenThreshold))}:{max:12,value:6};
 const update=Object.fromEntries(Object.entries(hp).map(([attribute,amount])=>[`system.hp.${attribute}`,amount]));
 if(max<2)update["system.hardness"]=3;
 update[`flags.${ID}.${key}`]={day:entry.day,phase:"done"};
 if(!await item.update(update))throw Error(tr("Impossible d’enregistrer la baguette brisée.","Could not record the broken wand."));
 await report(item,tr("Surcharge réussie · baguette brisée.","Overcharge succeeded · wand broken."));
}

async function confirmRisk(item,action){
 const warning=action==="repeat"?
  tr("Une deuxième surcharge le même jour détruit la baguette sans lancer de sort.","A second overcharge on the same day destroys the wand without casting a spell."):
  tr("Le sort est lancé, puis un jet nu DD 10 brise ou détruit la baguette.","The spell is cast, then a DC 10 flat check breaks or destroys the wand.");
 return foundry.applications.api.DialogV2.confirm({window:{title:item.name},content:`<p>${esc(warning)}</p>`,
  yes:{label:labels()[action]},no:{label:tr("Annuler","Cancel")},rejectClose:false});
}

export async function useWand(document){
 if(!document)return;
 let item=present(document);
 if(!canUse(item)||!enabled("wands"))return;
 if(item.quantity!==1)return warn(tr("Sépare les baguettes empilées pour suivre leurs charges individuellement.","Split stacked wands to track each wand’s charges."));
 const actorUuid=item.actor.uuid;
 if(busy.has(actorUuid))return;
 const action=wandAction(item);
 if(!action)return warn(tr("Cette baguette ne peut pas être utilisée dans son état actuel.","This wand cannot be used in its current state."));
 busy.set(actorUuid,item.id);
 try{
  if(action==="cast")return await item.consume();
  if(action!=="resume"&&!await confirmRisk(item,action))return;
  item=present(document);
  if(!canUse(item)||item.quantity!==1||wandAction(item)!==action)return;
  if(action==="repeat")return await destroy(item,tr("Deuxième surcharge de la journée · baguette détruite sans lancer le sort.",
   "Second overcharge today · wand destroyed without casting."));
  let entry=state(item);
  if(action==="overcharge"){
   const spell=item.embeddedSpell;
   if(!spell||item.system.uses.autoDestroy)return warn(tr("Cette baguette doit contenir un sort et rester dans l’inventaire à zéro charge.",
    "This wand must contain a spell and remain in inventory at zero charges."));
   if(!item.actor.spellcasting?.canCastConsumable(item)&&!item.actor.itemTypes.feat.some(feat=>feat.slug==="trick-magic-item"))
    return warn(tr("Ce personnage ne peut pas lancer le sort de cette baguette.","This character cannot cast the wand’s spell."));
   entry={day:day(),phase:"casting",id:foundry.utils.randomID(),spellId:spell.id};
   if(!await item.setFlag(ID,key,entry))return;
   casting.set(actorUuid,entry);
   try{await item.consume()}finally{casting.delete(actorUuid)}
   // A cancelled or failed Trick Magic Item attempt never casts the spell.
   if(!castRecorded(entry.id)){
    await item.unsetFlag(ID,key);
    return warn(tr("Le sort n’a pas été lancé. Aucune surcharge comptabilisée.","The spell was not cast. No overcharge was recorded."));
   }
  }
  if(entry.phase==="casting"){
   if(!castRecorded(entry.id)){
    if(!game.user.isGM)return warn(tr("Lancer précédent interrompu. Demande au MJ de vérifier le chat.",
     "The previous cast was interrupted. Ask the GM to check chat."));
    const decision=await foundry.applications.api.DialogV2.wait({
     window:{title:item.name},content:`<p>${tr("Vérifie dans le chat si le sort a été lancé avant l’interruption.",
      "Check whether the spell was cast in chat before the interruption.")}</p>`,
     buttons:[
      {action:"cast",label:tr("Sort lancé · reprendre le jet","Spell cast · resume check"),callback:()=>"cast"},
      {action:"reset",label:tr("Sort non lancé · réinitialiser","Spell not cast · reset"),callback:()=>"reset"},
      {action:"cancel",label:tr("Annuler","Cancel"),callback:()=>null}
     ],rejectClose:false
    });
    if(state(item)?.id!==entry.id||state(item)?.phase!=="casting")return;
    if(decision==="reset")return item.unsetFlag(ID,key);
    if(decision!=="cast")return;
   }
   entry={...entry,phase:"check"};
   if(!await item.setFlag(ID,key,entry))return;
  }
  await resolveCheck(item,entry);
 }finally{busy.delete(actorUuid)}
}

export function wands(token){
 const actor=token?.actor??game.user.character;
 if(!actor?.isOwner)return warn(tr("Choisis un personnage.","Choose a character."));
 const items=actor.items.filter(canUse);
 panel(tr("Baguettes","Wands"),items.map(item=>{
  const action=wandAction(item);
  return `<div class="qm-item"><span>${esc(item.name)} · ${esc(status(item))}</span>
   ${action?`<button data-wand="${esc(item.id)}">${esc(labels()[action])}</button>`:""}</div>`;
 }).join("")||tr("Aucune baguette identifiée.","No identified wands."),dialog=>{
  dialog.onclick=event=>{
   const button=event.target.closest("[data-wand]");
   if(!button)return;
   dialog.close();
   run(()=>useWand(actor.items.get(button.dataset.wand)));
  };
 });
}

function decorateSheet(app,html){
 if(!enabled("wands"))return;
 const actor=app.actor??app.document;
 if(!actor?.isOwner||!["character","npc"].includes(actor.type))return;
 const root=html?.querySelector?html:html?.[0];
 if(!root?.querySelectorAll)return;
 for(const row of root.querySelectorAll("li[data-item-id]")){
  const item=actor.items.get(row.dataset.itemId);
  if(!canUse(item))continue;
  const place=row.querySelector(":scope > .data .item-name");
  if(!place)continue;
  const label=place.querySelector("[data-qm-wand]")??document.createElement("button");
  const action=wandAction(item);
  label.type="button";
  label.dataset.qmWand=item.id;
  label.textContent=action?labels()[action]:status(item);
  label.disabled=!action;
  label.onclick=event=>{
   event.preventDefault();
   event.stopPropagation();
   run(()=>useWand(actor.items.get(item.id)));
  };
  if(!label.isConnected)place.append(label);
 }
 if(root.dataset.qmWandsBound)return;
 root.dataset.qmWandsBound="true";
 root.addEventListener("click",event=>{
  const native=event.target.closest('[data-action="consume-item"]');
  if(!native)return;
  const item=actor.items.get(native.closest("[data-item-id]")?.dataset.itemId);
  if(!canUse(item))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  run(()=>useWand(item));
 },true);
}
for(const event of ["renderCharacterSheetPF2e","renderNPCSheetPF2e","renderActorSheet","renderActorSheetV2"])
 Hooks.on(event,decorateSheet);

Hooks.on("renderChatMessageHTML",(message,html)=>{
 if(!enabled("wands")||!canUse(message.item))return;
 const root=html?.querySelector?html:html?.[0];
 const native=root?.querySelector('[data-action="consume"]');
 if(!native||native.dataset.qmWandsBound)return;
 native.dataset.qmWandsBound="true";
 native.addEventListener("click",event=>{
  event.preventDefault();
  event.stopImmediatePropagation();
  run(()=>useWand(message.item));
 },true);
});
