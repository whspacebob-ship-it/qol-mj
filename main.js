import {downtimeUI} from "./downtime-ui.js";
import {registerDowntime} from "./downtime.js";
import {wands} from "./wands.js";
import {hexTravel} from "./hex-travel.js";
import {shops} from "./shop.js";
import {ID,active,enabled,source,panel,list,option,run,warn} from "./shared.js";
import {tr} from "./i18n.js";
import "./aid.js";
import "./flurry.js";
import {reactions} from "./reactions.js";
import {rest} from "./rest.js";
import {recall} from "./recall.js";
import {flight} from "./flight.js";
const api=()=>game.modules.get(ID).api;
function actions(){
 return {
  hexTravel:["map",tr("Hexploration","Hexploration"),tr("Avancer le temps sur la carte de voyage","Advance time on the travel map"),hexTravel],
  downtime:["hourglass-half",tr("Temps libre","Downtime"),tr("Apprendre un sort et réentraîner un don","Learn a spell and retrain a feat"),downtimeUI],
  wands:["wand-sparkles",tr("Baguettes","Wands"),tr("Charges et surcharges des baguettes","Wand charges and overcharges"),wands],
  shops:["store",tr("Boutiques","Shops"),tr("Stock, achats et ventes","Inventory, purchases and sales"),shops],
  reactions:["bolt",tr("Réactions","Reactions"),tr("Vérifier un déclencheur ou suivre la réaction du tour","Check a trigger or track this turn’s reaction"),reactions],
  rest:["campground",tr("Repos et récupération","Rest and recovery"),tr("Soins, réparation, focalisation et temps de jeu","Treat Wounds, Repair, Refocus and advance time"),rest],
  recall:["book-open",tr("Se souvenir","Recall Knowledge"),tr("Demander ou résoudre un jet secret","Request or resolve a secret check"),recall],
  aid:["handshake",tr("Aider","Aid"),tr("Préparer une aide ou utiliser sa réaction","Prepare to Aid or use your reaction"),t=>api().aid.open(t)],
  flight:["feather-pointed",tr("Vol","Flight"),tr("Gérer l’altitude du pion","Set token elevation"),flight],
  flurry:["hand-fist",tr("Déluge de coups","Flurry of Blows"),tr("Deux Frappes avec pénalité d’attaques multiples","Make two Strikes with the multiple attack penalty"),()=>api().flurry.open()]
 };
}
function open(){
 if(!canvas?.ready)return warn(tr("Ouvre une scène.","Open a scene."));
 const active=source(), available=actions();
 const buttons=Object.entries(available).filter(([k])=>enabled(k)&&(k!=="hexTravel"||game.user.isGM)&&(k!=="flurry"||api().flurry.available()));
 panel(tr("Actions rapides","Quick actions"),`<label>${tr("Personnage","Character")}<select><option value="">${tr("Choisir un personnage…","Choose a character…")}</option>${list().map(t=>option(t.id,t.name,t===active)).join("")}</select></label>`+
 buttons.map(([k,[icon,name,hint]])=>`<button class="qm-row" data-qm="${k}"><i class="fa-solid fa-${icon}"></i><span>${name}<small>${hint}</small></span></button>`).join("")+
 (enabled("sideOnly")&&api().flurry.available()?'<button data-config>'+tr('Réglages du Déluge','Flurry settings')+'</button>':"")+
 (buttons.length?"":tr("Aucun outil disponible. Le MJ gère les outils dans les réglages du module.","No tools available. The GM manages tools in the module settings.")),d=>{
  const cfg=d.querySelector("[data-config]");
  if(cfg)cfg.onclick=()=>{d.close();run(()=>api().flurry.configure())};
  for(const b of d.querySelectorAll("[data-qm]"))b.onclick=()=>run(()=>{
   const t=list().find(t=>t.id===d.querySelector("select").value),k=b.dataset.qm;
   if(!t&&k!=="hexTravel"&&k!=="downtime"&&k!=="shops"&&k!=="wands"&&k!=="flurry"&&!(game.user.isGM&&k==="rest"))return warn(tr("Choisis un personnage.","Choose a character."));
   d.close();return available[k][3](t);
  });
 });
}
Hooks.once("init",()=>{
 for(const [k,[,name]] of Object.entries(actions()))game.settings.register(ID,k,{scope:"world",restricted:true,config:true,name:tr("Activer · ","Enable · ")+name,type:Boolean,default:true,requiresReload:true});
 // New key avoids a client value previously locked by Force Client Settings.
 game.settings.register(ID,"interfaceMode",{
  scope:"world",restricted:true,config:true,type:String,default:"auto",requiresReload:true,
  name:tr("Affichage pour toute la table","Layout for all users"),
  hint:tr("Le mode automatique utilise les outils de pion seuls avec Argon ou PF2e HUD. Le MJ peut aussi imposer les boutons au-dessus de la barre de macros.","Automatic uses only the token tools with Argon or PF2e HUD. The GM can also require the extra buttons above the hotbar."),
  choices:{
   auto:tr("Automatique selon les modules actifs","Automatic based on active modules"),
   compact:tr("Compact · outils de pion seuls","Compact · token tools only"),
   full:tr("Complet · outils de pion et barre de macros","Full · token tools and hotbar")
  }
 });
 game.settings.register(ID,"localReactions",{scope:"world",restricted:true,config:true,name:tr("Suivre les réactions dans QOL MJ","Track reactions in QOL MJ"),hint:tr("Lit les usages explicites du chat et les compteurs compatibles. Signale les autres réactions à la main.","Read explicit chat use and compatible trackers. Mark other reactions manually."),type:Boolean,default:true});
 const publicAPI=(game.modules.get(ID).api??={});
 publicAPI.open=open;
 registerDowntime(publicAPI);
});
function dock(){
 document.getElementById("qm-menu")?.remove();
 if(enabled("sideOnly"))return;
 const hot=document.querySelector("#hotbar");
 const b=document.createElement("button");b.id="qm-menu";b.type="button";b.innerHTML='<i class="fa-solid fa-dice-d20"></i> QOL MJ';
 b.onclick=e=>{e.stopPropagation();run(open)};
 (hot?.getClientRects().length&&!hot.classList.contains("collapsed")?hot:document.body).append(b);
}
Hooks.on("getSceneControlButtons",controls=>{
 const tools=controls.tokens?.tools;
 if(tools)tools.qolMJ={name:"qolMJ",title:"QOL MJ",icon:"fa-solid fa-dice-d20",button:true,order:Object.keys(tools).length+10,onChange:()=>run(open)};
});
for(const hook of ["ready","renderHotbar","canvasReady"])Hooks.on(hook,()=>setTimeout(dock,0));
Hooks.on("ready",()=>{
 if(game.user.isGM){
  if(active("monk-flurry")||active("aid-assist"))warn(tr("Ancien module actif. Sa fonction équivalente est suspendue dans QOL MJ.","A legacy module is active. Its equivalent feature in QOL MJ is disabled."));
  if(active("pf2e-auto-action-tracker"))warn(tr("Action Tracker actif. QOL MJ suspend le Déluge pour éviter un double décompte.","Action Tracker is active. QOL MJ disables Flurry of Blows to prevent double counting."));
 }
});
Hooks.on("canvasTearDown",()=>document.querySelector("dialog.qm")?.close());
