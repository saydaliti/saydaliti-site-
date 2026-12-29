// صيدليتي — صفحة فيديوهات الشرح. No server: the «شوفته» marks stay in this browser on this device.
import "./learn.css";
import { GROUPS, LESSONS, readSeen, startLesson, timeText, type Lesson } from "./lessons";

const KEY = "saydaliti.learn.seen.v1";
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const video = $<HTMLVideoElement>("video");

const load = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // private window: the marks last until the page is closed
  }
};
const seen = readSeen(load());
let now: Lesson = startLesson(location.hash, seen);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function mark(id: string, on: boolean): void {
  if (seen.has(id) === on) return;
  if (on) seen.add(id);
  else seen.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen]));
  } catch {
    // nothing to keep it in
  }
  paint();
}

function paint(): void {
  const n = seen.size;
  const all = LESSONS.length;
  $("count").textContent = n === all ? "شفت كل الفيديوهات، بالتوفيق" : `شفت ${n} من ${all}`;
  $<HTMLProgressElement>("bar").value = n;
  for (const l of LESSONS) {
    const row = $(`row-${l.id}`);
    const on = seen.has(l.id);
    row.classList.toggle("seen", on);
    row.classList.toggle("now", l.id === now.id);
    const open = row.querySelector<HTMLButtonElement>(".open")!;
    if (l.id === now.id) open.setAttribute("aria-current", "true");
    else open.removeAttribute("aria-current");
    const check = row.querySelector<HTMLButtonElement>(".check")!;
    check.setAttribute("aria-pressed", String(on));
    check.title = on ? "شيل العلامة" : "علّم إنك شوفته";
  }
  const done = seen.has(now.id);
  $("mark").textContent = done ? "شوفته ✓" : "علّم إنك شوفته";
  $("mark").setAttribute("aria-pressed", String(done));
  const i = LESSONS.indexOf(now);
  $<HTMLButtonElement>("prev").disabled = i === 0;
  $<HTMLButtonElement>("next").disabled = i === all - 1;
}

function open(l: Lesson, play: boolean): void {
  now = l;
  $("title").textContent = `${LESSONS.indexOf(l)}. ${l.title}`;
  $("text").textContent = l.text;
  $("fail").hidden = true;
  $("after").hidden = true;
  video.poster = `./v/${l.id}.jpg`;
  video.src = `./v/${l.id}.mp4`;
  if (play) {
    history.replaceState(null, "", `#${l.id}`);
    $("player").scrollIntoView({ block: "start" });
    void video.play().catch(() => undefined); // the browser may want a press on the video itself
  }
  paint();
}

const step = (d: number): void => {
  const l = LESSONS[LESSONS.indexOf(now) + d];
  if (l) open(l, true);
};

// the list
let number = 0;
for (const g of GROUPS) {
  const box = el("section", "group");
  box.append(el("h2", "", g.name));
  const list = el("ul");
  for (const l of g.lessons) {
    const row = el("li", "row");
    row.id = `row-${l.id}`;
    const b = el("button", "open");
    b.type = "button";
    const words = el("span", "words");
    words.append(el("strong", "", l.title), el("small", "", l.text));
    b.append(el("span", "num", String(number++)), words, el("span", "time", timeText(l.seconds)));
    b.addEventListener("click", () => open(l, true));
    const c = el("button", "check", "✓");
    c.type = "button";
    c.setAttribute("aria-label", `شوفت «${l.title}»`);
    c.addEventListener("click", () => mark(l.id, !seen.has(l.id)));
    row.append(b, c);
    list.append(row);
  }
  box.append(list);
  $("list").append(box);
}

$<HTMLProgressElement>("bar").max = LESSONS.length;
$("prev").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("mark").addEventListener("click", () => mark(now.id, !seen.has(now.id)));
$("go").addEventListener("click", () => step(1));
// seen = reached the last seconds (the end card), so skipping the end card still counts
video.addEventListener("timeupdate", () => {
  if (video.duration > 0 && video.currentTime >= video.duration - 4) mark(now.id, true);
});
video.addEventListener("ended", () => {
  mark(now.id, true);
  const l = LESSONS[LESSONS.indexOf(now) + 1];
  if (!l) return;
  $("go").textContent = `الفيديو اللي بعده: ${l.title}`;
  $("after").hidden = false;
});
video.addEventListener("play", () => {
  $("after").hidden = true;
});
video.addEventListener("error", () => {
  $("fail").hidden = false;
});
window.addEventListener("hashchange", () => {
  const l = LESSONS.find((x) => `#${x.id}` === location.hash);
  if (l && l !== now) open(l, false);
});

open(now, false);
