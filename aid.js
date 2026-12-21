import {beginReaction,markReaction,spentReaction} from "./reaction-tracking.js";
import {chatClass,effect,enabled} from "./shared.js";
import {tr} from "./i18n.js";
const ID="qol-mj", busy=new Set();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const option=(value,label,selected=false)=>`<option value="${esc(value)}" ${selected?"selected":""}>${esc(label)}</option>`;
const sign=n=>n>0?"+"+n:String(n);
// Older cards stored a French label instead of a PF2e degree of success.
function outcomeLabel(outcome){
 switch(outcome){
  case "criticalFailure":case "Échec critique":return tr("Échec critique","Critical Failure");
  case "failure":case "Échec":return tr("Échec","Failure");
  case "success":case "Réussite":return tr("Réussite","Success");
  case "criticalSuccess":case "Réussite critique":return tr("Réussite critique","Critical Success");
  case "gm":case "Décision du MJ":return tr("Décision du MJ","GM ruling");
  default:return outcome;
 }
}
const circumstance=n=>tr(sign(n)+" de circonstance",sign(n)+" circumstance "+(n<0?"penalty":n>0?"bonus":"modifier"));
const bonus=(o,r)=>({criticalFailure:-1,failure:0,success:1,criticalSuccess:r===4?4:r===3?3:2})[o];
const warn=s=>ui.notifications.warn(s);
const data=m=>m.getFlag(ID,"aid");
const token=id=>canvas.tokens.get(id);
const valid=t=>t?.actor && ["character","npc"].includes(t.actor.type);
const allied=(helper,target)=>{
 if(!valid(helper)||!valid(target)||helper.id===target.id)return false;
 const alliance=helper.actor.alliance;
 return alliance!=null&&alliance===target.actor.alliance;
};
const availableAlly=(helper,target)=>allied(helper,target)&&target.isVisible;
function choices(a,attacks=false){
 let html="";
 for(const [key,s] of Object.entries(a.skills??{})){
  const slug=s.slug??key;
  if(a.getStatistic(slug)) html+=option(slug,(s.label??slug)+" ("+sign(s.mod??s.check?.mod??0)+")");
 }
 if(attacks) for(const [i,s] of (a.system.actions??[]).entries()){
  if(!s.ready && s.ready!==undefined) continue;
  s.variants?.forEach((v,j)=>{if(v.roll)html+=option("@"+i+"/"+j,tr("Frappe","Strike")+" · "+(s.label??s.item?.name)+" · "+(v.label??j+1))});
 }
 return html;
}
function form(title,fields,buttons){
 return new Promise(resolve=>{
  const d=document.createElement("dialog");
  d.className="qm-aid-panel";
  if(game.modules.get("pf2e-dorako-ui")?.active){
   const themed=document.querySelector("#token-hud[data-theme], #sidebar[data-theme], #chat[data-theme]");
   if(themed)d.dataset.theme=themed.dataset.theme;
   d.classList.add("qm-aid-dorako");
  }
  d.innerHTML=`<form><header>${esc(title)}<button type="button" aria-label="${tr("Fermer","Close")}">×</button></header>${fields}<footer>${buttons.map(([v,t])=>`<button type="submit" value="${v}">${esc(t)}</button>`).join("")}</footer></form>`;
  d.querySelector("header button").onclick=()=>d.close();
  d.querySelector("form").onsubmit=e=>{e.preventDefault();resolve({...Object.fromEntries(new FormData(e.target)),action:e.submitter.value});d.close()};
  d.onclose=()=>{d.remove();resolve(null)};
  document.body.append(d);d.showModal();
 });
}
function card(p){
 const ready=p.phase==="ready", result=p.phase==="result";
 const btn=(id,label)=>`<button type="button" data-aa="${id}">${esc(label)}</button>`;
 const phase=ready?tr("PRÉPARATION","PREPARATION"):result?tr("RÉACTION","REACTION"):tr("TERMINÉ","CLOSED");
 return `<section class="qm-aid-card"><small>${tr("COUP DE MAIN","AID")} · ${phase}</small>
 <strong>${esc(p.from)} → ${esc(p.to)}</strong>
 <div>${esc(p.label)} · ${tr("DD","DC")} ${esc(p.dc)}</div>
 <i>${esc(p.note)}</i>
 ${result?`<b>${esc(outcomeLabel(p.outcome))} · ${esc(circumstance(p.value))}</b>`:""}
 ${ready?btn("roll",tr("Réagir · Aider","React · Aid")):""}
 ${result&&p.value?btn("use",tr("Faire le jet aidé","Roll with Aid")+" ("+sign(p.value)+")"):""}
 ${ready||result?btn("edit",tr("Arbitrage MJ","GM ruling"))+btn("close",ready?tr("Annuler","Cancel"):tr("Clôturer","Close")):""}</section>`;
}
function spentCard({from,to}){
 return `<div class="qm-aid-card">✓ ${tr(`Aide de ${esc(from)} utilisée par ${esc(to)}.`,`${esc(to)} used Aid from ${esc(from)}.`)}</div>`;
}
function update(m,p){return m.update({content:card(p),["flags."+ID+".aid"]:p})}
const dcField=n=>`<label>${tr("DD de l’aide","Aid DC")}<input name="dc" type="number" required min="0" max="100" value="${Number(n)}"></label>`;
async function open(source){
 if(!enabled("aid"))return;
 if(document.querySelector("dialog.qm-aid-panel"))return;
 const selected=source?[source]:canvas.tokens.controlled;
 if(selected.length!==1||!valid(selected[0])||!selected[0].actor.isOwner)return warn(tr("Sélectionne un seul PJ ou PNJ que tu contrôles.","Select a single PC or NPC you control."));
 const h=selected[0],a=h.actor, scene=canvas.scene.id;
 const targets=canvas.tokens.placeables.filter(t=>availableAlly(h,t));
 if(!targets.length)return warn(tr("Aucun allié visible sur cette scène.","No allies are visible on this scene."));
 const allies=targets.map(t=>option(t.id,t.name,game.user.targets.has(t))).join("");
 const f=await form(tr("Aider","Aid")+" · "+h.name,`
 <label>${tr("Allié","Ally")}<select name="ally" required><option value="">${tr("Choisir…","Choose…")}</option>${allies}</select></label>
 <label>${tr("Compétence de l’aidant","Helper’s skill")}<select name="skill" required>${choices(a)}</select></label>
 ${dcField(game.settings.get(ID,"dc"))}
 <label>${tr("Comment aides-tu et pour quel jet ?","How will you help, and with which roll?")}<input name="note" maxlength="160" placeholder="${tr("Je distrais le garde pour la Frappe de Lya.","I distract the guard to help Lya Strike.")}"></label>
 <p>${tr("Préparer coûte généralement 1 action. Réagis lorsque l’allié va lancer son jet. La carte est publique.","Preparing to Aid usually costs 1 action. Use your reaction when your ally is about to roll. This card is public.")}</p>`,[["prepare",tr("Préparer","Prepare")],["roll",tr("Réagir maintenant","React now")]]);
 if(!f||scene!==canvas.scene.id)return;
 const target=token(f.ally),stat=a.getStatistic(f.skill);
 if(!availableAlly(h,target)||!stat)return warn(tr("Allié ou compétence indisponible.","Ally or skill unavailable."));
 const p={scene,helper:h.id,ally:target.id,from:h.name,to:target.name,skill:f.skill,label:stat.label??f.skill,note:f.note,dc:Number(f.dc),phase:"ready"};
 const msg=await chatClass().create({speaker:chatClass().getSpeaker({token:h.document}),content:card(p),flags:{[ID]:{aid:p}}});
 if(msg&&f.action==="roll")await handle(msg,"roll");
}
const hasAid=a=>effect(a,"effect-aid","AHMUpMbaVkZ5A1KX");
function used(m){return token(data(m)?.ally)?.actor?.getFlag(ID,"spentAid")===m.id||game.messages.some(x=>x.getFlag(ID,"spent")===m.id)}
async function handle(m,action){
 if(!enabled("aid")||busy.has(m.id))return;
 busy.add(m.id);
 try{
 const p={...data(m)};
 if(p.scene!==canvas.scene.id)return warn(tr("Reviens sur la scène de cette aide.","Return to the scene where this Aid was prepared."));
 const h=token(p.helper),t=token(p.ally);
 const gm=game.user.isGM;
 if(action==="close"&&(gm||m.isAuthor))return await update(m,{...p,phase:"closed"});
 if(!valid(h)||!valid(t))return warn(tr("L’un des tokens a quitté la scène.","One of the tokens has left the scene."));
 if(!allied(h,t))return warn(tr("Ces personnages ne sont plus alliés.","These characters are no longer allies."));
 if(used(m))return warn(tr("Cette aide a déjà été utilisée.","This Aid has already been used."));
 if(action==="edit"&&gm){
  const f=await form(tr("Arbitrage MJ","GM ruling"),dcField(p.dc)+`
   <label>${tr("Valeur finale de circonstance","Final circumstance modifier")}<input name="value" type="number" min="-10" max="10" value="${Number(p.value??1)}" required></label>
   <p>${tr("Imposer la valeur remplace le résultat. Utile pour les dons et les jets effectués séparément.","Override the result to account for feats or rolls made separately.")}</p>`,
   [...(p.phase==="ready"?[["dc",tr("Modifier le DD","Change DC")]]:[]),["override",tr("Imposer la valeur","Override result")]]);
  if(!f)return;
  if(f.action==="dc")return await update(m,{...p,dc:Number(f.dc)});
  return await update(m,{...p,phase:"result",value:Number(f.value),outcome:"gm"});
 }
 if(action==="roll"&&p.phase==="ready"&&(gm||m.isAuthor)&&h.actor.isOwner){
  if(enabled("reactions")&&spentReaction(h)&&!confirm(game.user.isGM?
   tr("La réaction est déjà utilisée. Lancer Aider par dérogation du MJ ?","The reaction is already spent. Use Aid with a GM override?"):
   tr("Réaction déjà signalée comme utilisée. As-tu une réaction supplémentaire ?","Your reaction is already marked as used. Do you have another reaction?")))return;
  const a=h.actor,stat=a.getStatistic(p.skill);
  if(!stat)return warn(tr("Compétence indisponible.","Skill unavailable."));
  const release=beginReaction(h);
  if(!release)return;
  let r;
  try{
   [r]=await game.pf2e.actions.get("aid").use({actors:[a],statistic:p.skill,difficultyClass:{value:p.dc},target:t,
    rollOptions:["action:reaction","qol-mj:reaction"]});
   if(!r)return;
   if(enabled("reactions"))await markReaction(h,true,{recorded:!!r.message});
  }finally{release()}
  if(r.message?.blind||r.message?.whisper?.length)return warn(tr("Jet privé. Le MJ peut appliquer le résultat manuellement.","Private roll. The GM can apply the result manually."));
  const value=bonus(r.outcome,stat.rank??a.skills[p.skill]?.rank);
  if(value===undefined)return warn(tr("Résultat indéterminé. Utilise l’arbitrage MJ.","Unknown outcome. Ask the GM to set the result."));
  return await update(m,{...p,phase:"result",value,outcome:r.outcome});
 }
 if(action==="use"&&p.phase==="result"&&t.actor.isOwner&&Number.isInteger(p.value)&&Math.abs(p.value)<=10){
  const a=t.actor;
  if(hasAid(a))return warn(tr("Un effet Aider est déjà actif. Lance le jet depuis la fiche et clôture la carte.","An Aid effect is already active. Roll from the character sheet and close the card."));
  const f=await form(tr("Jet aidé","Roll with Aid")+" · "+t.name,`<p>${esc(p.note)}</p>
   <label>${tr("Compétence ou Frappe","Skill or Strike")}<select required name="check">${choices(a,true)}</select></label>
   <p>${esc(circumstance(p.value))} ${tr("pour ce jet uniquement. Pour une Frappe, cible d’abord l’adversaire sur la carte.","for this roll only. For a Strike, target your opponent on the map first.")}</p>`,[["use",tr("Lancer le jet","Roll")]]);
  if(!f||used(m)||data(m).phase!=="result"||data(m).value!==p.value)return;
  if(hasAid(a))return warn(tr("Un effet Aider a été ajouté entre-temps. Utilise la fiche.","An Aid effect was just added. Roll from the character sheet."));
  const args={modifiers:[new game.pf2e.Modifier({slug:"aid",label:tr("Aide","Aid")+" · "+p.from,type:"circumstance",modifier:p.value})]};
  let roll;
  if(f.check.startsWith("@")){
    const [i,j]=f.check.slice(1).split("/");
    roll=await a.system.actions[i].variants[j].roll(args);
  }else roll=await a.getStatistic(f.check).roll(args);
  if(!roll)return;
  await a.setFlag(ID,"spentAid",m.id).catch(e=>console.warn(ID,e));
  const aidUsed={from:p.from,to:p.to};
  await chatClass().create({content:spentCard(aidUsed),flags:{[ID]:{spent:m.id,aidUsed}}});
 }
 }finally{busy.delete(m.id)}
}
function run(fn){return fn().catch(e=>{console.error(ID,e);ui.notifications.error(tr("Coup de main","Aid")+" · "+e.message)})}
Hooks.once("init",()=>{
 game.settings.register(ID,"dc",{scope:"world",restricted:true,config:true,type:Number,default:15,name:tr("DD par défaut de l’aide","Default Aid DC")});

 (game.modules.get(ID).api??={}).aid={open:t=>run(()=>open(t))};
});
Hooks.on("renderChatMessageHTML",(m,el)=>{
 if(!enabled("aid")||m.isContentVisible===false)return;
 const p=data(m),aidUsed=m.getFlag(ID,"aidUsed");
 if(!p&&!aidUsed)return;
 const node=el.querySelector(".qm-aid-card");
 if(!node)return;
 // Only change the reader's DOM. Never update the shared message on render.
 node.outerHTML=p?card(p):spentCard(aidUsed);
 if(!p)return;
 for(const b of el.querySelectorAll(".qm-aid-card button[data-aa]")){
  const k=b.dataset.aa;
  if(!game.user.isGM&&(k==="edit"||(k!=="use"&&!m.isAuthor)))b.remove();
  else b.onclick=()=>run(()=>handle(m,k));
 }
});

Hooks.on("renderTokenHUD",(hud,html)=>{
 if(!enabled("aid"))return;
 const root=html?.querySelector?html:html?.[0];
 const source=hud.object;
 if(!root||!valid(source)||!source.actor.isOwner)return;
 const column=root.querySelector(".col.left, .column.left")??root.querySelector(".col.right, .column.right");
 if(!column||root.querySelector(".qm-aid-hud"))return;
 const button=document.createElement("button");
 button.type="button";
 button.className="control-icon qm-aid-hud";
 button.dataset.tooltip=tr("Aider","Aid");
 button.setAttribute("aria-label",button.dataset.tooltip);
 button.innerHTML='<i class="fa-solid fa-handshake" aria-hidden="true"></i>';
 button.addEventListener("click",event=>{
  event.preventDefault();
  event.stopPropagation();
  run(()=>open(source));
 });
 column.append(button);
});

const reminders=new Set();
Hooks.on("updateCombat",combat=>{
 if(!enabled("aid")||!enabled("reactions")||!combat.started||!canvas?.ready)return;
 for(const m of game.messages){
  const p=data(m);
  if(!m.isAuthor||p?.phase!=="ready"||p.scene!==canvas.scene.id||p.ally!==combat.combatant?.tokenId)continue;
  const t=token(p.helper),key=[m.id,combat.id,combat.round,combat.turn].join(".");
  if(!t?.actor?.isOwner||!allied(t,token(p.ally))||spentReaction(t)||reminders.has(key))continue;
  reminders.add(key);
  let box=document.getElementById("qm-alerts");
  if(!box){box=document.createElement("div");box.id="qm-alerts";document.body.append(box)}
  const b=document.createElement("button");b.className="qm-alert";
  b.textContent=tr("Aide préparée pour ","Aid prepared for ")+p.to+" · "+(p.note||p.label)+" · "+tr("Réagir","React");
  b.onclick=()=>{b.remove();if(data(m)?.phase==="ready"&&combat.combatant?.tokenId===p.ally)run(()=>handle(m,"roll"))};
  box.append(b);setTimeout(()=>b.remove(),25000);
 }
});
