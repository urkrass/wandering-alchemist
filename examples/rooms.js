import { Classroom } from "../sdk/v1/classroom.js";

// One shared lobby keeps the example games focused on their own mechanics.
export function setupRooms({game, template, mount, onRoom}) {
  mount.innerHTML = `<form class="room-form">
    <fieldset><legend>Play with classmates</legend>
      <div><label>Class key <input name="access" type="password" autocomplete="off" maxlength="128"></label>
      <button value="create">Open a room</button></div>
      <div><label>Invitation <input name="invite" autocomplete="off" autocapitalize="characters" placeholder="6 characters" maxlength="6"></label>
      <button name="join" value="join">Join room</button></div>
    </fieldset></form>
    <div class="connected" hidden><span class="room-identity"></span> <button class="leave">Leave room</button></div>
    <output class="connection-message" role="status"></output>`;
  const form = mount.querySelector("form");
  const active = mount.querySelector(".connected");
  const notice = mount.querySelector("output");
  const identity = mount.querySelector(".room-identity");
  let session, school, changeUnsub, stateUnsub, noticeUnsub;
  function offline(message) {
    changeUnsub?.(); stateUnsub?.(); noticeUnsub?.();
    session = null;
    form.hidden = false;
    active.hidden = true;
    notice.textContent = message;
    onRoom(null);
  }
  function attach(next) {
    session = next;
    form.hidden = true;
    form.reset();
    active.hidden = false;
    noticeUnsub = next.on("notice", ({message}) => { notice.textContent = message; });
    stateUnsub = next.on("state", state => {
      const me = state.players[next.id];
      const count = Object.values(state.players).filter(p => p.connected).length;
      identity.textContent = "Room " + next.code + " · " + (me?.alias || "Connecting") + " · " + count + "/4";
    });
    changeUnsub = next.on("status", (status, reason) => {
      if (status === "closed" || status === "disconnected") offline(reason);
      else notice.textContent = status === "reconnecting" ? reason : "Room connected.";
    });
    onRoom(next);
  }
  function connection() {
    if (!school) {
      const endpoint = window.ALCHEMIST_CONFIG?.endpoint;
      school = new Classroom({endpoint, game, template});
    }
    return school;
  }
  const buttons = form.querySelectorAll("button");
  const busy = flag => buttons.forEach(button => { button.disabled = flag; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const joining = event.submitter?.value === "join";
    if (!(joining ? form.elements.invite.value : form.elements.access.value).trim()) {
      notice.textContent = joining ? "Enter the host’s invitation." : "Ask your teacher for the class key.";
      return;
    }
    busy(true);
    notice.textContent = "Contacting the school server. The first room can take a minute.";
    try {
      const next = joining ? await connection().join(form.elements.invite.value) : await connection().create(form.elements.access.value);
      attach(next);
    } catch (error) { notice.textContent = error.message; }
    finally { busy(false); }
  });
  mount.querySelector(".leave").addEventListener("click", () => session?.leave());
  // No network is used on load unless this tab contains an existing seat.
  (async () => {
    if (!window.ALCHEMIST_CONFIG?.endpoint) {
      notice.textContent = "Classroom server unconfigured. Practice is available.";
      return;
    }
    busy(true);
    try { const previous = await connection().resume(); if (previous) attach(previous); }
    catch (error) { notice.textContent = error.message; }
    finally { busy(false); }
  })();
}
