import {chatClass,ID,enabled,esc,option,run,warn,panel} from "./shared.js";
import {tr} from "./i18n.js";
const gmIds=()=>game.users.filter(u=>u.isGM).map(u=>u.id);
const slugSkills=a=>Object.keys(a.skills??{}).filter(k=>a.getStatistic(k));
const key=(a,x)=>a.uuid+"|"+x.actor.uuid;
function attempts(t,x){
 return game.messages.filter(m=>m.flags?.[ID]?.knowledge===key(t.actor,x)&&m.author?.isGM);
}
// Only mark module labels for translation. Names and player questions stay as written.
const labels={
 title:()=>tr("Se souvenir","Recall Knowledge"),
 dc:()=>tr("DD","DC"),
 outcome:n=>[
  tr("Échec critique","Critical Failure"),tr("Échec","Failure"),
  tr("Réussite","Success"),tr("Réussite critique","Critical Success")
 ][n]??tr("Vérifie le jet","Check the roll"),
 hint:n=>[
  tr("Donner une information plausible mais erronée.","Give plausible but incorrect information."),
  tr("Aucune information supplémentaire.","No additional information."),
  tr("Répondre à la question avec une information utile.","Answer the question with useful information."),
  tr("Répondre et ajouter un détail ou une seconde réponse.","Answer the question and add a detail or answer a second question.")
 ][n]??"",
 lowest:()=>tr("Sauvegarde la plus basse","Lowest save"),
 fortitude:()=>tr("Vigueur","Fortitude"),
 reflex:()=>tr("Réflexes","Reflex"),
 will:()=>tr("Volonté","Will")
};
const label=(k,n)=>`<span data-qm-rk="${k}">${esc(labels[k](n))}</span>`;
const resolveLabel=()=>tr("Résoudre le jet","Resolve check");
export function recall(t){
 const x=[...game.user.targets][0];
 if(x?.actor?.type!=="npc")return warn(tr("Cible une créature PNJ à identifier.","Target an NPC to identify."));
 if(game.user.isGM)return resolve(t,x,"");
 const skills=slugSkills(t.actor);
 panel(labels.title(),`<p>${esc(t.name)} → ${esc(x.name)}</p><label>Question<input maxlength="220" placeholder="${tr("Quelle est sa principale faiblesse ?","What is its greatest weakness?")}"></label>
 <label>${tr("Compétence proposée","Suggested skill")}<select>${option("",tr("Au choix du MJ","GM’s choice"))}${skills.map(k=>option(k,t.actor.getStatistic(k).label)).join("")}</select></label>
 <button class="qm-main">${tr("Demander un jet secret au MJ","Ask the GM for a secret check")}</button>`,d=>{
 d.querySelector(".qm-main").onclick=()=>run(async()=>{
  const question=d.querySelector("input").value,skill=d.querySelector("select").value;
  if(!gmIds().length)return warn(tr("Aucun MJ disponible.","No GM available."));
  d.close();await chatClass().create({whisper:gmIds(),content:`<b>${label("title")} · ${esc(t.name)} → ${esc(x.name)}</b><p>${esc(question)}</p><button data-qm-recall>${resolveLabel()}</button>`,
   flags:{[ID]:{request:{scene:canvas.scene.id,t:t.id,x:x.id,question,skill}}}});
  ui.notifications.info(tr("Demande envoyée au MJ.","Request sent to the GM."));
 });
 });
}
Hooks.on("renderChatMessageHTML",(m,el)=>{
 const flags=m.flags?.[ID],q=flags?.request;
 if((!q&&!flags?.knowledge)||m.isContentVisible===false)return;
 for(const node of el.querySelectorAll("[data-qm-rk]")){
  const k=node.dataset.qmRk;
  if(Object.hasOwn(labels,k))node.textContent=labels[k](Number(flags.degree??NaN));
 }
 const b=el.querySelector("[data-qm-recall]");
 if(!q||!b)return;
 if(!game.user.isGM||!enabled("recall"))return b.remove();
 b.textContent=resolveLabel();
 b.onclick=()=>run(()=>{
  if(q.scene!==canvas.scene.id)return warn(tr("Reviens sur la scène de la demande.","Return to the scene where the request was made."));
  const t=canvas.tokens.get(q.t),x=canvas.tokens.get(q.x);
  if(!t?.actor||!m.author||!t.actor.testUserPermission(m.author,"OWNER")||x?.actor?.type!=="npc")return warn(tr("Vérifie les tokens et les permissions.","Check the tokens and permissions."));
  resolve(t,x,q.question,q.skill,m);
 });
});
function resolve(t,x,question,skill,request){
 if(!game.user.isGM)return;
 const info=x.actor.identificationDCs,skills=slugSkills(t.actor);
 if(!info?.standard||!skills.length)return warn(tr("Données d’identification indisponibles.","Creature identification data is unavailable."));
 const prior=attempts(t,x),last=prior.at(-1)?.flags?.[ID]?.degree;
 const types=[info.standard,...info.lore];
 const suggested=Array.from(info.skills??[]);
 const defaultSkill=skill||suggested.find(k=>skills.includes(k));
 panel(tr("Identification · MJ","Creature identification · GM"),`<b>${esc(t.name)} → ${esc(x.name)}</b><p>${esc(question)}</p>
 <small>${tr(`${prior.length} tentative${prior.length>1?"s":""} dans le chat chargé.`,`${prior.length} attempt${prior.length===1?"":"s"} in the loaded chat history.`)} ${last<2?tr("Échec précédent, vérifie si un nouveau jet est autorisé.","The last check failed. Verify that another attempt is allowed."):""}</small>
 <label>${tr("Compétence","Skill")}<select id="qm-skill">${skills.map(k=>option(k,(suggested.includes(k)?"★ ":"")+t.actor.getStatistic(k).label,k===defaultSkill)).join("")}</select></label>
 <label>${tr("Difficulté","Difficulty")}<select id="qm-type"><option>Standard</option><option>${tr("Savoir général","Unspecific Lore")}</option><option>${tr("Savoir spécifique","Specific Lore")}</option></select></label>
 <label>${tr("DD ajustable","Adjustable DC")}<input type="number" required min="0" max="100"></label><small id="qm-note"></small>
 <button class="qm-main">${tr("Jet secret · MJ uniquement","Secret check · GM only")}</button>`,d=>{
  const mode=d.querySelector("#qm-type"),dc=d.querySelector("input");
  function setDC(){
   const scale=types[mode.selectedIndex],next=scale.progression?.[prior.length];
   dc.value=next??(prior.length?"":scale.dc);
   d.querySelector("#qm-note").textContent=next==null&&prior.length?
    tr("Progression épuisée. Seul le MJ peut fixer un nouveau DD.","No further DCs are listed. Only the GM can set a new DC."):
    tr("★ Compétences proposées par PF2e. Vérifie la pertinence du savoir.","★ Skills suggested by PF2e. Check that the Lore skill applies.");
  }
  mode.onchange=setDC;setDC();
  d.querySelector(".qm-main").onclick=()=>run(async()=>{
   if(!dc.reportValidity())return;
   const stat=t.actor.getStatistic(d.querySelector("#qm-skill").value);
   if(request&&game.messages.some(m=>m.author?.isGM&&m.flags?.[ID]?.resolved===request.id))return warn(tr("Demande déjà traitée.","This request has already been resolved."));
   d.close();
   // The GM is already the roller. GM-only visibility keeps the check private
   // while allowing the native physical dice prompt.
   const roll=await stat.roll({token:t.document,target:x.actor,dc:{value:Number(dc.value)},
    ...((game.release?.generation??13)>=14?{messageMode:"gm"}:{rollMode:"gmroll"}),
    skipDialog:true,extraRollOptions:["action:recall-knowledge","action:recall-knowledge:"+stat.slug,"secret"]});
   if(!roll)return;
   const n=roll.options?.degreeOfSuccess;
   const saves=["fortitude","reflex","will"].map(s=>[s,x.actor.getStatistic(s)?.mod]).filter(s=>Number.isFinite(s[1])).sort((a,b)=>a[1]-b[1]);
   await chatClass().create({whisper:gmIds(),flags:{[ID]:{knowledge:key(t.actor,x),degree:n,resolved:request?.id??null}},
    content:`<strong>${esc(t.name)} · ${esc(x.name)} · ${label("dc")} ${Number(dc.value)}</strong><p>${esc(question)}</p><b>${label("outcome",n)}</b> ${label("hint",n)}<p>${saves.length?label("lowest")+" · "+label(saves[0][0]):""}</p>`});
  });
 });
}
