import {ID,chatClass,esc,enabled,run,warn} from "./shared.js";
import {tr} from "./i18n.js";

const flag="downtime";
export const chief=()=>game.user.isGM&&game.users.activeGM?.id===game.user.id;
export const read=id=>{const m=typeof id==="string"?game.messages.get(id):id;return m?.author?.isGM?m.getFlag?.(ID,flag):null};
export const cards=()=>game.messages.filter(m=>read(m));
export const crafting=()=>game.modules.get("crafting-qol")?.active?game.modules.get("crafting-qol").api:null;
export const gold=cp=>new game.pf2e.Coins({gp:Math.floor(cp/100),sp:Math.floor(cp%100/10),cp:cp%10});
export const money=cp=>gold(cp).toString();
export const traditions={arcane:"arcana",divine:"religion",occult:"occultism",primal:"nature"};
const spellPrices=[0,2,6,16,36,70,140,300,650,1500,7000];
const spellDC=[0,15,18,20,23,26,28,31,34,36,41];
const status=()=>({active:tr("En cours","In progress"),settling:tr("Résolution en cours","Resolving"),
 learned:tr("Appris","Learned"),failed:tr("Échec","Failed"),swap:tr("Réentraînement terminé · don à remplacer","Training complete · replace the feat"),
 complete:tr("Terminé","Completed")});
export const text=p=>esc(p.actorName)+" · "+esc(p.title);
export const detail=p=>{
 const bits=[`${p.hours}/${p.total} h`,status()[p.stage]];
 if(p.kind==="retrain"&&p.price)bits.push(tr("Frais ","Fee ")+money(p.price));
 if(p.kind==="study"){
  if(p.degree!=null)bits.push(tr("Matériaux dépensés ","Materials spent ")+money(studyCost(p.price,p.degree)));
  else bits.push(tr("Matériaux requis ","Materials required ")+money(p.price));
  if(p.stage==="failed")bits.push(tr("Nouvelle tentative au niveau ","Retry at level ")+(p.attemptLevel+1));
 }
 return bits.join(" · ");
};
const ensure=(ok,fr,en)=>{if(!ok)throw Error(tr(fr,en))};
const requireGM=()=>ensure(chief(),"Seul le MJ actif gère ces activités.","Only the active GM manages these activities.");
const live=p=>["active","settling","swap"].includes(p.stage);
const actorFor=async p=>{
 const actor=await fromUuid(p.actor);
 ensure(actor?.isOfType("character")&&actor.isOwner,"Personnage indisponible.","Character unavailable.");
 return actor;
};
const render=p=>`<section><strong>${text(p)}</strong><p>${esc(detail(p))}</p></section>`;

async function save(m,p){
 ensure(await m.update({[`flags.${ID}.${flag}`]:p,content:render(p)}),"Échec d’enregistrement de l’activité.","Could not save the activity.");
}

async function create(actor,project){
 const p={...project,actor:actor.uuid,actorName:actor.name,hours:0,stage:"active"};
 const whisper=game.users.filter(u=>u.isGM||actor.testUserPermission(u,"OWNER")).map(u=>u.id);
 return chatClass().create({speaker:{alias:"QOL MJ"},whisper,content:render(p),flags:{[ID]:{[flag]:p}}});
}

export function learningInfo(spell,entry){
 const rank=spell?.baseRank;
 if(spell?.type!=="spell"||spell.isFocusSpell||spell.isRitual||!spellPrices[rank]||
    !(entry?.isPrepared||entry?.isSpontaneous)||!spell.traditions.has(entry.tradition))return null;
 const skill=traditions[entry.tradition];
 return skill?{rank,skill,total:rank,price:spellPrices[rank]*100,dc:spellDC[rank]}:null;
}

const known=(actor,entry,slug,rank)=>actor.itemTypes.spell.some(s=>
 s.system.location.value===entry.id&&s.slug===slug&&(s.isCantrip||s.rank===rank));
const failUntil=(actor,slug)=>actor.getFlag(ID,"studyFailures")?.find(r=>r.slug===slug)?.level??-1;

export async function startLearning(actor,entry,spell,dc){
 requireGM();
 const info=learningInfo(spell,entry);
 ensure(info&&entry.actor===actor&&actor.skills[info.skill]?.rank>=1,"Tradition incompatible ou compétence non qualifiée.","Invalid tradition or untrained skill.");
 ensure(!known(actor,entry,spell.slug,info.rank),"Ce sort figure déjà dans cette entrée.","This spell is already in this entry.");
 ensure(actor.level>failUntil(actor,spell.slug),"Nouvelle tentative possible après un gain de niveau.","Retry after gaining a level.");
 ensure(!cards().some(m=>{const p=read(m);return p.actor===actor.uuid&&p.slug===spell.slug&&live(p)}),
  "Un apprentissage est déjà ouvert pour ce sort.","A project is already open for this spell.");
 ensure(Number.isInteger(dc)&&dc>=1&&dc<=99,"DD invalide.","Invalid DC.");
 ensure(actor.inventory.coins.copperValue>=info.price,"Matériaux insuffisants.","Insufficient material funds.");
 return create(actor,{...info,dc,kind:"study",title:spell.name,entry:entry.id,uuid:spell.uuid,slug:spell.slug});
}

export async function startRetrain(actor,feat,fee){
 requireGM();
 ensure(feat?.actor===actor&&feat.type==="feat"&&feat.system.level.taken>0,"Sélectionne un don acquis à réentraîner.",
  "Select a feat taken at a character level.");
 ensure(!cards().some(m=>{const p=read(m);return p.actor===actor.uuid&&p.feat===feat.id&&live(p)}),
  "Ce don est déjà en réentraînement.","This feat already has a retraining project.");
 ensure(Number.isSafeInteger(fee)&&fee>=0&&fee<=100000000,"Frais invalides.","Invalid fee.");
 return create(actor,{kind:"retrain",title:feat.name,total:168,price:fee,feat:feat.id,
  slot:feat.system.location??null,taken:feat.system.level.taken});
}

export const studyCost=(price,degree)=>degree===2?price:degree===1?0:Math.floor(price/2);
const outcomes=["criticalFailure","failure","success","criticalSuccess"];

async function pay(m,p,actor,amount){
 if(p.paid||!amount)return p;
 const current=actor.inventory.coins.copperValue;
 const before=p.wallet??current;
 if(p.wallet==null){
  ensure(current>=amount,"Fonds insuffisants.","Insufficient funds.");
  p={...p,wallet:before};
  await save(m,p);
 }
 if(current===before)ensure(await actor.inventory.removeCoins(gold(amount)),"Paiement refusé.","Payment failed.");
 else ensure(current===before-amount,"Le portefeuille a changé. Vérifie le relevé avant de reprendre.",
  "The wallet changed. Check its records before resuming.");
 p={...p,paid:true};
 await save(m,p);
 return p;
}

export async function resolveProject(m){
 requireGM();
 let p=read(m);
 if(!p||p.hours<p.total||!live(p))return;
 const actor=await actorFor(p);
 if(p.stage==="swap"){
  ensure(!actor.items.has(p.feat),"Remplace d’abord le don sur la fiche, via Toolbelt ou manuellement.",
   "First replace the feat on the sheet with Toolbelt or manually.");
  if(p.slot)ensure(actor.itemTypes.feat.some(f=>f.system.location===p.slot&&f.system.level.taken===p.taken),
   "Aucun don de remplacement trouvé dans l’emplacement d’origine.","No replacement was found in the original slot.");
  return save(m,{...p,stage:"complete"});
 }
 if(p.kind==="retrain"){
  ensure(actor.items.has(p.feat),"Le don d’origine a déjà été retiré.","The original feat has already been removed.");
  if(p.stage==="active"){p={...p,stage:"settling"};await save(m,p)}
  p=await pay(m,p,actor,p.price);
  return save(m,{...p,stage:"swap"});
 }
 const spell=await fromUuid(p.uuid);
 const entry=actor.items.get(p.entry);
 ensure(learningInfo(spell,entry),"Le sort ou son entrée n’est plus compatible.","The spell or entry is no longer compatible.");
 if(p.stage==="active"){
  ensure(actor.level>failUntil(actor,p.slug),"Nouvelle tentative possible après un gain de niveau.","Retry after gaining a level.");
  ensure(!known(actor,entry,p.slug,p.rank),"Le sort est déjà connu.","The spell is already known.");
  ensure(actor.inventory.coins.copperValue>=p.price,"Matériaux insuffisants.","Insufficient material funds.");
  const marker="qol-mj:study:"+m.id;
  const previous=game.messages.filter(result=>result.author?.isGM&&result.flags?.pf2e?.context?.options?.includes(marker)).at(-1);
  const action=game.pf2e.actions.get("learn-a-spell");
  const results=previous?[]:await action.use({actors:[actor],statistic:p.skill,difficultyClass:p.dc,rollOptions:[marker]});
  const degree=outcomes.indexOf(previous?.flags.pf2e.context.outcome??results[0]?.outcome);
  if(degree<0)return warn(tr("Jet interrompu.","Check interrupted."));
  p={...p,stage:"settling",degree,attemptLevel:actor.level};
  await save(m,p);
 }
 p=await pay(m,p,actor,studyCost(p.price,p.degree));
 if(p.degree<2){
  const prior=actor.getFlag(ID,"studyFailures")??[];
  await actor.setFlag(ID,"studyFailures",[...prior.filter(r=>r.slug!==p.slug),{slug:p.slug,level:p.attemptLevel}]);
  return save(m,{...p,stage:"failed"});
 }
 if(!known(actor,entry,p.slug,p.rank)){
  const created=await entry.spells.addSpell(new CONFIG.Item.documentClass(spell.toObject(true)),{groupId:p.rank});
  ensure(created,"Le sort n’a pas été ajouté. Reprends l’activité.","The spell was not added. Resume the activity.");
 }
 return save(m,{...p,stage:"learned"});
}

export const pending=()=>!!game.settings.get(ID,"downtimeBatch")?.id;
export const hourCredit=(p,hours,id)=>p.batch===id?p:{...p,hours:Math.min(p.total,p.hours+hours),batch:id};
export function registerDowntime(api){
 game.settings.register(ID,"downtimeBatch",{scope:"world",config:false,type:Object,default:{}});
 api.downtime={
  projects:()=>cards().map(m=>({id:m.id,...read(m)})),
  read,
  async credit(id,hours,batch){
   requireGM();
   const m=game.messages.get(id),p=read(m);
   ensure(p?.stage==="active","Activité indisponible.","Activity unavailable.");
   if(p.batch!==batch)await save(m,hourCredit(p,hours,batch));
  }
 };
}

export async function recordHours(ids,hours,advance,craftIds){
 requireGM();
 const other=crafting();
 if(other?.progressMixed&&!pending())return other.progressMixed(craftIds,ids,hours,advance);
 let batch=game.settings.get(ID,"downtimeBatch");
 const write=data=>game.settings.set(ID,"downtimeBatch",data);
 if(!batch?.id){
  ensure(ids.length&&Number.isInteger(hours)&&hours>=1&&hours<=8760,"Sélectionne des activités et saisis une durée valide.",
   "Select activities and enter a valid duration.");
  const projects=ids.map(read);
  ensure(projects.every(p=>p?.stage==="active")&&new Set(projects.map(p=>p.actor)).size===projects.length,
   "Choisis une activité par personnage.","Choose one activity per character.");
  ensure(!advance||!game.combats?.some(c=>c.started),"Termine le combat avant d’avancer le temps.","End combat before advancing time.");
  const before=game.time.worldTime;
  batch={id:foundry.utils.randomID(),ids,hours,before,after:before+(advance?hours*3600:0),ticked:false};
  await write(batch);
 }
 if(!batch.ticked){
  if(batch.before!==batch.after&&game.time.worldTime===batch.before)
   await game.time.advance(batch.after-batch.before);
  ensure(batch.before===batch.after||game.time.worldTime===batch.after,
   "L’horloge a changé. Vérifie le temps avant de reprendre.","World time changed. Check the clock before resuming.");
  batch={...batch,ticked:true};
  await write(batch);
 }
 for(const id of batch.ids)await game.modules.get(ID).api.downtime.credit(id,batch.hours,batch.id);
 await write({});
}

export function safe(fn){return run(async()=>{requireGM();return fn()})}
