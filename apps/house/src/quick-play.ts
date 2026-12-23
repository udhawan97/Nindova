import { GRAND_SALON, type GameId } from "./salon-catalog";
import { quickArt } from "./quick-art";

const invitations = {
  "sector-sprint": "Run through Chandigarh",
  "pattern-court": "Complete the mosaic",
  "stack-architect": "Move the tower",
  "lantern-ledger": "Remember the lights",
  "navakankari": "Find a line of three",
  "mirror-forge": "Turn the compass",
  "aadu-puli-attam": "Plot the tiger’s move",
  "pallanguzhi": "Sow and gather seeds",
} satisfies Record<GameId, string>;

// The public site renders links at build time. The House already owns routing
// and the unfinished-game checks, so it uses the same art with local buttons.
export function quickPlay(housePath?: string): string {
  const heading = housePath ? "quick-title" : "houseTitle";
  const games = (Object.keys(invitations) as GameId[]).map((id) => {
    const { title } = GRAND_SALON.game(id);
    const art = `<span class="quick-picture">${quickArt(id)}</span>`;
    const label = `<span class="quick-label">
      <span class="quick-name">${id === "sector-sprint" ? "Diamond Run" : title}</span>
      <span class="quick-move">${invitations[id]}</span>
    </span>`;
    const play = `<span class="quick-arrow" aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M5 3 15 9 5 15Z"/></svg></span>`;
    const attributes = `class="quick-game" data-quick-game="${id}" aria-label="Play ${title}. ${invitations[id]}"`;
    return housePath
      ? `<a ${attributes} href="${housePath}#game/${id}">${art}${label}${play}</a>`
      : `<button ${attributes} type="button">${art}${label}${play}</button>`;
  });
  return `<section id="quick-play" aria-labelledby="${heading}">
    <div class="quick-heading">
      <h1 id="${heading}" tabindex="-1">Quick play</h1>
      <span class="quick-rule" aria-hidden="true"></span>
      ${housePath ? '<p>Eight games <span aria-hidden="true">·</span> Adults 18+</p>' : `
        <nav aria-label="Explore the House">
          <button class="house-browse" type="button" data-browse-salon>Rooms <span aria-hidden="true">↓</span></button>
          <button type="button" data-route="gallery">Gallery</button>
          <a href="../play/">Night<span class="quick-room"> Room</span></a>
        </nav>`}
    </div>
    <div class="quick-grid">${games.join("")}</div>
  </section>`;
}
