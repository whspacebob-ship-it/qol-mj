import {ID,panel,option,esc,run,warn,canTrade as tradesAllowed} from "./shared.js";
import {shopItem,rate,rateKey,price,copper,order,receiptCard,tradePaused} from "./shop-orders.js";
import {tr} from "./i18n.js";

export function shops(token) {
 const character=token?.actor ?? game.user.character;
 const merchants=game.actors.filter(a=>a.isMerchant && a.visible);
 panel(tr("Boutiques","Shops"),merchants.map(a=>`<button data-open="${esc(a.id)}">${esc(a.name)}</button>`).join("")+
 (merchants.length?"":`<p>${tr("Aucune boutique accessible.","No shops available.")}</p>`)+
 (game.user.isGM?`<label>${tr("Nouvelle boutique","New shop")}<input name="shopName" maxlength="100"></label><button data-create>${tr("Créer","Create")}</button>`:""),dialog=>{
  dialog.onclick=e=>run(async()=>{
   const b=e.target.closest("button");
   if(!b)return;
   if(b.hasAttribute("data-create") && game.user.isGM){
    const name=dialog.querySelector("input").value.trim();
    if(!name)return;
    b.disabled=true;
    try {
     const merchant=await CONFIG.Actor.documentClass.create({name,type:"loot",system:{lootSheetType:"Merchant"},ownership:{default:CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER}});
     dialog.close();merchant.sheet.render(true);
    }finally{b.disabled=false}
   }else if(b.dataset.open){
    const merchant=game.actors.get(b.dataset.open);
    if(merchant?.visible)trade(merchant,character);
   }
  });
 });
}

let shopDialog;
Hooks.on("updateChatMessage",message=>{
 const request=message.getFlag?.(ID,"shopOrder");
 const view=shopDialog;
 if(request && view && request.merchant===view.merchant.id && view.dialog.open && message.isContentVisible)
  refreshTrade(view.merchant,view.character,view.dialog);
});

function trade(merchant,character) {
 const dialog=panel(merchant.name,`<button data-sheet>${tr("Fiche et stock","Merchant sheet and stock")}</button><div data-shop-body></div>`,d=>{
  refreshTrade(merchant,character,d);
 });
 shopDialog={merchant,character,dialog};
}

function refreshTrade(merchant,character,dialog) {
 const body=dialog.querySelector("[data-shop-body]");
 const allowed=tradesAllowed();
 const canTrade=allowed && character?.type==="character" && character.isOwner;
 const sliders=canTrade && game.user.isGM ? ["buy","sell"].map(mode=>{
  const percent=rate(merchant,character,mode);
  return `<label>${mode==="buy"?tr("Prix d’achat","Purchase price"):tr("Prix de revente","Resale price")}
  <output>${percent}%</output><input type="range" min="0" max="200" step="1" value="${percent}" data-rate="${mode}"></label>`;
 }).join("") : "";
 const rows=(actor,mode)=>{
  const percent=rate(merchant,character,mode);
  return Array.from(actor.inventory).filter(shopItem).map(item=>`<div class="qm-item">
  <span>${esc(item.name)} × ${item.quantity}</span>
  <input aria-label="${tr("Quantité","Quantity")}" type="number" min="1" max="${item.quantity}" value="1" data-quantity style="width:4em">
  <output>${esc(copper(price(item,1,percent)))}</output>
  <button data-mode="${mode}" data-id="${esc(item.id)}" data-quote="${price(item,1,percent)}">${mode==="buy"?tr("Acheter","Buy"):tr("Vendre","Sell")}</button></div>`).join("");
 };
 const requests=(game.messages?.contents??[]).filter(m=>m.isContentVisible &&
  m.getFlag?.(ID,"shopOrder")?.merchant===merchant.id && m.getFlag(ID,"shopReceipt"));
 const history=requests.slice(-20).reverse().map(m=>receiptCard(m.getFlag(ID,"shopOrder"),m.getFlag(ID,"shopReceipt"))).join("");
 const select=!allowed?`<small>${tradePaused()}</small>`:game.user.isGM ? `<label>${tr("Personnage","Character")}<select data-merchant-character>
 <option value="">${tr("Choisir un personnage…","Choose a character…")}</option>
 ${game.actors.filter(a=>a.type==="character").map(a=>option(a.id,a.name,a.uuid===character?.uuid)).join("")}
 </select></label>` : "";
 body.innerHTML=select+sliders+(canTrade?`<h3>${tr("Acheter","Buy")} · ${esc(character.name)}</h3>${rows(merchant,"buy")}
 <h3>${tr("Vendre","Sell")}</h3>${rows(character,"sell")}`:"")+
 `<h3>${tr("Historique des transactions","Transaction history")}</h3>${history||tr("Aucune transaction.","No transactions.")}`;

 function line(button) {
  const mode=button.dataset.mode;
  const row=button.parentElement;
  const item=(mode==="buy"?merchant:character).inventory.get(button.dataset.id);
  const quantity=row.querySelector("[data-quantity]").valueAsNumber;
  return {row,item,quantity,mode};
 }
 function updateQuotes() {
  for(const button of body.querySelectorAll("[data-mode]")){
   const {row,item,quantity,mode}=line(button);
   const override=body.querySelector(`[data-rate="${mode}"]`)?.valueAsNumber;
   const amount=Number.isSafeInteger(quantity)&&quantity>0&&item ? price(item,quantity,override??rate(merchant,character,mode)):null;
   row.querySelector("output").textContent=amount===null?"—":copper(amount);
   button.dataset.quote=amount??"";
  }
 }
 body.oninput=e=>{
  if(e.target.dataset.rate)e.target.previousElementSibling.textContent=`${e.target.value}%`;
  updateQuotes();
 };
 body.onchange=e=>run(async()=>{
  const input=e.target;
  if(input.hasAttribute("data-merchant-character")){
   shopDialog.character=game.actors.get(input.value);
   return refreshTrade(merchant,shopDialog.character,dialog);
  }
  if(!input.dataset.rate || !game.user.isGM || !canTrade || !tradesAllowed())return;
  body.inert=true;
  try{
   await merchant.update({[`flags.${ID}.shopRates.${rateKey(character)}.${input.dataset.rate}`]:input.valueAsNumber});
  }finally{
   body.inert=false;
   refreshTrade(merchant,character,dialog);
  }
 });
 dialog.onclick=e=>run(async()=>{
  const button=e.target.closest("button");
  if(!button)return;
  if(button.hasAttribute("data-sheet")){dialog.close();return merchant.sheet.render(true)}
  if(!button.dataset.mode || button.disabled || !canTrade || !merchant.visible)return;
  const {item,quantity,mode}=line(button);
  if(!shopItem(item)||!Number.isSafeInteger(quantity)||quantity<1||quantity>item.quantity)
   return warn(tr("Vérifie le stock et la quantité.","Check stock and quantity."));
  if(!game.users.activeGM)return warn(tr("Un MJ doit être connecté.","A GM must be online."));
  button.disabled=true;
  try{
   const quote=Number(button.dataset.quote);
   const request=await order(merchant,character,mode,item,quantity,quote);
   if(request && button.isConnected){
    body.querySelector("h3:last-of-type").insertAdjacentHTML("afterend",receiptCard(request.getFlag(ID,"shopOrder"),request.getFlag(ID,"shopReceipt")));
   }
  }finally{
   if(button.isConnected && !game.messages?.contents?.some(m=>m.getFlag?.(ID,"shopOrder")?.item===item.id &&
      m.getFlag(ID,"shopOrder").character===character.uuid && m.getFlag(ID,"shopReceipt")?.status==="pending"))
    button.disabled=false;
  }
 });
}
