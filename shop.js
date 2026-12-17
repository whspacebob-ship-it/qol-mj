import {panel,esc,run,warn} from "./shared.js";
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

function trade(merchant,character) {
 const canTrade=character?.type==="character" && character.isOwner;
 const rows=(actor,mode)=>Array.from(actor.inventory).filter(i=>!i.isCoinage && !i.container && i.isIdentified!==false && i.quantity>0)
  .map(i=>`<div class="qm-item"><span>${esc(i.name)} × ${i.quantity} · ${esc(i.price.value.toString())} / ${i.price.per??1}</span><input aria-label="${tr("Quantité","Quantity")}" type="number" min="1" max="${i.quantity}" value="1" style="width:4em"><button data-mode="${mode}" data-id="${esc(i.id)}">${mode==="buy"?tr("Acheter","Buy"):tr("Vendre","Sell")}</button></div>`).join("");
 panel(merchant.name,`<button data-sheet>${tr("Fiche et stock","Merchant sheet and stock")}</button>`+
 (canTrade?`<h3>${tr("Acheter","Buy")}</h3>${rows(merchant,"buy")}<h3>${tr("Vendre","Sell")} · ${esc(character.name)}</h3>${rows(character,"sell")}`:""),dialog=>{
  dialog.onclick=e=>run(async()=>{
   const b=e.target.closest("button");
   if(!b)return;
   if(b.hasAttribute("data-sheet")){dialog.close();return merchant.sheet.render(true)}
   if(!b.dataset.mode || !canTrade || !merchant.visible)return;
   const [seller,buyer]=b.dataset.mode==="buy"?[merchant,character]:[character,merchant];
   const item=seller.inventory.get(b.dataset.id);
   const quantity=b.parentElement.querySelector("input").valueAsNumber;
   if(!Number.isSafeInteger(quantity)||quantity<1||!item||quantity>item.quantity)return warn(tr("Vérifie le stock et la quantité.","Check stock and quantity."));
   if(!game.user.isGM&&!game.users.activeGM)return warn(tr("Un MJ doit être connecté.","A GM must be online."));
   dialog.close();
   await seller.transferItemToActor(buyer,item,quantity,undefined,false,true);
  });
 });
}
