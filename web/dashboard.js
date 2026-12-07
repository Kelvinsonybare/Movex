/* Movex demo dashboard. Uses helpers from app.js. Data lives only in this browser (localStorage). */
const AREAS = ["Ajah", "Apapa", "Gbagada", "Ikeja", "Ikeja GRA", "Ikoyi", "Ikorodu", "Lekki Phase 1", "Magodo", "Maryland", "Ogba", "Surulere", "Victoria Island", "Yaba"];
const TABS = { overview: "Overview", shipments: "Shipments", new: "New delivery" };
let filter = "all";

const all = () => [...loadMine(), ...SAMPLE.map((s) => ({ ...s, sample: true }))];
const isActive = (s) => !s.cancelled && s.step < 3;
const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function legs(s) { return `<span class="mini-legs" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${!s.cancelled && i <= s.step ? (s.step === 3 ? "go" : "on") : ""}"></i>`).join("")}</span>`; }

function renderOverview() {
  const list = all();
  const k = [["Active", list.filter(isActive).length, true], ["Delivered", list.filter((s) => s.step === 3 && !s.cancelled).length], ["Awaiting pickup", list.filter((s) => s.step === 0 && !s.cancelled).length], ["All shipments", list.length]];
  $("#kpis").innerHTML = k.map(([l, v, hi]) => `<div class="kpi ${hi ? "hi" : ""}"><span>${l}</span><b>${v}</b></div>`).join("");
  const act = list.filter(isActive);
  $("#activeList").innerHTML = act.length ? act.map((s) => `<button class="ship" data-ref="${esc(s.ref)}"><span class="id">${esc(s.ref)}</span><span><b>${esc(s.from)} → ${esc(s.to)}</b><small>${esc(s.recipient)} · ${esc(s.eta)}</small>${legs(s)}</span><span class="status ${statusClass(s)}">${statusText(s)}</span></button>`).join("") : `<p class="empty-note">Nothing on the move. Book a delivery to get started.</p>`;
}

function renderTable() {
  const q = $("#q").value.trim().toLowerCase();
  const rows = all().filter((s) => (filter === "all" || (filter === "active" && isActive(s)) || (filter === "cancelled" && s.cancelled) || (filter === "3" && s.step === 3 && !s.cancelled)) && (!q || [s.ref, s.from, s.to, s.recipient].join(" ").toLowerCase().includes(q)));
  $("#rows").innerHTML = rows.map((s) => `<tr><td>${esc(s.ref)}</td><td>${esc(s.from)} → ${esc(s.to)}</td><td>${esc(s.recipient)}</td><td>${esc(s.size)}</td><td><span class="status ${statusClass(s)}">${statusText(s)}</span></td><td><button data-ref="${esc(s.ref)}" aria-label="Open ${esc(s.ref)}">Open</button></td></tr>`).join("");
  $("#noRows").hidden = rows.length > 0;
}

function render() { renderOverview(); renderTable(); }

function showTab(name) {
  if (!TABS[name]) name = "overview";
  Object.keys(TABS).forEach((t) => ($("#tab-" + t).hidden = t !== name));
  $$(".side-nav a").forEach((a) => (a.dataset.tab === name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  $("#pageTitle").textContent = TABS[name];
  document.title = TABS[name] + " · Movex";
}
window.addEventListener("hashchange", () => showTab(location.hash.slice(1)));

/* Detail dialog */
function openDetail(ref) {
  const s = all().find((x) => x.ref === ref); if (!s) return;
  const mine = !s.sample;
  $("#detailBody").innerHTML = `<span class="kicker">${s.sample ? "Sample shipment" : "Your shipment"}</span><h2 id="dTitle">${esc(s.ref)}</h2>
    <span class="status ${statusClass(s)}">${statusText(s)}</span>
    <dl class="sum"><dt>Route</dt><dd>${esc(s.from)} → ${esc(s.to)}</dd><dt>Recipient</dt><dd>${esc(s.recipient)}</dd><dt>Parcel</dt><dd>${esc(s.size)}</dd><dt>When</dt><dd>${esc(s.eta)}</dd></dl>
    ${timelineHTML(s)}
    <div class="actions">${mine && !s.cancelled && s.step === 0 ? `<button class="btn ghost sm" data-cancel="${esc(s.ref)}">Cancel booking</button>` : ""}${mine && !s.cancelled && s.step < 3 ? `<button class="btn sm" data-advance="${esc(s.ref)}">Move to next step (demo)</button>` : ""}<a class="btn yellow sm" href="track.html?id=${encodeURIComponent(s.ref)}">Open tracking page</a></div>`;
  const d = $("#detail"); if (!d.open) d.showModal();
}
function update(ref, fn) { const list = loadMine(); const s = list.find((x) => x.ref === ref); if (!s) return; fn(s); saveMine(list); render(); openDetail(ref); }
document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-ref]"); if (open) return openDetail(open.dataset.ref);
  const adv = e.target.closest("[data-advance]"); if (adv) return update(adv.dataset.advance, (s) => { s.step = Math.min(3, s.step + 1); s.times[s.step] = now(); s.eta = s.step === 3 ? "Delivered " + now() : s.eta; toast(`${s.ref}: ${STEPS[s.step]}`); });
  const can = e.target.closest("[data-cancel]"); if (can) return update(can.dataset.cancel, (s) => { s.cancelled = true; s.eta = "Cancelled"; toast(`${s.ref} cancelled.`); });
  const close = e.target.closest("[data-close]"); if (close) close.closest("dialog").close();
  const tl = e.target.closest("[data-tab-link]"); if (tl) { e.preventDefault(); location.hash = tl.dataset.tabLink; }
});
$$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

/* Shipments toolbar */
$("#q").addEventListener("input", renderTable);
$("#filters").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; $$("#filters .chip").forEach((c) => c.setAttribute("aria-pressed", c === b)); renderTable(); });
$("#csv").addEventListener("click", () => {
  const head = ["Tracking ID", "From", "To", "Recipient", "Size", "Status"];
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [head, ...all().map((s) => [s.ref, s.from, s.to, s.recipient, s.size, statusText(s)])].map((r) => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "movex-shipments.csv"; a.click(); URL.revokeObjectURL(a.href);
  toast("Shipments exported.");
});
$("#resetDemo").addEventListener("click", () => { saveMine([]); render(); toast("Demo data cleared."); });

/* Booking */
const form = $("#bookForm");
form.querySelectorAll("select").forEach((sel) => sel.insertAdjacentHTML("beforeend", AREAS.map((a) => `<option>${a}</option>`).join("")));
const dateIn = form.elements.date; const today = new Date(); const iso = (d) => d.toISOString().slice(0, 10);
dateIn.min = iso(today); dateIn.value = iso(today);
form.addEventListener("input", (e) => { e.target.removeAttribute("aria-invalid"); $("#formError").hidden = true; const step = form.elements.recipient.value && form.elements.phone.value ? 3 : form.elements.from.value && form.elements.to.value ? 2 : 1; $$(".steps-bar span").forEach((s, i) => s.classList.toggle("on", i < step)); });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = form.elements; const errs = [];
  ["from", "to", "addr", "recipient", "phone", "date"].forEach((n) => { const ok = f[n].value.trim() !== ""; f[n].toggleAttribute("aria-invalid", !ok); if (!ok) errs.push(n); });
  if (!errs.length && f.from.value === f.to.value) { errs.push("same"); f.to.setAttribute("aria-invalid", "true"); }
  if (!errs.length && f.phone.value.replace(/\D/g, "").length < 10) { errs.push("phone"); f.phone.setAttribute("aria-invalid", "true"); }
  if (errs.length) {
    const msg = errs.includes("same") ? "Pickup and drop-off can't be the same area." : errs.includes("phone") && errs.length === 1 ? "Enter a phone number with at least 10 digits." : "Please fill in the highlighted fields.";
    const box = $("#formError"); box.textContent = msg; box.hidden = false; form.querySelector("[aria-invalid]")?.focus(); return;
  }
  const d = new Date(f.date.value + "T00:00");
  const s = { from: f.from.value, to: f.to.value, recipient: f.recipient.value.trim(), size: f.size.value, when: d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) };
  $("#confirmBody").innerHTML = `<span class="kicker">Check the details</span><h2 id="cTitle">Ready to move?</h2>
    <dl class="sum"><dt>From</dt><dd>${esc(s.from)}</dd><dt>To</dt><dd>${esc(s.to)}</dd><dt>Recipient</dt><dd>${esc(s.recipient)}</dd><dt>Parcel</dt><dd>${esc(s.size)}</dd><dt>Pickup</dt><dd>${esc(s.when)}</dd></dl>
    <p class="muted" style="font-size:14px">This is a demo: no rider will be sent and nothing is charged.</p>
    <div class="actions"><button class="btn ghost sm" data-close>Edit</button><button class="btn sm" id="doBook">Book it</button></div>`;
  $("#confirm").showModal();
  $("#doBook").onclick = () => {
    const ref = "MX-" + String(Math.floor(3400 + Math.random() * 6500));
    const list = loadMine(); list.unshift({ ref, from: s.from, to: s.to, recipient: s.recipient, size: s.size, step: 0, eta: "Pickup " + s.when, times: [now()] });
    const saved = saveMine(list); render(); form.reset(); dateIn.value = iso(today);
    $("#confirmBody").innerHTML = `<div class="booked"><div class="tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l5 5 9-10"/></svg></div><h2 id="cTitle" style="margin-right:0">Booked. It's on the list.</h2><p class="muted">Your tracking ID</p><span class="ref">${ref}</span>${saved ? "" : `<p class="muted">This browser won't keep it after you close the page.</p>`}
      <div class="actions" style="justify-content:center"><a class="btn ghost sm" href="track.html?id=${ref}">Track it</a><button class="btn sm" data-close data-tab-link="shipments">See all shipments</button></div></div>`;
    if (!reduced) $("#confirmBody .tick").animate([{ transform: "scale(.6) rotate(-8deg)", opacity: 0 }, { transform: "scale(1.06)", opacity: 1, offset: .6 }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.9,.3,1)" });
  };
});

render();
showTab(location.hash.slice(1));
