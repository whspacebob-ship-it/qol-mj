import {esc,panel,option} from "./shared.js";
import {tr} from "./i18n.js";
import {chief,cards,read,text,detail,money,crafting,learningInfo,startLearning,startRetrain,resolveProject,recordHours,pending,safe} from "./downtime.js";

const dialogData=(title,content,label)=>foundry.applications.api.DialogV2.wait({
 window:{title},content,buttons:[
  {action:"save",label,default:true,callback:(_event,button)=>new FormData(button.form)},
  {action:"cancel",label:tr("Annuler","Cancel"),callback:()=>null}
 ],rejectClose:false
});
const value=a=>a&&a!=="close";
const button=(action,label,id="",disabled=false)=>`<button type="button" data-action="${action}" data-project="${esc(id)}" ${disabled?"disabled":""}>${esc(label)}</button>`;
const actors=()=>game.actors.filter(a=>a.isOfType("character")&&a.isOwner);
const entryOptions=a=>a.items.filter(i=>i.type==="spellcastingEntry"&&(i.isPrepared||i.isSpontaneous));

async function planStudy(actor){
 const draft=await dialogData(tr("Apprendre un sort","Learn a Spell"),`
 <label>${tr("UUID du sort","Spell UUID")} <input name="uuid" placeholder="Compendium.pf2e.…"></label>
 <label>${tr("Grimoire ou répertoire","Spellbook or repertoire")}
 <select name="entry">${entryOptions(actor).map(e=>option(e.id,e.name)).join("")}</select></label>`,
 tr("Continuer","Continue"));
 if(!value(draft))return;
 const uuid=draft.get("uuid").trim();
 const spell=uuid?await fromUuid(uuid):null;
 const entry=actor.items.get(draft.get("entry"));
 const info=learningInfo(spell,entry);
 if(!info)throw Error(tr("Sort et tradition incompatibles. Choisis un sort ordinaire de cette tradition.",
  "Choose a standard spell from the selected entry’s tradition."));
 const selected=await dialogData(tr("Planifier l’apprentissage","Plan learning"),`
  <p>${esc(spell.name)} · ${info.total} h · ${esc(money(info.price))}</p>
  <label>${tr("DD fixé par le MJ","GM-set DC")} <input name="dc" type="number" min="1" max="99" value="${info.dc}"></label>
  <label><input name="source" type="checkbox"> ${tr("Le personnage a accès au sort et à sa source.","The character has access to the spell and its source.")}</label>`,
 tr("Créer l’activité","Create activity"));
 if(!value(selected))return;
 if(!selected.has("source"))throw Error(tr("Confirme l’accès à la source du sort.","Confirm access to the spell’s source."));
 await startLearning(actor,entry,spell,Number(selected.get("dc")));
}

async function planRetrain(actor){
 const draft=await dialogData(tr("Réentraîner un don","Retrain a feat"),`
 <label>${tr("Don d’origine","Original feat")} <select name="feat">
 ${actor.itemTypes.feat.filter(f=>f.system.level.taken>0).map(f=>option(f.id,f.name)).join("")}</select></label>
 <label>${tr("Frais en pièces d’or","Fee in gold pieces")} <input name="fee" type="number" min="0" step="0.01" value="0"></label>
 <p>${tr("Une semaine de temps libre. À la fin, remplace le don sur la fiche avec Toolbelt ou manuellement.",
  "One week of downtime. When finished, replace the feat on the sheet with Toolbelt or manually.")}</p>
 <label><input name="approval" type="checkbox"> ${tr("Le MJ valide le formateur, le type du don de remplacement et ses prérequis au niveau d’origine.",
  "The GM approves the trainer, replacement feat type and prerequisites at the original level.")}</label>`,
 tr("Créer l’activité","Create activity"));
 if(!value(draft))return;
 if(!draft.has("approval"))throw Error(tr("Valide les conditions du réentraînement.","Approve the retraining requirements."));
 await startRetrain(actor,actor.items.get(draft.get("feat")),Math.round(Number(draft.get("fee"))*100));
}

export function downtimeUI(token){
 const first=token?.actor??game.user.character;
 function draw(actorId){
  const canManage=chief();
  const craft=crafting();
  const held=pending()||craft?.pendingBatch?.();
  const all=cards().filter(m=>m.isContentVisible!==false).reverse();
  const extra=canManage?craft?.batchProjects?.()??[]:[];
  const available=canManage?actors():[];
  panel(tr("Activités de temps libre","Downtime activities"),`
  ${canManage?`<label>${tr("Personnage","Character")}<select name="character">${available.map(a=>option(a.id,a.name,a.id===actorId)).join("")}</select></label>
   ${button("study",tr("Apprendre un sort","Learn a Spell"),"",held)}
   ${button("retrain",tr("Réentraîner un don","Retrain a feat"),"",held)}`:""}
  ${all.map(m=>{
   const p=read(m);
   const label=p.stage==="swap"?tr("Confirmer le remplacement","Confirm replacement"):
    p.kind==="study"&&p.stage==="active"?tr("Lancer le jet","Roll check"):tr("Résoudre","Resolve");
   const resolve=["active","settling","swap"].includes(p.stage)&&p.hours>=p.total;
   return `<div class="qm-item">
    ${canManage&&p.stage==="active"&&p.hours<p.total?`<input aria-label="${tr("Sélectionner","Select")}" type="checkbox" data-qm-project value="${esc(m.id)}" ${held?"disabled":""}>`:""}
    <span><strong>${text(p)}</strong><br><small>${esc(detail(p))}</small></span>
    ${canManage&&resolve?button("resolve",label,m.id,held):""}</div>`;
  }).join("")}
  ${extra.map(p=>`<div class="qm-item"><label><input type="checkbox" data-craft-project value="${esc(p.id)}" ${held?"disabled":""}>
   ${esc(p.actorName)} · ${esc(p.itemName)} · Crafting QOL</label></div>`).join("")}
  ${!all.length&&!extra.length?`<p>${tr("Aucune activité.","No activities.")}</p>`:""}
  ${canManage?`<label>${tr("Temps écoulé","Elapsed time")} <input type="number" min="1" max="8760" name="hours" value="1">
   <select name="unit"><option value="1">${tr("Heures","Hours")}</option><option value="24">${tr("Jours","Days")}</option></select></label>
   <label><input type="checkbox" name="clock" checked> ${tr("Avancer l’horloge du monde","Advance the world clock")}</label>
   ${button("progress",held?tr("Reprendre l’avancement","Resume progress"):tr("Comptabiliser le temps","Record time"))}`:""}`,root=>{
   root.onclick=event=>{
    const b=event.target.closest("[data-action]");
    if(!b||b.disabled||root.dataset.working||!chief())return;
    const selected=root.querySelector("[name=character]")?.value;
    const actor=game.actors.get(selected);
    const action=b.dataset.action;
    root.dataset.working="1";
    void safe(async()=>{
     if(action==="progress"){
      const ids=selector=>[...root.querySelectorAll(selector+":checked")].map(input=>input.value);
      const hours=root.querySelector("[name=hours]").valueAsNumber*Number(root.querySelector("[name=unit]").value);
      return recordHours(ids("[data-qm-project]"),hours,root.querySelector("[name=clock]").checked,ids("[data-craft-project]"));
     }
     if(action==="resolve")return resolveProject(game.messages.get(b.dataset.project));
     if(!actor?.isOfType("character")||!actor.isOwner)throw Error(tr("Choisis un personnage.","Choose a character."));
     if(action==="study")return planStudy(actor);
     if(action==="retrain")return planRetrain(actor);
    }).finally(()=>{
     if(root.isConnected){root.close();draw(selected)}
    });
   };
  });
 }
 draw(first?.id);
}
