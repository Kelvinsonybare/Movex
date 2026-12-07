/* Movex demo site. Sample data only: no real courier, payment or GPS is connected. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const STEPS = ["Booked", "Picked up", "On the move", "Delivered"];
const SAMPLE = [
  { ref: "MX-1042", from: "Yaba", to: "Lekki Phase 1", recipient: "Tolu A.", size: "Medium", step: 2, eta: "Today, 4:30 pm", times: ["9:12 am", "10:05 am", "11:40 am"] },
  { ref: "MX-2088", from: "Ikeja GRA", to: "Surulere", recipient: "Chidi O.", size: "Small", step: 3, eta: "Delivered 2:18 pm", times: ["8:30 am", "9:15 am", "12:02 pm", "2:18 pm"] },
  { ref: "MX-3301", from: "Victoria Island", to: "Ikoyi", recipient: "Amaka E.", size: "Large", step: 0, eta: "Pickup tomorrow, 10 am", times: ["4:47 pm"] },
];
const STORE = "movex-demo-shipments";
function loadMine() { try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; } }
function saveMine(list) { try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch { return false; } }
const findShipment = (ref) => [...loadMine(), ...SAMPLE].find((s) => s.ref.toUpperCase() === ref.trim().toUpperCase());
const statusClass = (s) => (s.cancelled ? "cancelled" : s.step === 3 ? "delivered" : s.step === 0 ? "booked" : "");
const statusText = (s) => (s.cancelled ? "Cancelled" : STEPS[s.step]);

function timelineHTML(s) {
  return `<ol class="timeline">${STEPS.map((label, i) => {
    const done = !s.cancelled && i <= s.step;
    const sub = ["Booking received", "Rider collected the parcel", "On the road to " + esc(s.to), "Handed to " + esc(s.recipient)][i];
    return `<li class="${done ? (i === 3 ? "done go" : "done") : ""}"><div><b>${label}</b><span>${sub}</span></div><time>${done && s.times[i] ? s.times[i] : ""}</time></li>`;
  }).join("")}</ol>`;
}

function renderResult(box, ref) {
  const s = findShipment(ref);
  if (!s) {
    box.innerHTML = `<div class="empty"><p><b>No delivery found for ${esc(ref.toUpperCase()) || "that ID"}.</b><br>Check the ID, or try a demo: MX-1042.</p></div>`;
    return;
  }
  box.innerHTML = `<div class="ticket-head"><div><small>Tracking ID</small><b>${esc(s.ref)}</b></div><span class="status ${statusClass(s)}">${statusText(s)}</span></div>
    <p class="muted" style="margin-top:10px">${esc(s.from)} → ${esc(s.to)} · ${esc(s.size)} parcel · ${esc(s.eta)}</p>${timelineHTML(s)}`;
  if (!reduced) box.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "cubic-bezier(.2,.9,.3,1)" });
}

let toastTimer;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

// Mobile menu
const menuBtn = $(".menu-btn");
if (menuBtn) menuBtn.addEventListener("click", () => {
  const nav = $(".nav"); const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});

// Tracking forms (home and track page)
$$("[data-track-form]").forEach((form) => {
  const box = $(form.dataset.trackForm);
  form.addEventListener("submit", (e) => { e.preventDefault(); const v = form.querySelector("input").value; if (!v.trim()) return form.querySelector("input").focus(); renderResult(box, v); history.replaceState(null, "", "?id=" + encodeURIComponent(v.trim().toUpperCase()) + location.hash); });
  $$("[data-demo-id]", form.parentElement).forEach((b) => b.addEventListener("click", () => { form.querySelector("input").value = b.dataset.demoId; form.requestSubmit(); }));
  const q = new URLSearchParams(location.search).get("id");
  if (q) { form.querySelector("input").value = q; renderResult(box, q); }
});

// Reveal on scroll
if (!reduced && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$(".rise").forEach((el) => io.observe(el));
} else $$(".rise").forEach((el) => el.classList.add("in"));

// Hero van: drives along the route once (SVG animateMotion), then rests. Reduced motion: parked in place.
const vanMotion = $("#heroVan animateMotion");
if (vanMotion && reduced) { vanMotion.setAttribute("keyPoints", "0.58;0.58;0.58"); }
