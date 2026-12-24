// صيدليتي — الموقع التسويقي saydaliti.site. The content is plain HTML (search engines read it); this script only:
// fills the form choices, sends the trial request to the Edge Function `lead`, prepares the WhatsApp links with a
// ready message, shows a tidy frame where a feature picture is not there yet, runs the feature tabs (WAI-ARIA, keyboard)
// puts the texts / prices / videos published from the developer app over the built-in ones (site-content.ts)
// and turns the top bar white once the hero has scrolled away. Without JavaScript every feature panel is simply shown.
import "./styles.css";
import { DEV_APP_ORIGIN, FUNCTIONS_URL, MEDIA_URL, SALES_PHONE, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { BRANCH_CHOICES, GOVERNORATES, toWaDigits, validateLead, whatsappLink } from "./lead-rules";
import { applyContent, PREVIEW_CONTENT, PREVIEW_READY, readContent } from "./site-content";

let WA = toWaDigits(SALES_PHONE);

/** an Arabic message written by the `lead` function — the only error text shown as is (never a browser's English) */
class ServerMessage extends Error {}
const HELLO = "أهلاً، عايز أعرف تفاصيل برنامج صيدليتي وأطلب تجربة.";
/** the button of «بياناتك تيجي معاك»: the pharmacist only adds the name of the program they use now */
const MOVE = "أهلاً، عايز أنقل بيانات الصيدلية على برنامج صيدليتي. برنامجي الحالي اسمه: ";

export function trialMessage(f: { pharmacyName?: string; contactName?: string; phone?: string; governorate?: string; branches?: string }): string {
  const lines = ["أهلاً، عايز أطلب تجربة برنامج صيدليتي."];
  if (f.pharmacyName) lines.push(`الصيدلية: ${f.pharmacyName}`);
  if (f.contactName) lines.push(`الاسم: ${f.contactName}`);
  if (f.phone) lines.push(`الموبايل: ${f.phone}`);
  if (f.governorate) lines.push(`المحافظة: ${f.governorate}`);
  if (f.branches) lines.push(`الفروع: ${f.branches}`);
  return lines.join("\n");
}

function setWhatsappLinks(): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[data-wa]")) a.href = whatsappLink(WA, a.dataset.wa === "move" ? MOVE : HELLO);
}

/** a feature picture that is missing → a calm frame with its caption (never a broken-image icon) */
function guardShots(): void {
  for (const img of document.querySelectorAll<HTMLImageElement>("img[data-shot]")) {
    const fallback = () => {
      const box = document.createElement("div");
      box.className = "shot-missing";
      box.textContent = img.alt || "صيدليتي";
      img.replaceWith(box);
    };
    if (img.complete && img.naturalWidth === 0) fallback();
    else img.addEventListener("error", fallback, { once: true });
  }
}

function fillChoices(form: HTMLFormElement): void {
  const gov = form.elements.namedItem("governorate") as HTMLSelectElement;
  for (const g of GOVERNORATES) gov.add(new Option(g, g));
  gov.add(new Option("أخرى", "أخرى"));
  const br = form.elements.namedItem("branches") as HTMLSelectElement;
  for (const b of BRANCH_CHOICES) br.add(new Option(b, b));
}

function values(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new FormData(form).entries()) out[k] = String(v);
  return out;
}

/** one request at a time (Enter pressed again while the first is on its way sends nothing more) */
let sending = false;

async function submit(form: HTMLFormElement): Promise<void> {
  if (sending) return;
  if (inPreview) return; // the developer app's preview sends nothing
  const msg = form.querySelector<HTMLElement>(".form-msg")!;
  const btn = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const v = values(form);
  const check = validateLead(v);
  for (const el of form.querySelectorAll(".invalid")) el.classList.remove("invalid");
  if (!check.ok && !("bot" in check)) {
    msg.className = "form-msg error";
    msg.textContent = check.error;
    const bad = form.elements.namedItem(check.field) as HTMLInputElement | null;
    bad?.classList.add("invalid");
    bad?.focus();
    return;
  }
  sending = true;
  btn.disabled = true;
  btn.textContent = "بيتبعت…";
  msg.className = "form-msg";
  msg.textContent = "";
  try {
    const res = await fetch(`${FUNCTIONS_URL}/lead`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(v),
      credentials: "omit",
      cache: "no-store",
    });
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      // not JSON
    }
    if (!res.ok || !data || data.ok !== true) throw new ServerMessage(data && typeof data.error === "string" ? data.error : "");
    form.reset();
    msg.className = "form-msg ok";
    msg.textContent = "وصلنا طلبك ✓ هنكلمك قريب على رقمك. لو مستعجل كلّمنا واتساب.";
    btn.textContent = "اتبعت ✓";
  } catch (e) {
    // the request did not reach us: the same details go by WhatsApp instead (nothing is lost)
    const reason = e instanceof ServerMessage && e.message ? e.message : "مقدرناش نبعت الطلب دلوقتي.";
    msg.className = "form-msg error";
    msg.textContent = `${reason} `;
    const a = document.createElement("a");
    a.href = whatsappLink(WA, trialMessage(v));
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "ابعت نفس البيانات واتساب";
    msg.append(a);
    btn.disabled = false;
    btn.textContent = "اطلب التجربة";
  } finally {
    sending = false;
  }
}

/** WAI-ARIA tabs: click, ←/→ (RTL-aware), Home/End. Only the chosen panel is shown; the others keep their text in the page. */
export function setupTabs(root: HTMLElement | null): void {
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls") || ""));
  if (!tabs.length || panels.some((p) => !p)) return; // markup incomplete: leave every panel visible
  const select = (i: number, focus: boolean) => {
    tabs.forEach((t, j) => {
      const on = j === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      panels[j]!.hidden = !on;
    });
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(i, false));
    t.addEventListener("keydown", (e) => {
      const rtl = getComputedStyle(root).direction === "rtl";
      const next = (d: number) => (i + d + tabs.length) % tabs.length;
      let to = -1;
      if (e.key === "ArrowLeft") to = next(rtl ? 1 : -1);
      else if (e.key === "ArrowRight") to = next(rtl ? -1 : 1);
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = tabs.length - 1;
      if (to >= 0) {
        e.preventDefault();
        select(to, true);
      }
    });
  });
  const first = Math.max(0, tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"));
  select(first, false);
  root.classList.add("ready");
}

/** the top bar is dark over the green hero and turns white once the hero has scrolled away */
function setupNav(): void {
  const nav = document.getElementById("nav");
  const hero = document.querySelector(".hero");
  if (!nav || !hero || typeof IntersectionObserver === "undefined") return;
  const io = new IntersectionObserver(
    ([entry]) => nav.classList.toggle("scrolled", !entry.isIntersecting),
    { rootMargin: `-${nav.offsetHeight || 64}px 0px 0px 0px` }
  );
  io.observe(hero);
}

const inPreview = window.parent !== window && new URLSearchParams(location.search).has("preview");

function show(raw: unknown): void {
  const content = readContent(raw);
  applyContent(document, content, MEDIA_URL);
  if (content.text["contact.wa"]) {
    WA = toWaDigits(content.text["contact.wa"]);
    setWhatsappLinks();
  }
}

/** what was published from the developer app. No answer, no net, an old browser → the page stays as it is. */
async function showPublished(): Promise<void> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/saydaliti_site_content`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) show(await res.json());
  } catch {
    // the built-in texts are complete on their own
  }
}

/** inside the developer app: show the draft it sends (from that one address only), nothing is saved here */
function showPreview(): void {
  window.addEventListener("message", (e) => {
    if (e.origin !== DEV_APP_ORIGIN || e.source !== window.parent || !e.data || e.data.type !== PREVIEW_CONTENT) return;
    show(e.data.content);
    if (typeof e.data.at === "string" && /^[#.][a-z]+$/.test(e.data.at)) document.querySelector(e.data.at)?.scrollIntoView();
  });
  window.parent.postMessage({ type: PREVIEW_READY }, DEV_APP_ORIGIN);
}

function start(): void {
  setWhatsappLinks();
  guardShots();
  setupTabs(document.getElementById("feature-tabs"));
  setupNav();
  const form = document.getElementById("lead-form") as HTMLFormElement | null;
  if (form) {
    fillChoices(form);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      void submit(form);
    });
  }
  if (inPreview) showPreview();
  else void showPublished();
}

start();
