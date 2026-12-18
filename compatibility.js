import { ID, active, blockedBy, enabled, esc, optionalSetting, panel, toolbeltSetting } from "./shared.js";
import { tr } from "./i18n.js";
import { checkClients } from "./compatibility-clients.js";

const TOOLBELT = "pf2e-toolbelt";
const TRACKER = "pf2e-auto-action-tracker";
const WORKBENCH = "xdy-pf2e-workbench";
const AUTOMATIONS = "pf2e-automations";
const ZONE = "zone-mj";
const CRAFT = "crafting-qol";
const KINGMAKER = "pf2e-kingmaker-tools";
const DORAKO = "pf2e-dorako-ui";
const watched = [TOOLBELT, TRACKER, WORKBENCH, AUTOMATIONS, ZONE, CRAFT, KINGMAKER, DORAKO,
 "pf2e-hud", "enhancedcombathud", "enhancedcombathud-pf2e", "aid-assist", "monk-flurry",
 "force-client-settings", "pf2e-kingmaker", "autoanimations", "pf2e-animation-macros", "sequencer"];
const name = id => game.modules.get(id)?.title ?? id;
const newer = (left, right) => !!left && !!right && foundry.utils.isNewerVersion(left, right);
const outside = (version, range) => newer(range?.minimum, version) ||
 (newer(version, range?.maximum) && !String(version).startsWith(range.maximum + "."));
const setting = key => game.settings.get(ID, key);

export function featureReport() {
 const targetHelper = toolbeltSetting("targetHelper", "enabled");
 const wb = optionalSetting(WORKBENCH, "autoRollDamageAllow");
 const rules = optionalSetting(AUTOMATIONS, "rulesV3");
 const toolbeltTrade = blockedBy("trade").length > 0;
 const zoneVersion = game.modules.get(ZONE)?.version;
 const zoneLink = active(ZONE) && zoneVersion && !newer("1.4.0", zoneVersion);
 const craftLink = active(CRAFT) && typeof game.modules.get(CRAFT)?.api?.progressMixed === "function" &&
  typeof game.modules.get(CRAFT)?.api?.batchProjects === "function";
 const state = (key, ready = "on") => setting(key) ? blockedBy(key).length ? "protected" : ready : "off";
 const blockers = (key, hint) => blockedBy(key).length ? blockedBy(key).map(name).join(", ") + " · " + hint : hint;
 const features = [
  [tr("Aider", "Aid"), state("aid"), blockers("aid", tr("QOL MJ vérifie les effets d’Aide natifs avant d’ajouter le bonus.", "QOL MJ checks native Aid effects before adding the bonus."))],
  [tr("Déluge de coups", "Flurry of Blows"), state("flurry"), blockers("flurry",
   tr("Workbench ne relance pas les dégâts des Frappes que QOL gère. Une utilisation liée à une macro Toolbelt suspend le lancement automatique de cette carte.",
    "Workbench skips automatic damage for Strikes managed by QOL. Using a linked Toolbelt macro skips QOL’s automatic launch for that card."))],
  [tr("Boutiques", "Shops"), state("shops", toolbeltTrade ? "protected" : "on"), toolbeltTrade ?
   tr("Better Merchant de Toolbelt gère les transactions. Les fiches et l’historique QOL restent accessibles.",
    "Toolbelt’s Better Merchant handles trades. QOL still shows merchant sheets and transaction history.") :
   tr("QOL MJ gère les transactions lancées dans son panneau.", "QOL MJ handles trades started from its panel.")],
  [tr("Réactions", "Reactions"), state("reactions", !setting("localReactions") ? "review" : "on"),
   setting("localReactions") ?
    tr("QOL lit les usages de réaction reconnus dans le chat et les compteurs compatibles, dont Argon quand son HUD est ouvert sur le personnage.",
     "QOL reads recognized reaction uses in chat and supported counters, including Argon while its HUD is open for that character.") :
    tr("Le suivi des réactions est désactivé dans les paramètres QOL.", "Reaction tracking is disabled in QOL settings.")],
  [tr("Blocage au bouclier et zones", "Shield Block and areas"), active(ZONE) ? zoneLink ? "linked" : "review" : "on",
   zoneLink ? tr("Zone MJ résout ses cartes de dégâts. Sur une bombe admissible, QOL lui transmet l’annonce du blocage.", "Zone MJ resolves its damage cards. On a qualifying bomb, QOL forwards the Shield Block announcement.") :
    active(ZONE) ? tr("Zone MJ 1.4.0 ou ultérieur est requis pour transmettre le blocage.", "Zone MJ 1.4.0 or later is required to forward Shield Block.") :
    tr("PF2e et QOL gèrent les jets ciblés pris en charge.", "PF2e and QOL handle supported targeted rolls.")],
  [tr("Ciblage et jets de dégâts", "Targeting and damage rolls"),
   targetHelper === true || ["all", "gm", "players"].includes(wb) ? "review" : "info",
   [targetHelper === true ? tr("Target Helper est activé. Pour une carte suivie par Zone MJ, applique les dégâts dans son tableau.", "Target Helper is enabled. For a card managed by Zone MJ, apply damage in its tracker.") : "",
    ["all", "gm", "players"].includes(wb) ? tr("Le monde autorise les jets automatiques de Workbench. Leur activation dépend aussi des préférences de chaque client.", "Workbench automatic rolls are allowed in this world. Whether they run also depends on each client’s preferences.") : "",
    active(TOOLBELT) && typeof targetHelper !== "boolean" ? tr("Réglage Target Helper non lisible.", "Target Helper setting unavailable.") : "",
    active(WORKBENCH) && !["none", "all", "gm", "players"].includes(wb) ? tr("Réglage des jets automatiques Workbench non lisible.", "Workbench automatic roll setting unavailable.") : ""
   ].filter(Boolean).join(" ") || tr("Aucun chevauchement détecté dans les réglages lisibles.", "No overlap detected in the readable settings.")],
  [tr("Soins et focalisation", "Treat Wounds and Refocus"), state("rest",
   active(AUTOMATIONS) ? "review" : "on"), active(AUTOMATIONS) ?
   tr("Vérifie les soins et la focalisation avant de les valider dans QOL. Règles Automations actives reconnues", "Check healing and Focus Points before applying them in QOL. Recognized active Automations rules") +
   " · " + ([["5tMRJEGX3HmeZu3s", tr("Aider", "Aid")], ["eZX5UxxbbbTyFaiE", tr("Soigner les blessures", "Treat Wounds")],
   ["HACLuygKR9ZvZor4", tr("Refocalisation", "Refocus")]].filter(([id]) => rules?.[id]?.isActive === true).map(([, label]) => label).join(", ") ||
   tr("aucune confirmée", "none confirmed")) :
   tr("QOL utilise les actions PF2e et respecte l’immunité native aux soins.", "QOL uses PF2e actions and respects native healing immunity.")],
  [tr("Camp et temps de jeu", "Camping and world time"), active(KINGMAKER) ? "review" : "info",
   active(KINGMAKER) ? tr("Kingdom Building, Camping & Weather peut déjà avancer l’heure lors d’un camp ou d’une activité. Compte chaque période une seule fois.",
    "Kingdom Building, Camping & Weather can already advance time during a camp or activity. Count each period once.") :
    tr("Foundry fournit l’horloge. QOL y enregistre les durées validées.", "Foundry provides the clock. QOL records confirmed durations there.")],
  [tr("Artisanat et temps libre", "Crafting and downtime"), state("downtime", craftLink ? "linked" : active(CRAFT) ? "review" : "on"),
   craftLink ? tr("Crafting QOL et QOL MJ comptabilisent les activités parallèles dans le même lot.", "Crafting QOL and QOL MJ record parallel activities in one batch.") :
    active(CRAFT) ? tr("L’interface d’artisanat partagé n’est pas disponible. Vérifie la version et le réglage de Crafting QOL.", "Shared crafting is unavailable. Check Crafting QOL’s version and setting.") :
    tr("QOL MJ suit l’apprentissage et le réentraînement.", "QOL MJ tracks learning and retraining.")],
  [tr("Interface", "Interface"), "info", (enabled("sideOnly") ? tr("Mode compact.", "Compact mode.") : tr("Mode complet.", "Full mode.")) +
    (active(DORAKO) ? " " + tr("Dorako UI est actif.", "Dorako UI is active.") : "")],
  [tr("Se souvenir", "Recall Knowledge"), state("recall", active("pf2e-hud") ? "review" : "on"),
   active("pf2e-hud") ? tr("PF2e HUD propose aussi un rappel de connaissances. Pars d’un seul panneau pour chaque question.",
    "PF2e HUD also provides Recall Knowledge. Start each question from one panel.") :
    tr("QOL envoie la demande de jet secret au MJ.", "QOL sends the secret check request to the GM.")],
  [tr("Animations et sons", "Animations and sounds"), "info",
   tr("QOL MJ passe par les cartes et jets PF2e. Les modules d’animation et les macros gèrent leurs déclencheurs.", "QOL MJ uses PF2e cards and rolls. Animation modules and macros manage their own triggers.")]
 ];
 return features;
}

function dependencyProblems(pkg) {
 const problems = [];
 if (outside(game.version, pkg.compatibility)) {
  problems.push(tr("Hors de la plage Foundry déclarée", "Outside declared Foundry range"));
 }
 const relations = pkg.relationships;
 const systems = Array.from(relations?.systems ?? []).filter(dep => dep.id === game.system?.id);
 const missing = Array.from(relations?.requires ?? []).filter(dep => dep.type !== "system" && !active(dep.id));
 for (const dep of missing) problems.push(tr("Dépendance inactive ou absente", "Inactive or missing dependency") + " · " + name(dep.id));
 const available = Array.from(relations?.requires ?? []).filter(dep => active(dep.id));
 for (const dep of [...systems, ...available]) {
  const version = game.modules.get(dep.id)?.version ?? game.system?.version;
  if (outside(version, dep.compatibility)) {
   problems.push(tr("Version de dépendance hors plage", "Dependency version outside range") + " · " + (dep.id === game.system?.id ? "PF2e" : name(dep.id)));
  }
 }
 return problems;
}

function inventory() {
 const modules = Array.from(game.modules.values()).filter(pkg => pkg.id !== ID);
 const list = modules.sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title));
 const counts = list.filter(pkg => pkg.active).length;
 const absent = watched.filter(id => !game.modules.has(id));
 return `<details><summary>${tr("Modules installés", "Installed modules")} · ${counts}/${list.length} ${tr("actifs", "active")}</summary>
 <ul class="qm-compat-list">${list.map(pkg => {
  const problems = pkg.active ? dependencyProblems(pkg) : [];
  if (pkg.active && newer(game.release?.generation, String(pkg.compatibility?.verified ?? "").split(".")[0])) {
   problems.push(tr("Version majeure de Foundry non déclarée comme vérifiée", "Foundry major version not declared verified"));
  }
  return `<li><strong>${esc(pkg.title)}</strong><span>${esc(pkg.version ?? "—")} · ${pkg.active ? tr("Actif", "Active") : tr("Inactif", "Inactive")}</span>
  ${problems.length ? `<small>${esc(problems.join(" · "))}</small>` : ""}</li>`;
 }).join("")}</ul>${absent.length ? `<small>${tr("Intégrations suivies absentes", "Tracked integrations not installed")} · ${esc(absent.join(", "))}</small>` : ""}</details>`;
}

export function openCompatibility() {
 if (!game.user.isGM) return;
 const states = {
  on: tr("Actif", "Active"), off: tr("Désactivé", "Disabled"), protected: tr("Protection active", "Guard active"),
  linked: tr("Coordonné", "Coordinated"), review: tr("À vérifier", "Review"), info: tr("Info", "Info")
 };
 const clients = {
  matching: tr("Réglages concordants", "Settings match"), mismatch: tr("Réglages différents", "Settings differ"),
  version: tr("Version QOL différente", "Different QOL version"), reload: tr("Rechargement conseillé", "Reload recommended"),
  offline: tr("Déconnecté", "Offline"), waiting: tr("En attente", "Checking"), unknown: tr("Sans réponse", "No response")
 };
 panel(tr("Gestionnaire de compatibilité", "Smart Compatibility Manager"), `
 <div class="qm-compat-top"><strong>Foundry ${esc(game.version ?? "")} · PF2e ${esc(game.system?.version ?? "")}</strong>
 <button type="button" data-refresh>${tr("Actualiser", "Refresh")}</button></div>
 <ul class="qm-compat-list">${featureReport().map(([label, status, detail]) =>
  `<li><strong>${label}</strong><span data-status="${status}">${states[status]}</span><small>${esc(detail)}</small></li>`).join("")}</ul>
 ${inventory()}
 <section><h3>${tr("Réglages QOL sur les clients", "QOL settings on clients")}</h3>
 <p>${tr("Compare les réglages du monde et la version QOL des clients connectés.", "Compare world settings and QOL versions on connected clients.")}</p>
 <button type="button" data-check>${tr("Vérifier les clients", "Check clients")}</button>
 <ul class="qm-compat-list" data-clients aria-live="polite"></ul></section>`, dialog => {
  dialog.classList.add("qm-compat");
  let cancel;
  dialog.addEventListener("close", () => cancel?.(), { once: true });
  dialog.querySelector("[data-refresh]").onclick = () => openCompatibility();
  dialog.querySelector("[data-check]").onclick = () => {
   cancel = checkClients(rows => {
    dialog.querySelector("[data-clients]").innerHTML = rows.map(({ name, status }) =>
     `<li><strong>${esc(name)}</strong><span>${clients[status]}</span></li>`).join("");
   });
  };
 });
}
