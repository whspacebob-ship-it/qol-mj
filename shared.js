import {tr} from "./i18n.js";
export const ID="qol-mj";
export const chatClass=()=>globalThis.CONFIG?.ChatMessage?.documentClass??globalThis.ChatMessage;
export const active=id=>!!game.modules?.get(id)?.active;
export function optionalSetting(id,key){
 if(!active(id)||game.settings.settings?.has?.(id+"."+key)===false)return undefined;
 try{return game.settings.get(id,key)}catch{return undefined}
}
export function toolbeltSetting(tool,key){
 if(!active("pf2e-toolbelt"))return undefined;
 try{
  const value=game.toolbelt?.getToolSetting?.(tool,key);
  if(value!==undefined)return value;
 }catch{/* Older Toolbelt builds may only register the setting. */}
 return optionalSetting("pf2e-toolbelt",tool+"."+key);
}
// The report and all entry points use the same live decisions. Never persist a
// suspension in the GM's settings: removing the conflict restores the feature.
export function blockedBy(key){
 if(key==="flurry")return ["monk-flurry","pf2e-auto-action-tracker"].filter(active);
 if(key==="aid"&&active("aid-assist"))return ["aid-assist"];
 if(key==="trade"&&toolbeltSetting("betterMerchant","enabled")===true)return ["pf2e-toolbelt"];
 return [];
}
export const canTrade=()=>enabled("shops")&&!blockedBy("trade").length;
export function toolbeltFlurry(message){
 const item=message?.item;
 const link=item?.flags?.["pf2e-toolbelt"]?.actionable?.linked;
 return typeof link==="string"&&!!link&&!item.system?.selfEffect&&!item.crafting&&
  message.flags?.pf2e?.origin?.rollOptions?.includes?.("origin:action:slug:use-action")===true&&
  toolbeltSetting("actionable","action")===true;
}
export function enabled(k){
 if(blockedBy(k).length)return false;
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
