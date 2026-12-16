import {tr} from "./i18n.js";
export const ID="qol-mj";
export const chatClass=()=>globalThis.CONFIG?.ChatMessage?.documentClass??globalThis.ChatMessage;
export const active=id=>!!game.modules.get(id)?.active;
export function enabled(k){
 if(k==="flurry"&&(active("monk-flurry")||active("pf2e-auto-action-tracker")))return false;
 if(k==="aid"&&active("aid-assist"))return false;
 if(k==="sideOnly"){
  const mode=game.settings.get(ID,"interfaceMode");
  if(mode==="full"||mode==="compact")return mode==="compact";
  return active("pf2e-hud")||active("enhancedcombathud")||active("enhancedcombathud-pf2e");
 }
 return !!game.settings.get(ID,k);
}
export const effect=(a,slug,id)=>Array.from(a.items).some(i=>i.type==="effect"&&!i.isSuppressed&&!i.isExpired&&!i.system?.expired&&
 (i.slug===slug||i.system?.slug===slug||i.sourceId?.endsWith("."+id)));

export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
export const warn=s=>ui.notifications.warn(s);
export const run=fn=>Promise.resolve().then(fn).catch(e=>{console.error(ID,e);ui.notifications.error("QOL MJ · "+e.message)});
export const list=()=>canvas.tokens.placeables.filter(t=>t.actor?.isOwner&&["character","npc"].includes(t.actor.type)&&(!t.document.hidden||game.user.isGM));
export function source(){
 const all=list(),sel=all.filter(t=>t.controlled);
 if(sel.length===1)return sel[0];
 const own=all.filter(t=>t.actor.id===game.user.character?.id);
 return own.length===1?own[0]:all.length===1?all[0]:null;
}
export const option=(v,label,on=false)=>`<option value="${esc(v)}" ${on?"selected":""}>${esc(label)}</option>`;
export function panel(title,html,setup){
 document.querySelector("dialog.qm")?.close();
 const d=document.createElement("dialog");d.className="qm";
 const theme=document.querySelector("#hotbar[data-theme],#sidebar[data-theme]");
 if(theme)d.dataset.theme=theme.dataset.theme;
 d.innerHTML=`<header><div><small>QOL MJ　 /　 PF2e</small><h2>${esc(title)}</h2></div><button type="button" aria-label="${tr("Fermer","Close")}">×</button></header><div class="qm-body">${html}</div>`;
 d.onclose=()=>d.remove();d.querySelector("header button").onclick=()=>d.close();
 document.body.append(d);setup?.(d);d.showModal();return d;
}
function cycle(t){
 if(!enabled("localReactions"))return null;
 const c=game.combat;if(!c?.started)return null;
 const index=c.turns.findIndex(x=>x.tokenId===t.id);
 return index<0?null:c.id+"-"+t.id+"-"+(c.round-(index>c.turn?1:0));
}
export function spentReaction(t){const k=cycle(t);return !!k&&t.actor.getFlag(ID,"reaction")===k}
export async function markReaction(t,spent=true){
 const k=cycle(t);if(k)await t.actor.setFlag(ID,"reaction",spent?k:"");
}
