// صيدليتي — الموقع التسويقي saydaliti.site. The content is plain HTML (search engines read it); this script only:
// fills the form choices, sends the trial request to the Edge Function `lead`, prepares the WhatsApp links with a
// ready message, shows a tidy frame where a feature picture is not there yet, runs the feature tabs (WAI-ARIA, keyboard)
// puts the texts / prices / videos published from the developer app over the built-in ones (site-content.ts)
// (until the answer comes, the two video frames show only the logo: a replaced video never flashes)
// and turns the top bar white once the hero has scrolled away. Without JavaScript every feature panel is simply shown.
import "./styles.css";
import { DEV_APP_ORIGIN, FUNCTIONS_URL, MEDIA_URL, SALES_PHONE, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { BRANCH_CHOICES, GOVERNORATES, toWaDigits, validateLead, whatsappLink } from "./lead-rules";
import { applyContent, PREVIEW_CONTENT, PREVIEW_READY, readContent, SLOT_IDS, VIDEO_SLOTS, type SiteContent } from "./site-content";

let WA = toWaDigits(SALES_PHONE);

/** an Arabic message written by the `lead` function — the only error text shown as is (never a browser's English) */
class ServerMessage extends Error {}
const HELLO = "أهلاً، عايز أعرف تفاصيل برنامج صيدليتي وأطلب تجربة.";
/** the button of «بياناتك تيجي معاك»: the pharmacist only adds the name of the program they use now */
const MOVE = "أهلاً، عايز أنقل بيانات الصيدلية على برنامج صيدليتي. برنامجي الحالي اسمه: ";

/** the launch offer at the top of the page */
const OFFER = "أهلاً، عايز أحجز مكان في عرض أول 10 صيدليات (أول سنة مجانًا). اسم الصيدلية: ";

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
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[data-wa]")) a.href = whatsappLink(WA, a.dataset.wa === "move" ? MOVE : a.dataset.wa === "offer" ? OFFER : HELLO);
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
  showVideos(content);
  pricesReady();
  if (content.text["contact.wa"]) {
    WA = toWaDigits(content.text["contact.wa"]);
    setWhatsappLinks();
  }
}

const videoOf = (slot: (typeof SLOT_IDS)[number]) => document.querySelector<HTMLVideoElement>(VIDEO_SLOTS[slot].box);

/**
 * The page's HTML names its own videos in data-src / data-poster only, so nothing is drawn before we know which video
 * is live: the uploaded one (put by applyContent) or, when nothing was uploaded for this place, the page's own.
 */
function showVideos(content: SiteContent): void {
  for (const slot of SLOT_IDS) {
    const el = videoOf(slot);
    if (!el || el.paused === false) continue;
    if (!content.video[slot]) {
      const source = document.createElement("source");
      source.src = el.dataset.src!;
      source.type = "video/mp4";
      el.poster = el.dataset.poster!;
      el.replaceChildren(source);
      el.load();
    }
    el.controls = true;
    // the logo stays until the picture is here, so there is no empty frame in between
    const uncover = () => el.removeAttribute("data-wait");
    const picture = new Image();
    picture.onload = picture.onerror = uncover;
    picture.src = el.poster;
    window.setTimeout(uncover, 6000);
  }
}

/** prices wait (their place is kept) while the answer is on its way, for 4 seconds at most; the text stays in the HTML */
const pricesReady = () => document.documentElement.classList.remove("prices-wait");

const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

async function askPublished(ms: number): Promise<unknown> {
  const stop = new AbortController(); // not AbortSignal.timeout: iPhones before iOS 16 don't have it
  const timer = window.setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/saydaliti_site_content`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      credentials: "omit",
      cache: "no-store",
      signal: stop.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

/** what was published from the developer app: three tries, each more patient (a slow line is not a failure) */
async function loadPublished(): Promise<{ content: unknown } | null> {
  for (const [wait, ms] of [[0, 10000], [1000, 15000], [3000, 25000]]) {
    try {
      if (wait) await pause(wait);
      return { content: await askPublished(ms) };
    } catch {
      // next try
    }
  }
  return null;
}

/** No answer → the built-in texts stay (they are complete on their own). A video may have been replaced, so its frame
 *  says so and offers another try instead of showing one that may be old. */
async function showPublished(request: ReturnType<typeof loadPublished>): Promise<void> {
  window.setTimeout(pricesReady, 4000);
  const got = await request;
  if (got) return show(got.content);
  pricesReady();
  const boxes = SLOT_IDS.flatMap((slot) => {
    const el = videoOf(slot);
    if (!el) return [];
    const box = document.createElement("p");
    box.className = "video-fail";
    box.setAttribute("role", "status");
    const again = document.createElement("button");
    again.type = "button";
    again.className = "btn outline";
    again.textContent = "جرّب تاني";
    again.addEventListener("click", () => {
      for (const b of boxes) b.remove();
      void showPublished(loadPublished());
    });
    box.append("الفيديو ما فتحش. اتأكد من النت.", again);
    el.after(box);
    return [box];
  });
}

/** inside the developer app: show the draft it sends (from that one address only), nothing is saved here */
function showPreview(): void {
  window.addEventListener("message", (e) => {
    if (e.origin !== DEV_APP_ORIGIN || e.source !== window.parent || !e.data || e.data.type !== PREVIEW_CONTENT) return;
    show(e.data.content);
    if (typeof e.data.at === "string" && /^[#.][a-z]+$/.test(e.data.at)) document.querySelector(e.data.at)?.scrollIntoView();
  });
  pricesReady();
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
  else void showPublished(published!);
}

const published = inPreview ? null : loadPublished();
document.documentElement.classList.add("prices-wait");
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
