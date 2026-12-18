import { ID, enabled, canTrade } from "./shared.js";

const build = "1.10.0";
const channel = "module." + ID;
const keys = [
 "aid", "flurry", "reactions", "localReactions", "rest", "recall", "flight", "shops",
 "wands", "downtime", "hexTravel", "autoFlurryCard", "damage", "dc", "interfaceMode", "uiLanguage"
];
let loaded;
let pending;
const readyState = () => ["aid", "flurry", "reactions", "rest", "recall", "flight", "shops", "wands", "downtime",
 "hexTravel", "interfaceMode", "uiLanguage"].map(key => game.settings.get(ID, key));
const fingerprint = () => JSON.stringify([
 ...keys.map(key => game.settings.get(ID, key)), enabled("aid"), enabled("flurry"), enabled("sideOnly"), canTrade()
]);

function receive(packet, senderId) {
 if (!packet || typeof packet.nonce !== "string" || !/^[a-z0-9]{16}$/i.test(packet.nonce)) return;
 const sender = game.users.get?.(senderId);
 if (!sender?.active) return;
 if (packet.type === "check" && sender.isGM && loaded !== undefined && senderId !== game.user.id) {
  game.socket.emit(channel, {
   type: "result", to: senderId, nonce: packet.nonce, build,
   fingerprint: fingerprint(), reload: loaded !== JSON.stringify(readyState())
  });
 }
 if (!game.user.isGM || packet.type !== "result" || packet.to !== game.user.id ||
     packet.nonce !== pending?.nonce || !pending.waiting.has(senderId)) return;
 if (typeof packet.build !== "string" || typeof packet.fingerprint !== "string" ||
     packet.fingerprint.length > 512 || typeof packet.reload !== "boolean") return;
 const result = packet.build !== build ? "version" : packet.reload ? "reload" :
  packet.fingerprint !== pending.expected ? "mismatch" : "matching";
 pending.record(senderId, result);
}

Hooks.once("ready", () => {
 loaded = JSON.stringify(readyState());
 game.socket?.on(channel, receive);
});
Hooks.on("userConnected", (user, connected) => {
 if (!connected && pending?.waiting.has(user.id)) pending.record(user.id, "offline");
});

export function checkClients(report) {
 if (!game.user.isGM) return;
 pending?.cancel();
 const users = Array.from(game.users);
 const expected = fingerprint();
 const waiting = new Set(users.filter(user => user.active && user.id !== game.user.id).map(user => user.id));
 const rows = users.map(user => ({
  id: user.id, name: user.name, status: user.id === game.user.id ?
   (loaded === undefined ? "unknown" : loaded === JSON.stringify(readyState()) ? "matching" : "reload") :
   waiting.has(user.id) ? "waiting" : "offline"
 }));
 report(rows);
 if (!waiting.size) return;
 const nonce = globalThis.foundry?.utils?.randomID?.();
 if (!game.socket?.connected || !nonce) {
  report(rows.map(row => row.status === "waiting" ? { ...row, status: "unknown" } : row));
  return;
 }
 const check = {
  nonce, expected, waiting,
  record(id, status) {
   waiting.delete(id);
   rows.find(row => row.id === id).status = status;
   report(rows);
   if (!waiting.size) check.cancel();
  },
  cancel() {
   clearTimeout(timer);
   if (pending === check) pending = undefined;
  }
 };
 const timer = setTimeout(() => {
  for (const id of waiting) check.record(id, "unknown");
 }, 3000);
 pending = check;
 game.socket.emit(channel, { type: "check", nonce });
 return check.cancel;
}
