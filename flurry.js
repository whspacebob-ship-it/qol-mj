import {chatClass,enabled,run} from "./shared.js";
import {tr} from "./i18n.js";
import {installFlurryLinks,fromSource,isFlurry} from "./flurry-links.js";
const ID="qol-mj", warn=s=>ui.notifications.warn(s);
const slug=i=>i.slug||i.system?.slug||i.name;
function access(a){
 if(!a?.isOwner||a.type!=="character"||!enabled("flurry"))return null;
 const items=Array.from(a.items);
 const monk=a.class??items.find(i=>i.type==="class");
 const actions=items.filter(isFlurry);
 if(monk&&actions.length&&(["monk","moine"].includes(String(slug(monk)).toLowerCase())||fromSource(monk,"YPxpk9JbMnKjbNLc")))return "monk";
 const feats=items.filter(i=>i.type==="feat");
 if(feats.some(i=>fromSource(i,"bBORql3kKsSyXllk")||slug(i)==="monks-flurry"||/^monk['’]s flurry$/i.test(i.name)))return "monks-flurry";
 const archetype=i=>i.system?.traits?.value?.includes("archetype")||i.traits?.has?.("archetype");
 if(feats.some(f=>archetype(f)&&actions.some(i=>i===f||
  (f.id&&i.flags?.pf2e?.grantedBy?.id===f.id)||
  (i.id&&Object.values(f.flags?.pf2e?.itemGrants??{}).some(g=>g?.id===i.id)))))return "archetype";
 return null;
}
const hasFlurry=a=>!!access(a);
function remaining(a){
 const cd=a.getFlag(ID,"cooldown");
 return game.combat?.started&&cd?.combat===game.combat.id&&access(a)==="monks-flurry"?
 Math.max(0,cd.ready-game.combat.round):0;
}
// Foundry 14 replaced core.rollMode. A missing setting throws instead of
// returning undefined, so decide which API is present before reading it.
function visibility(){
 const registry=game.settings.settings;
 const modern=registry?.has?.("core.messageMode")||
   (!registry?.has?.("core.rollMode")&&Number(game.release?.generation)>=14);
 const key=modern?"messageMode":"rollMode";
 return {[key]:game.settings.get("core",key)};
}
const name=()=>tr("Déluge de coups","Flurry of Blows");
function flavor(info){
 if(info.kind==="cooldown")return name()+tr(" · Recharge de l’archétype · Disponible au round "," · Archetype cooldown · Ready in round ")+Number(info.ready);
 const label="<strong>"+name()+"</strong> · ";
 if(info.kind==="grouped"&&Array.isArray(info.lines)){
  return label+info.lines.map(safe).join("<br> + ")+"<br>"+tr("Dégâts groupés","Combined damage");
 }
 return label+tr("À regrouper manuellement. N’applique pas ces dégâts séparément.","Combine manually. Do not apply these rolls separately.");
}
Hooks.on("renderChatMessageHTML",(m,el)=>{
 const info=m.flags?.[ID]?.flurryRoll;
 if(!info||m.isContentVisible===false)return;
 const node=el.querySelector(".flavor-text");
 if(node)node.innerHTML=flavor(info);
});
async function recharge(t,combat){
 const DiceRoll=globalThis.foundry?.dice?.Roll??globalThis.Roll;
 const roll=await new DiceRoll("1d4").evaluate();
 const ready=combat.round+roll.total;
 await t.actor.setFlag(ID,"cooldown",{combat:combat.id,ready});
 const info={kind:"cooldown",ready};
 await roll.toMessage({speaker:chatClass().getSpeaker({token:t.document}),
  flavor:flavor(info),flags:{[ID]:{flurryRoll:info}}},visibility());
}
const strikes=a=>a.system.actions.filter(s=>s.ready!==false&&s.variants?.length>=3&&
 (s.item?.category==="unarmed"||s.item?.system?.category==="unarmed"||s.item?.system?.traits?.value?.includes("unarmed")));
const safe=v=>String(v).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
function current(){
 const layer=canvas.tokens, selected=layer?.controlled??[];
 const manual=selected.length===1 && hasFlurry(selected[0].actor)?selected[0]:null;
 if(game.user.isGM)return manual;
 const actor=game.user.character;
 const candidates=(layer?.placeables??[]).filter(t=>
  !t.document?.hidden && (!actor||t.actor?.id===actor.id) && hasFlurry(t.actor));
 if(candidates.length===1)return candidates[0];
 if(!candidates.length)return actor?null:manual;
 if(game.combat?.started){
  const active=candidates.find(t=>t.id===activeTokenId());
  if(active)return active;
 }
 return candidates.includes(manual)?manual:null;
}
function theme(el){
 const source=document.querySelector("#hotbar[data-theme], #sidebar[data-theme]");
 if(source)el.dataset.theme=source.dataset.theme;
}
const activeTokenId=()=>game.combat?.combatant?.tokenId??game.combat?.combatant?.token?.id;
const turn=t=>game.combat?.started&&activeTokenId()===t.id?
 [game.combat.id,game.combat.round,game.combat.turn,t.id].join("-"):null;
const counts=new Map(),used=new Set(),prefs=new Map();
let busy=false;
function count(t){return counts.get(turn(t))??0}
function turnLimit(t){
 const key=turn(t);
 if(game.combat?.started&&!key)return tr("Ce n’est pas le tour du personnage.","It is not this character’s turn.");
 if(remaining(t.actor))return tr("Déluge de coups en recharge.","Flurry of Blows is on cooldown.");
 if(key&&(used.has(key)||t.actor.getFlag(ID,"turn")===key))return tr("Déluge déjà utilisé ce tour.","Flurry has already been used this turn.");
 return "";
}
function combatPosition(){
 const combat=game.combat;
 return combat?.started?JSON.stringify([combat.id,combat.round,combat.turn,activeTokenId()]):null;
}
function eventFor(damage){
 const key=damage?"showDamageDialogs":"showCheckDialogs";
 return new MouseEvent("click",{shiftKey:!!game.user.settings?.[key]});
}
function args(target,map,damage=false){
 return {target,mapIncreases:map,event:eventFor(damage),options:["action:flurry-of-blows","item:trait:flourish","qol-mj:flurry"]};
}
function group(rolls){
 const sums=new Map();
 for(const r of rolls)for(const i of r.instances){
  if(i.persistent||i.materials?.size||i.componentTotal?.("precision")||i.componentTotal?.("splash")||!Number.isFinite(i.total))return null;
  if(!/^[a-z-]+$/.test(i.type))return null;
  sums.set(i.type,(sums.get(i.type)??0)+i.total);
 }
 return [...sums].map(([type,total])=>total+"["+type+"]").join(",");
}
async function sendDamage(t,target,rolls){
 const dest={actor:target.actor.uuid,token:target.document.uuid};
 const context={type:"damage-roll",sourceType:"attack",actor:t.actor.id,token:t.id,target:dest,options:["action:flurry-of-blows"],traits:[],domains:[],notes:[]};
 const speaker=chatClass().getSpeaker({token:t.document});
 const send=(r,info)=>r.toMessage({speaker,flavor:flavor(info),
  flags:{pf2e:{context,target:dest},[ID]:{flurryRoll:info}}},visibility());
 const formula=group(rolls);
 if(formula){
  let roll;
  try{
   roll=await new rolls[0].constructor("{"+formula+"}").evaluate();
   if(roll.total!==rolls[0].total+rolls[1].total||!roll.instances.length)roll=null;
  }catch(e){console.warn(ID,e)}
  if(roll)return send(roll,{kind:"grouped",lines:rolls.map(r=>r.formula+" = "+r.total)});
 }
 warn(tr("Dégâts spéciaux. Le MJ doit regrouper les dégâts avant les résistances.","Special damage. The GM must combine damage before applying resistances."));
 for(const r of rolls)await send(r,{kind:"manual"});
}
async function execute(t,ss,targets,start,onStrike,override=false){
 if(busy)return;
 const limit=turnLimit(t);
 if(limit&&!(override&&game.user.isGM))return warn(limit);
 const key=turn(t);
 const position=combatPosition();
 const combat=position?{id:game.combat.id,round:game.combat.round}:null;
 const wasCooling=remaining(t.actor)>0;
 if(!hasFlurry(t.actor)||targets.some(x=>!x?.actor||x===t||!x.isVisible))return warn(tr("Cible un ou deux adversaires visibles.","Target one or two visible foes."));
 const privacy=visibility();
 if(privacy.messageMode==="blind"||privacy.rollMode==="blindroll")return warn(tr("Pour un jet aveugle, utilise les Frappes manuelles.","Use manual Strikes for a blind roll."));
 busy=true;
 let done=0;
 try{
  refresh();
  const hits=[];
  for(let i=0;i<2;i++){
   if(position!==combatPosition())throw Error(tr("Le tour a changé.","The turn has changed."));
   const target=targets[i],s=ss[i],map=Math.min(2,start+i);
   let outcome;
   const roll=await s.variants[map].roll({...args(target,map),callback:(_,o)=>{outcome=o}});
   if(!roll)throw Error(tr("Jet annulé ou cible hors de portée.","Roll canceled or target out of reach."));
   done++;
   if(i===0)onStrike?.();
   if(key){
    used.add(key);counts.set(key,Math.min(2,map+1));
    if(i===0)await t.actor.setFlag(ID,"turn",key).catch(e=>console.warn(ID,e));
   }
   const degree=["criticalFailure","failure","success","criticalSuccess"].indexOf(outcome);
   const result=degree>=0?degree:roll.options?.degreeOfSuccess;
   if(!Number.isInteger(result))warn(tr("Résultat inconnu pour la Frappe "+done+". Vérifie les dégâts manuellement.","Unknown outcome for Strike "+done+". Check damage manually."));
   else if(result>=2)hits.push({s,target,map,crit:result===3});
  }
  if(!game.settings.get(ID,"damage"))return;
  const combine=hits.length===2&&hits[0].target===hits[1].target;
  const rolls=[];
  for(const {s,target,map,crit} of hits){
   const r=await s[crit?"critical":"damage"]({...args(target,map,true),createMessage:!combine});
   if(!r)throw Error(tr("Dégâts annulés. Vérifie les cartes d’attaque.","Damage canceled. Check the attack cards."));
   rolls.push(r);
  }
  if(combine)await sendDamage(t,hits[0].target,rolls);
 }catch(e){console.error(ID,e);warn(done+tr("/2 Frappes effectuées. ","/2 Strikes made. ")+e.message+tr(" Vérifie le chat avant de poursuivre."," Check chat before continuing."))}
 finally{
  try{
   if(done&&combat&&game.combat?.id===combat.id&&game.combat.started&&!wasCooling&&access(t.actor)==="monks-flurry")await recharge(t,combat);
  }catch(e){console.error(ID,e);warn(tr("Vérifie la recharge dans le chat et gère le délai de 1d4 rounds manuellement si nécessaire.","Check the cooldown in chat and track the 1d4 rounds manually if needed."));}
  busy=false;refresh()
 }
}
function launch(t,config=false,onStrike=null,{automatic=false}={}){
 if(automatic&&(!t||busy||!hasFlurry(t.actor)||turnLimit(t)))return;
 if(busy)return warn(tr("Déluge en cours.","Flurry is already in progress."));
 if(!enabled("flurry"))return warn(tr("Le Déluge de QOL MJ est désactivé. Vérifie les réglages et les anciens modules.","QOL MJ Flurry is disabled. Check the world settings and legacy modules."));
 if(!t||!hasFlurry(t.actor))return warn(tr("Aucun moine ou archétype admissible sur cette scène. Vérifie le personnage attribué.","No eligible monk or archetype found on this scene. Check your assigned character."));
 const limit=turnLimit(t);
 const override=!!limit&&game.user.isGM;
 if(limit&&!override)return warn(limit);
 const list=strikes(t.actor),targets=[...game.user.targets];
 if(!list.length)return warn(tr("Aucune Frappe à mains nues prête.","No unarmed Strike is ready."));
 if(!targets.length||targets.length>2)return warn(tr("Cible un ou deux adversaires.","Target one or two foes."));
 if(targets.length===1)targets.push(targets[0]);
 const selected=(prefs.get(t.actor.uuid)??[]).map(k=>list.find(s=>slug(s.item)===k));
 if(!config&&!override&&(list.length===1||selected.length===2&&selected.every(Boolean))){
  return execute(t,list.length===1?[list[0],list[0]]:selected,targets,count(t),onStrike);
 }
 if(document.querySelector(".qm-flurry-setup[open]"))return;
 const d=document.createElement("dialog");d.className="qm-flurry-setup";theme(d);
 d.innerHTML='<form><strong>'+name()+'</strong>'+targets.map((x,i)=>
 '<label>'+tr("Frappe ","Strike ")+(i+1)+' → '+safe(x.name)+'<select name="hit'+i+'">'+list.map((s,j)=>'<option value="'+j+'" '+(selected[i]===s?"selected":"")+'>'+safe(s.label??s.item.name)+'</option>').join("")+'</select></label>').join("")+
 '<label>'+tr("Attaques déjà effectuées","Previous attacks")+'<select name="map"><option value="0">'+tr("Aucune","None")+'</option><option value="1">'+tr("Une","One")+'</option><option value="2">'+tr("Deux ou plus","Two or more")+'</option></select></label><small>'+tr("Frappes mémorisées pour cette session.","Strikes are remembered for this session.")+'</small>'+
 (override?'<p>'+safe(limit)+'</p>':"")+'<button>'+(override?tr("Forcer les deux Frappes (MJ)","Force both Strikes (GM)"):tr("Lancer les deux Frappes","Roll both Strikes"))+'</button><button type="button">'+tr("Annuler","Cancel")+'</button></form>';
 const f=d.firstElementChild;f.elements.map.value=count(t);
 const position=combatPosition();
 f.querySelector('[type=button]').onclick=()=>d.close();
 f.onsubmit=e=>{
  e.preventDefault();
  const pair=[list[f.elements.hit0.value],list[f.elements.hit1.value]];
  prefs.set(t.actor.uuid,pair.map(s=>slug(s.item)));
  d.close();
  if(t!==current()||targets.some(x=>!game.user.targets.has(x))||position!==combatPosition())return warn(tr("Sélection ou tour modifié. Relance le Déluge.","Selection or turn changed. Start Flurry again."));
  run(()=>execute(t,pair,targets,Number(f.elements.map.value),onStrike,override));
 };
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}
function refresh(){
 document.getElementById("qm-flurry-bar")?.remove();
 if(!globalThis.canvas?.ready||!enabled("flurry")||enabled("sideOnly"))return;
 const t=current();
 if(!hasFlurry(t?.actor))return;
 const wait=remaining(t.actor);
 const bar=document.createElement("div");bar.id="qm-flurry-bar";
 const key=turn(t),spent=key&&(used.has(key)||t.actor.getFlag(ID,"turn")===key);
 const text=busy?tr("En cours…","Rolling…"):wait?tr("Recharge · ","Cooldown · ")+wait+" round"+(wait>1?"s":""):spent?tr("Déluge utilisé","Flurry used"):name();
 bar.innerHTML='<button><i class="fa-solid fa-hand-fist"></i> '+text+'</button><button aria-label="'+tr("Choisir les Frappes et la pénalité","Choose Strikes and penalty")+'" title="'+tr("Frappes et pénalité · attaques déjà comptées","Strikes and penalty · attacks counted")+' '+count(t)+'"><i class="fa-solid fa-sliders"></i></button>';
 bar.firstChild.onclick=()=>run(()=>launch(t));
 bar.lastChild.onclick=()=>run(()=>launch(t,true));
 for(const b of bar.children)b.disabled=!!(busy||(!game.user.isGM&&(spent||wait)));
 bar.title=t.name??t.actor.name??tr("Moine","Monk");
 theme(bar);
 const hotbar=document.getElementById("hotbar");
 if(hotbar?.getClientRects().length&&!hotbar.classList.contains("collapsed")){
  bar.classList.add("mf-docked");
  hotbar.append(bar);
 }else document.body.append(bar);
}
Hooks.once("init",()=>{
 game.settings.register(ID,"damage",{restricted:true,name:tr("Lancer les dégâts automatiquement","Roll Flurry damage automatically"),scope:"world",type:Boolean,default:true,config:true});
 (game.modules.get(ID).api??={}).flurry={available:()=>!!current(),open:()=>run(()=>launch(current())),configure:()=>run(()=>launch(current(),true))};
});
Hooks.on("createChatMessage",m=>{
 if(!enabled("flurry"))return;
 const t=canvas.tokens?.get?.(activeTokenId())??current(),c=m.flags?.pf2e?.context;
 if(!t||!turn(t)||c?.type!=="attack-roll"||c.actor!==t.actor.id||c.options?.includes("qol-mj:reaction")||c.options?.includes("action:flurry-of-blows"))return;
 counts.set(turn(t),Math.min(2,(c.mapIncreases??count(t))+1));refresh();
});
for(const hook of ["ready","renderHotbar","updateUser","createToken","deleteToken","createItem","deleteItem","updateItem","canvasReady","controlToken","updateCombat","deleteCombat","updateActor","updateToken"])Hooks.on(hook,()=>setTimeout(refresh,0));
Hooks.on("canvasTearDown",()=>{document.getElementById("qm-flurry-bar")?.remove();document.querySelector(".qm-flurry-setup")?.close()});

// Only suppress Workbench on strikes generated here, when this module owns damage.
Hooks.on("preCreateChatMessage",m=>{
 const context=m.flags?.pf2e?.context;
 if(!game.modules.get("xdy-pf2e-workbench")?.active||!enabled("flurry")||!enabled("damage"))return;
 if(context?.type==="attack-roll"&&context.options?.includes("qol-mj:flurry"))
  m.updateSource({"flags.xdy-pf2e-workbench.noAutoDamageRoll":true});
});

installFlurryLinks({hasFlurry,current,launch});
