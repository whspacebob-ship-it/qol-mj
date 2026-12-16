import {ID,effect,list,esc,run,warn,panel,option} from "./shared.js";
import {tr} from "./i18n.js";
const focus=t=>t.actor.system.resources?.focus;
const clock=()=>game.time.worldTime;
const native=t=>effect(t.actor,"effect-treat-wounds-immunity","Lb4q2bBAgxamtix5");
const immune=t=>Math.max(0,Math.ceil(((t.actor.getFlag(ID,"treatedUntil")??0)-clock())/60));
const feat=(t,s)=>t?.actor.items.some(i=>i.slug===s);
export function rest(t){
 const seen=new Set();
 const party=list().filter(x=>x.actor.type==="character"&&!seen.has(x.actor.uuid)&&seen.add(x.actor.uuid));
 const gm=game.user.isGM,start=clock(),before=party.map(x=>focus(x)?.value);
 const members=party.map((x,j)=>{
 const f=focus(x),hasImmunity=native(x),remaining=immune(x);
 const status=hasImmunity?tr("Immunité PF2e active","PF2e immunity active"):
  remaining?tr(`Soins dans ${remaining} min`,`Treat Wounds in ${remaining} min`):tr("Soins disponibles","Treat Wounds available");
 return `<div class="qm-item"><b>${esc(x.name)}<small>${tr("PV","HP")} ${x.actor.system.attributes.hp.value}/${x.actor.system.attributes.hp.max} · ${status}</small></b>
 ${f?.max?`<label>${tr("Focalisation","Focus")} ${f.value}/${f.max}<input aria-label="${tr("Points à récupérer","Focus Points to regain")}" type="number" data-f="${j}" min="0" max="${f.max-f.value}" value="0"></label>`:""}
 ${gm?`<label><input type="checkbox" data-h="${j}" ${hasImmunity||remaining?"disabled":""}> ${tr("Soigné","Treated")}</label>`:""}</div>`;
 }).join("");
 panel(tr("Repos · 10 minutes","Rest · 10 minutes"),`
 ${t?`<b>${esc(t.name)}</b><div class="qm-item"><button data-native="treatWounds">${tr("Soigner les blessures","Treat Wounds")}</button><button data-native="repair">${tr("Réparer","Repair")}</button></div>`:""}
 <small>${tr("Résous les activités avant de valider le temps. Indique les points de focalisation à récupérer, normalement 1 par Refocalisation.","Resolve activities before advancing time. Enter the number of Focus Points to regain, usually 1 each time you Refocus.")}</small>
 ${members||tr("Aucun PJ présent.","No PCs on this scene.")}
 ${gm?`<label>${tr("Immunité des patients cochés","Immunity for selected patients")}<select id="qm-min"><option value="60">60 minutes</option><option value="10" ${feat(t,"continual-recovery")?"selected":""}>10 minutes · ${tr("Récupération continue","Continual Recovery")}</option></select></label>
 <small>${tr("Le délai commence au début des soins. Coche les patients même en cas d’échec. Les soins eux-mêmes passent par le chat PF2e.","Immunity starts when treatment begins. Check each patient even on a failure. Apply healing through PF2e chat cards.")}</small>
 <button class="qm-main" data-advance>${tr("Valider et avancer de 10 minutes","Apply and advance time by 10 minutes")}</button>`:`<small>${tr("Le MJ gère le temps du groupe et les immunités. Applique les points une seule fois.","The GM manages time and immunities for the party. Apply Focus Points only once.")}</small>`}
 <button data-focus>${tr("Appliquer les points sans avancer le temps","Apply Focus Points without advancing time")}</button>`,d=>{
 for(const b of d.querySelectorAll("[data-native]"))b.onclick=()=>run(()=>{
  const act=game.pf2e.actions[b.dataset.native];if(typeof act!=="function")return warn(tr("Action indisponible dans cette version de PF2e.","This action is unavailable in this version of PF2e."));
  d.close();return act({actors:[t.actor]});
 });
 for(const b of d.querySelectorAll("[data-advance],[data-focus]"))b.onclick=()=>run(async()=>{
  const advance=b.hasAttribute("data-advance");
  if(advance&&(!game.user.isGM||game.combat?.started))return warn(tr("Termine le combat avant de faire avancer le temps.","End combat before advancing time."));
  if([...d.querySelectorAll("[data-f]")].some(el=>!el.reportValidity()))return;
  if(advance&&!confirm(tr("Appliquer les activités cochées et avancer l’horloge du monde de 10 minutes ?","Apply the selected activities and advance world time by 10 minutes?")))return;
  if(clock()!==start||party.some((x,j)=>focus(x)?.value!==before[j])){d.close();return warn(tr("Heure ou focalisation modifiée. Rouvre le panneau pour éviter une double récupération.","Time or Focus Points have changed. Reopen the panel to avoid applying recovery twice."))}
  d.close();
  for(const el of d.querySelectorAll("[data-f]")){
   const who=party[el.dataset.f],f=focus(who),n=Number(el.value);
   if(n>0&&who.actor.isOwner)await who.actor.update({"system.resources.focus.value":Math.min(f.max,f.value+n)});
  }
  if(advance){
   for(const el of d.querySelectorAll("[data-h]:checked")){
    const who=party[el.dataset.h];
    if(native(who)||immune(who))continue;
    await who.actor.setFlag(ID,"treatedUntil",start+60*Number(d.querySelector("#qm-min").value));
   }
   if(clock()!==start)return warn(tr("Le temps a déjà changé. Vérifie les activités avant de poursuivre.","Time has already changed. Check the activities before continuing."));
   await game.time.advance(600);
  }
  ui.notifications.info(advance?tr("Repos terminé · 10 minutes écoulées.","Rest complete · 10 minutes elapsed."):tr("Focalisation mise à jour.","Focus Points updated."));
 });
 });
}
