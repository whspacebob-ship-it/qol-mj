import {ID,chatClass,enabled,esc,run,canTrade} from "./shared.js";
import {tr} from "./i18n.js";

export const shopItem = item => item?.isOfType("physical") && !item.isCoinage &&
 !item.container && item.isIdentified !== false && item.quantity > 0;
export const rateKey = character => character.uuid.replaceAll(".","~");
export const rate = (merchant,character,mode) => merchant.getFlag(ID,"shopRates")?.[rateKey(character)]?.[mode] ?? 100;
export const price = (item,quantity,percent) => Math.floor(
 item.price.value.copperValue * quantity * percent / (100 * Math.max(1,item.price.per ?? 1))
);
export const copper = amount => `${amount} ${game.i18n.localize("PF2E.CurrencyAbbreviations.cp")}`;
export const tradeName = mode => mode==="buy" ? tr("Achat","Purchase") : tr("Vente","Sale");

export const tradePaused=()=>tr("Transactions QOL suspendues. Utilise la fiche du marchand ou vérifie Better Merchant dans Toolbelt.",
 "QOL trades are paused. Use the merchant sheet or check Better Merchant in Toolbelt.");
export async function order(merchant,character,mode,item,quantity,quote) {
 if(!canTrade())throw Error(tradePaused());
 return chatClass().create({
  whisper:[],
  blind:false,
  content:`<p>${tr("Transaction en cours","Transaction in progress")} · ${esc(merchant.name)}</p>`,
  flags:{[ID]:{shopOrder:{merchant:merchant.id,character:character.uuid,mode,item:item.id,quantity,quote},
   shopReceipt:{status:"pending",item:item.name,character:character.name,amount:quote}}}
 });
}

export function receiptCard(request,receipt) {
 const status = {
  pending:tr("En cours","In progress"),
  success:tr("Terminée","Completed"),
  failed:tr("Échec","Failed")
 }[receipt.status];
 return `<article class="qm-shop-receipt"><strong>${tradeName(request.mode)} · ${esc(status)}</strong>
 <div>${esc(receipt.character)} · ${esc(request.quantity)} × ${esc(receipt.item)} · ${esc(copper(receipt.amount))}</div>
 ${receipt.reason ? `<small>${esc(receipt.reason)}</small>` : ""}</article>`;
}

let orders = Promise.resolve();
Hooks.on("createChatMessage",(message,_options,userId)=>{
 const request=message.getFlag?.(ID,"shopOrder");
 if(!request || !game.user.isGM || game.users.activeGM?.id!==game.user.id || !enabled("shops"))return;
 orders=orders.then(()=>run(()=>resolveOrder(message,request,userId)));
});

async function resolveOrder(message,request,userId) {
 const current = message.getFlag(ID,"shopReceipt");
 if(current?.status!=="pending")return;
 let receipt = current;
 try {
  if(!canTrade())throw Error(tradePaused());
  const user=game.users.get(userId);
  const merchant=game.actors.get(request.merchant);
  const character=typeof request.character==="string" ? await fromUuid(request.character) : null;
  if(!user || !merchant?.isMerchant || !merchant.testUserPermission(user,"OBSERVER") ||
     character?.documentName!=="Actor" || character.type!=="character" ||
     !character.testUserPermission(user,"OWNER") || !["buy","sell"].includes(request.mode))
   throw Error(tr("Transaction indisponible.","Trade unavailable."));
  const [seller,buyer] = request.mode==="buy" ? [merchant,character] : [character,merchant];
  const item = seller.inventory.get(request.item);
  const quantity = request.quantity;
  if(!shopItem(item) || !Number.isSafeInteger(quantity) || quantity<1 || quantity>item.quantity)
   throw Error(tr("Stock ou quantité indisponible.","Stock or quantity unavailable."));
  const amount = price(item,quantity,rate(merchant,character,request.mode));
  receipt = {item:item.name,character:character.name,amount};
  if(!Number.isSafeInteger(amount) || amount<0 || amount!==request.quote)
   throw Error(tr("Le prix a changé. Vérifie le nouveau total.","The price changed. Check the updated total."));
  if(buyer.inventory.coins.copperValue<amount)
   throw Error(tr("Fonds insuffisants.","Insufficient funds."));

  // Override the price for this transfer only. PF2e uses the real item's data for inventory updates.
  const pricedItem = new Proxy(item,{get(target,key){
   if(key==="price")return {value:{cp:amount},per:quantity};
   const value=Reflect.get(target,key,target);
   return typeof value==="function" ? value.bind(target) : value;
  }});
  if(!canTrade())throw Error(tradePaused());
  const moved=await seller.transferItemToActor(buyer,pricedItem,quantity,undefined,false,amount>0);
  if(!moved)throw Error(tr("PF2e n’a pas confirmé le transfert.","PF2e did not confirm the transfer."));
  receipt.status="success";
 }catch(error){
  receipt={...receipt,status:"failed",reason:error.message};
 }
 await message.update({
  [`flags.${ID}.shopReceipt`]:receipt,
  content:receiptCard(request,receipt)
 });
}
