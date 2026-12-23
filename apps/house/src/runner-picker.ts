import {
  defaultStyle,
  kits,
  runners,
  type RunnerStyle,
} from "./runner-styles.js";
import type { createPreview } from "./sector-sprint-world.js";

// A wardrobe choice lasts for this tab, outside the House save and Gallery.
export let selectedRunner = defaultStyle;

export function runnerButton() {
  const { person, kit } = selectedRunner;
  return `<button type="button" data-dress aria-haspopup="dialog" aria-label="Choose runner, ${runners[person].name}, ${kits[kit].name}">
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path fill="${kits[kit].top}" d="m3 5 6-3q3 4 6 0l6 3 2 6-5 2v9H6v-9l-5-2z"/><path fill="${kits[kit].pack}" d="m12 8 4 4-4 4-4-4z"/></svg>Runner · ${runners[person].name}</button>`;
}

export function openRunner(button: HTMLButtonElement) {
  const d = document.createElement("dialog");
  d.className = "run-dressing";
  d.setAttribute("aria-labelledby", "runner-title");
  const draft = { ...selectedRunner };
  d.innerHTML = `<form method="dialog">
  <header><h2 id="runner-title">Choose your runner</h2><button type="button" data-close aria-label="Cancel">×</button></header>
  <div class="runner-options">
    <div class="runner-portrait">
      <canvas width="420" height="520" aria-hidden="true"></canvas>
      <button type="button" data-rotate hidden>Back view</button>
    </div>
    <div class="runner-outfit">
      <fieldset><legend>Three generations</legend>
        ${Object.entries(runners)
          .map(
            ([id, p]) =>
              `<label><input type="radio" name="person" value="${id}" ${id === draft.person ? "checked" : ""}><span>${p.name}<small>${p.age} · ${p.place}</small></span></label>`,
          )
          .join("")}
      </fieldset>
      <fieldset class="runner-kits"><legend>Colours · <span data-kit></span></legend>
        ${Object.entries(kits)
          .map(
            ([id, k]) =>
              `<label title="${k.name}"><input type="radio" name="kit" aria-label="${k.name}" value="${id}" ${id === draft.kit ? "checked" : ""}><i style="background:linear-gradient(125deg,${k.top} 52%,${k.scarf} 52% 70%,${k.pack} 70%)"></i></label>`,
          )
          .join("")}
      </fieldset>
    </div>
  </div>
  <p data-bio aria-live="polite"></p>
  <button data-apply value="apply"></button></form>`;
  button.closest(".run-cover,.runner-story")!.append(d);
  const canvas = d.querySelector("canvas")!,
    rotate = d.querySelector<HTMLButtonElement>("[data-rotate]")!;
  let preview: ReturnType<typeof createPreview> | undefined,
    back = false;
  function update() {
    const person = runners[draft.person];
    d.querySelector("[data-bio]")!.textContent = person.story;
    d.querySelector("[data-kit]")!.textContent = kits[draft.kit].name;
    d.querySelector("[data-apply]")!.textContent = "Run as " + person.name;
    preview?.draw(draft, back);
  }
  d.querySelector("form")!.onchange = (e) => {
    const field = e.target as HTMLInputElement;
    if (field.name === "person")
      draft.person = field.value as RunnerStyle["person"];
    if (field.name === "kit") draft.kit = field.value as RunnerStyle["kit"];
    update();
  };
  rotate.onclick = () => {
    back = !back;
    rotate.textContent = back ? "Front view" : "Back view";
    preview?.draw(draft, back);
  };
  const close = () => d.close();
  d.querySelector<HTMLButtonElement>("[data-close]")!.onclick = close;
  window.addEventListener("hashchange", close, { once: true });
  d.onclose = () => {
    window.removeEventListener("hashchange", close);
    preview?.dispose();
    d.remove();
    if (d.returnValue === "apply") {
      selectedRunner = draft;
      const container = button.parentElement!;
      button.outerHTML = runnerButton();
      container
        .querySelector<HTMLButtonElement>("[data-dress]")
        ?.focus({ preventScroll: true });
      const name = container.querySelector("[data-name]");
      if (name) name.textContent = runners[draft.person].name;
    }
  };
  d.showModal();
  update();
  void import("./sector-sprint-world.js")
    .then(({ createPreview }) => {
      if (!d.open || !d.isConnected) return;
      preview = createPreview(canvas);
      preview.draw(draft, back);
      rotate.hidden = false;
    })
    .catch(() => {
      canvas.parentElement!.hidden = true;
      d.classList.add("without-preview");
    });
}
