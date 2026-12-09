import { setupRooms } from "../rooms.js";
import { drawHarbour } from "./harbour.js";
const $ = id => document.getElementById(id);
const vessels = [
  {name:"The Saffron Gull", bearing:2, focus:0},
  {name:"The Larkspur", bearing:0, focus:2},
  {name:"The Sea Thistle", bearing:1, focus:1}
];
const bearings = ["West", "North", "East"], throws = ["Near", "Middle", "Far"];
let room = null, state = null, values = {}, unsub = () => {}, localValues = {};
let station = {chart:true, lens:true};
function crew() {
  const present = Object.entries(state?.players || {}).filter(([,p]) => p.connected).sort((a,b) => a[1].slot-b[1].slot);
  if (!room || present.length < 2) return {chart:true, lens:true};
  const seat = present.findIndex(([id]) => id === room.id);
  return {chart:seat >= 0 && seat % 2 === 0, lens:seat >= 0 && seat % 2 === 1};
}
function legNumber() {
  return vessels.findIndex((_, i) => !state?.objects?.["safe_" + i] && !(!room && localValues["safe_" + i]));
}
function render() {
  station = crew();
  const leg = legNumber();
  const target = vessels[leg];
  const received = target && values["signal_" + leg] === true;
  const note = target ? bearings[target.bearing].toUpperCase() + " / " + throws[target.focus].toUpperCase() : "ALL CLEAR";
  $("progress").textContent = (leg < 0 ? 3 : leg) + " of 3 home";
  $("vessel").textContent = target?.name || "Safe at anchor";
  $("chart").textContent = station.chart ? note : (received ? "Bell received · " + note : "Waiting for the bell");
  $("chart-hint").textContent = !target ? "The harbour ledger is complete." : station.chart ? "Read the bearing and throw, then send them to the lantern." : "Your chart reader takes the sighting and rings the bell.";
  $("lantern-hint").textContent = !target ? "Three masts are moored below the lantern." : station.lens ? (received ? "Set both dials to the transmitted sighting." : "Wait for the sighting before lighting the channel.") : "Your lantern keeper aims the lens from the tower.";
  $("signal").disabled = !station.chart || !target || received;
  $("signal").textContent = received ? "Bell rung" : "Ring the signal bell";
  $("shine").disabled = !station.lens || !received || !target;
  $("bearing").disabled = $("focus").disabled = !station.lens || !target;
  $("restart").disabled = Boolean(room && room.id !== state?.host);
  $("feedback").textContent = !target ? "The last sail slips past the breakwater. All hands home." : (values["miss_" + leg] ? "The beam crossed open water. Check both dials against the bell reading." : "");
}
function announce(key, value) {
  if (room) room.set(key, value);
  else { localValues[key] = value; values = localValues; render(); }
}
$("signal").onclick = () => { const leg=legNumber(); if (leg >= 0 && station.chart) announce("signal_"+leg,true); };
$("shine").onclick = () => {
  const leg = legNumber(), target = vessels[leg];
  if (!target || !station.lens || !values["signal_" + leg]) return;
  if ($("bearing").selectedIndex !== target.bearing || $("focus").selectedIndex !== target.focus) {
    announce("miss_" + leg, true);
    return;
  }
  if (room) room.claim("safe_" + leg);
  else announce("safe_" + leg, true);
};
$("restart").onclick = () => {
  if (room) room.reset();
  else { localValues = {}; values = localValues; render(); }
};
setupRooms({game:"tide-house", template:"puzzle", mount:$("lobby"), onRoom(next) {
  unsub(); room=next; state=null;
  if (!room) { values = localValues; render(); return; }
  unsub = room.on("state", snapshot => { state=snapshot; values=snapshot.values; render(); });
  render();
}});
render();
drawHarbour($("bay"), () => ({
  leg:legNumber(), angle:$("bearing").selectedIndex, lit:legNumber()<0 || Boolean(values["signal_"+legNumber()])
}));
