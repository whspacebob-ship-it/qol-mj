import {ID, active, chatClass, enabled, esc} from "./shared.js";
import {tr} from "./i18n.js";

const TRACKER = "pf2e-auto-action-tracker";
const ARGON = "enhancedcombathud-pf2e";
const usesInProgress = new Set();
const optimistic = new Map();

function combatTurn(token) {
 const combat=game.combat;
 if(!enabled("localReactions")||!combat?.started)return null;
 const turns=combat.turns??[];
 const index=turns.findIndex(entry=>(entry.tokenId??entry.token?.id)===token.id);
 if(index<0||!Number.isInteger(combat.round))return null;
 const turn=Number.isInteger(combat.turn)?combat.turn:-1;
 return {combatant:turns[index],key:combat.id+"-"+token.id+"-"+(combat.round-(index>turn?1:0))};
}

function trackerState(token,combatant) {
 if(!active(TRACKER))return null;
 const flags=combatant.flags?.[TRACKER]??{};
 if(!Array.isArray(flags.log)&&!Number.isFinite(flags.reactionsSpent))return null;
 const spent=Array.isArray(flags.log)
  ? flags.log.filter(entry=>entry?.type==="reaction").reduce((sum,entry)=>sum+Math.max(1,Number(entry.cost)||0),0)
  : flags.reactionsSpent;
 const max=Number(token.actor.system?.resources?.reactions?.max)||1;
 return {spent:spent>=max};
}

function argonPanel(token) {
 if(!active(ARGON)||!globalThis.ui?.ARGON?.enabled)return null;
 // Argon exposes this panel for the actor currently bound to its HUD.
 // Its public useAction helper also interrupts movement and reads the wrong
 // panel for reactions in the supported PF2e releases.
 const main=ui.ARGON.components?.main;
 const panel=Array.isArray(main)?main.find(entry=>entry?.actionType==="reaction"):null;
 if(panel?.actor?.uuid!==token.actor.uuid||!Number.isFinite(panel.currentActions)||!(panel.maxActions>0))return null;
 return panel;
}

export function externalReactionSpent(token) {
 const turn=combatTurn(token);
 if(!turn)return false;
 const tracker=trackerState(token,turn.combatant);
 if(tracker)return tracker.spent;
 const hud=argonPanel(token);
 return !!hud&&hud.currentActions<=0;
}

export function spentReaction(token) {
 const turn=combatTurn(token);
 if(!turn)return false;
 if(usesInProgress.has(token.document?.uuid??token.id))return true;
 const pending=optimistic.get(token.id);
 if(pending?.key===turn.key&&pending.until>Date.now())return true;
 if(externalReactionSpent(token))return true;
 return token.actor.getFlag(ID,"reaction")===turn.key;
}

export async function markReaction(token,spent=true,{recorded=false,updateHud=true}={}) {
 const turn=combatTurn(token);
 if(!turn)return;
 if(!spent)optimistic.delete(token.id);
 const hud=argonPanel(token);
 if(updateHud&&hud&&spent&&hud.currentActions>0)hud.currentActions=Math.max(0,hud.currentActions-1);
 if(active(TRACKER)&&recorded&&spent){
  // The tracker consumes the reaction from its chat record. Bridge the
  // brief delay before its Combatant flags arrive without charging twice.
  optimistic.set(token.id,{key:turn.key,until:Date.now()+2500});
  return;
 }
 await token.actor.setFlag(ID,"reaction",spent?turn.key:"");
}

export function beginReaction(token) {
 const key=token.document?.uuid??token.id;
 if(usesInProgress.has(key))return null;
 usesInProgress.add(key);
 return ()=>usesInProgress.delete(key);
}

export async function announceReaction(token,label) {
 const Chat=chatClass();
 return Chat.create({
  speaker:Chat.getSpeaker({token:token.document,actor:token.actor}),
  whisper:game.users.filter(user=>user.isGM).map(user=>user.id),
  flavor:'<strong>'+esc(label)+'</strong> <span class="action-glyph">R</span>',
  flags:{pf2e:{context:{type:"reaction",options:["action:reaction","qol-mj:reaction"]}}}
 });
}

function usedReactionItem(message) {
 const item=message.item;
 return item?.actionCost?.type==="reaction"||item?.system?.actionType?.value==="reaction"||
  item?.system?.time?.value==="reaction";
}

Hooks.on("preCreateChatMessage",(message,_data,_options,userId)=>{
 if(userId!==game.user.id||!enabled("reactions")||!enabled("localReactions")||
    !active(TRACKER)||!active("pf2e-toolbelt"))return;
 const options=message.flags?.pf2e?.origin?.rollOptions??[];
 if(!options.includes("origin:action:slug:use-action")||!usedReactionItem(message)||!message.updateSource)return;
 const flavor=message.flavor??"";
 message.updateSource({
  ["flags."+TRACKER+".isExplicitUse"]:true,
  flavor:flavor+' <span class="action-glyph">R</span>'
 });
});

function explicitReaction(message,context,flags) {
 const options=context?.options??[];
 if(options.includes("qol-mj:reaction"))return false;
 if(context?.type?.includes("damage")||context?.isReroll)return false;
 if(context?.type==="reaction"||options.includes("action:reaction")||options.includes("trait:reaction"))return true;
 const typedUse=flags?.origin?.rollOptions?.includes("origin:action:slug:use-action")
  || message.flags?.[TRACKER]?.isExplicitUse===true || context?.type==="self-effect";
 if(typedUse&&usedReactionItem(message))return true;
 // PF2e and Workbench can emit actual checks with a reaction glyph.
 // Plain item cards can also contain it when a player shares a description.
 return (!!message.rolls?.length||!flags?.origin&&!message.item)&&
  /class=["'][^"']*\baction-glyph\b[^"']*["'][^>]*>\s*R\s*</i.test(message.flavor??"");
}
Hooks.on("createChatMessage",(message,_options,userId)=>{
 if(!enabled("reactions")||!globalThis.canvas?.ready||!game.combat?.started||
    (userId??message.author?.id)!==game.user.id)return;
 const {speaker}=message;
 if(speaker?.scene&&speaker.scene!==canvas.scene?.id)return;
 const flags=message.flags?.pf2e;
 if(!explicitReaction(message,flags?.context,flags))return;
 const turns=game.combat.turns??[];
 const tokenId=message.token?.id??speaker?.token;
 const direct=tokenId?canvas.tokens.get(tokenId):null;
 const matches=tokenId?[]:turns.filter(row=>row.actor?.id===speaker?.actor);
 const token=direct??(matches.length===1?canvas.tokens.get(matches[0].tokenId??matches[0].token?.id):null);
 if(!token?.actor?.isOwner||spentReaction(token))return;
 markReaction(token,true,{recorded:true,updateHud:false}).catch(error=>console.warn(ID,error));
});
