import {active} from "./shared.js";
import {tr} from "./i18n.js";

export function appliedByToolbelt(token,message){
 const applied=message?.flags?.["pf2e-toolbelt"]?.targetHelper?.applied;
 return [token.id,token.document?.uuid].some(id=>id&&Object.values(applied?.[id]??{}).includes(true));
}

export function incomingDamage(token) {
 const messages = game.messages?.contents ?? [];
 for (let index = messages.length - 1; index >= 0; index--) {
  const message = messages[index];
  const flags = message.flags?.pf2e;
  if (flags?.appliedDamage?.uuid === token.actor.uuid) break;
  if (Date.now() - message.timestamp > 60000) break;
  if (flags?.context?.target?.token === token.document.uuid && flags.context.type === "damage-roll" &&
      message.isContentVisible && !message.blind) return appliedByToolbelt(token,message)?null:message;
 }
 return null;
}

export const managedByZone=message=>active("zone-mj")&&!!message?.flags?.["zone-mj"]?.managedDamage;

export function validateZoneBlock(token,message){
 const shield=token.actor.attributes?.shield;
 if(!game.users.activeGM||!managedByZone(message)||message.flags["zone-mj"].blockWindow===false||
    incomingDamage(token)?.id!==message.id||!shield?.raised||shield.broken||shield.destroyed||
    !message.rolls?.[0]?.instances?.some(i=>!i.persistent&&["bludgeoning","piercing","slashing"].includes(i.type)))
  throw Error(tr("Ce jet ne peut pas être bloqué dans Zone MJ.","This roll cannot be blocked in Zone MJ."));
}

export async function blockDamage(token, message) {
 if(managedByZone(message))throw Error(tr("Annonce le blocage dans Zone MJ.","Announce the block in Zone MJ."));
 const actor = token.actor;
 const shield = actor.attributes?.shield;
 if (!shield?.raised || shield.broken || shield.destroyed)
  throw Error(tr("Il faut un bouclier levé et intact.", "A raised, unbroken shield is required."));
 if (!message || incomingDamage(token)?.id !== message.id || actor.getFlag("qol-mj","blockedDamage") === message.id)
  throw Error(tr("Aucun jet de dégâts ciblé récent à bloquer.", "No recent targeted damage roll to block."));
 const [damage] = message.rolls;
 if (message.rolls.length !== 1 || !damage?.instances?.some(i => !i.persistent && ["bludgeoning","piercing","slashing"].includes(i.type)) || damage.total <= 0)
  throw Error(tr("Résous ce jet particulier avec les contrôles de dégâts PF2e.", "Resolve this roll using the PF2e damage controls."));
 const origin = message.actor;
 if (origin?.synthetics?.ephemeralEffects?.["damage-received"]?.target?.length)
  throw Error(tr("Un effet temporaire nécessite les contrôles de dégâts PF2e.", "An ephemeral effect requires the PF2e damage controls."));
 const context = message.flags.pf2e.context;
 const options = context.options ?? [];
 const originOptions = options.filter(o=>o.startsWith("self:")).map(o=>"origin:"+o.slice(5));
 const clone = actor.getContextualClone(originOptions);
 const rollOptions = new Set([...options.filter(o=>! /^(self|target):/.test(o)), ...originOptions, ...clone.getSelfRollOptions()]);
 if (origin && actor.alliance) rollOptions.add("origin:"+(actor.alliance === origin.alliance ? "ally" : "enemy"));
 if (message.item?.isOfType("affliction","condition","effect"))
  for (const option of message.item.getRollOptions("item")) rollOptions.add(option);
 await actor.setFlag("qol-mj","blockedDamage",message.id);
 if(appliedByToolbelt(token,game.messages.get?.(message.id)??message))
  throw Error(tr("Toolbelt a déjà traité cette cible.","Toolbelt has already handled this target."));
 await clone.applyDamage({damage, token:token.document, item:message.item, rollOptions,
  outcome:context.outcome, shieldBlockRequest:true, skipIWR:false});
}
