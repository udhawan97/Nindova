import { getClassicStudy, type ClassicChapterView } from "./classic-studies.js";
import type { ActiveGame } from "./house-state.js";
import { PATTERN_PUZZLES, patternConflicts, patternMarkLabel } from "./pattern-court.js";
import {
  GRAND_SALON,
  type ChoiceGameDefinition,
  type ClassicGameDefinition,
  type GameDefinition,
  type MemoryGameDefinition,
  type StackGameDefinition,
} from "./salon-catalog.js";
import type { SalonTableEffect, SalonTableInteraction } from "./salon-table-lifecycle.js";

export type StackMovePresentation = NonNullable<SalonTableEffect["placedDisk"]>;

export function escape(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderSalonBoard(
  active: ActiveGame,
  lastStackMove: StackMovePresentation | null = null,
  competitive = false,
): string {
  const game = GRAND_SALON.game(active.gameId);
  if (game.kind === "runner") return "";
  if (game.id === "pattern-court") return renderPatternCourt(active, competitive);
  if (game.kind === "stack") return renderStack(active, game, lastStackMove);
  if (game.kind === "classic") return renderClassicStudy(active, game);
  return renderChoice(active, game);
}

export function boardAction(target: Element): SalonTableInteraction | null {
  const data = target.closest<HTMLButtonElement>("button:enabled")?.dataset;
  if (!data) return null;
  if (data.answer !== undefined) return { type: "answer", choiceIndex: Number(data.answer) };
  if (data.patternPiece !== undefined) return { type: "pattern-select", pieceIndex: Number(data.patternPiece) };
  if (data.patternCell !== undefined) return { type: "pattern-place", cellIndex: Number(data.patternCell) };
  if (data.patternUndo !== undefined) return { type: "pattern-undo" };
  if (data.patternReset !== undefined) return { type: "pattern-reset" };
  if (data.coverMemory !== undefined) return { type: "memory", covered: true };
  if (data.revealMemory !== undefined) return { type: "memory", covered: false };
  if (data.resetStack !== undefined) return { type: "reset-stack" };
  if (data.peg !== undefined) return { type: "peg", pegIndex: Number(data.peg) };
  return null;
}

function renderChoice(active: ActiveGame, game: ChoiceGameDefinition | MemoryGameDefinition): string {
  const chapter = game.chapters[active.chapter];
  if (!chapter) return "";
  const covered = game.kind === "memory" && active.memoryCovered;
  return `
    <div class="prompt-column">
      <span class="prompt-label">${game.kind === "memory" ? "The procession" : "The inscription"}</span>
      <div role="img" class="inscription inscription-${game.id} ${covered ? "is-covered" : ""}" aria-label="${covered ? "Sequence covered" : escape(chapter.display.replaceAll("\n", ", "))}">
        ${renderChoiceVisual(game, chapter.display, covered)}
      </div>
      ${game.kind === "memory" && !covered ? `<button class="primary-action seal-action" type="button" data-cover-memory>Cover the procession</button>` : ""}
      ${game.kind === "memory" && covered ? `<button class="quiet-action reveal-action" type="button" data-reveal-memory>Show the procession again</button>` : ""}
    </div>
    <div class="answer-column ${game.kind === "memory" && !covered ? "is-waiting" : ""}">
      <p>${escape(chapter.prompt)}</p>
      <div class="answer-list">
        ${chapter.choices.map((choice, index) => `<button type="button" data-answer="${index}" ${game.kind === "memory" && !covered ? "disabled" : ""}><span>${String.fromCharCode(65 + index)}</span>${escape(choice)}</button>`).join("")}
      </div>
    </div>
  `;
}

function renderPatternCourt(active: ActiveGame, competitive: boolean): string {
  if (!active.pattern) return "";
  const pattern = active.pattern;
  const puzzle = PATTERN_PUZZLES[active.chapter] ?? PATTERN_PUZZLES[0];
  const conflicts = new Set(patternConflicts(pattern, active.chapter));
  const fixed = new Set(puzzle.fixed);
  const position = (index: number) => `Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}`;
  const mark = (value: string) => ({ diamond: "◇", sun: "☀", leaf: "❧", arch: "⌒" } as Record<string, string>)[value] ?? "";
  return `<section class="pattern-workbench" aria-labelledby="patternGoal">
    <div class="pattern-brief">
      <p class="prompt-label">Construction rule</p>
      <h2 id="patternGoal">${escape(puzzle.goal)}</h2>
      <p>${escape(puzzle.rule)}</p>
      <div class="pattern-tools">
        <button class="quiet-action" type="button" data-pattern-undo ${pattern.history.length ? "" : "disabled"}>Undo</button>
        <button class="quiet-action" type="button" data-pattern-reset>Reset</button>
        ${competitive ? "" : '<button class="text-action" type="button" data-pattern-assist>Place one for me</button>'}
      </div>
    </div>
    <div class="pattern-construction">
      <div class="pattern-tray" aria-label="Loose inlay pieces">
        <span>Choose a piece</span>
        <div>${pattern.tray.map((value, index) => `<button type="button" data-pattern-piece="${index}" data-mark="${value}" aria-pressed="${pattern.selected === index}" aria-label="${patternMarkLabel(value)} piece${pattern.selected === index ? ", selected" : ""}"><i aria-hidden="true">${mark(value)}</i><small>${patternMarkLabel(value)}</small></button>`).join("")}</div>
        ${pattern.tray.length ? "" : '<p>Every loose piece is on the court. Resolve any glowing conflict.</p>'}
      </div>
      <div class="pattern-court-grid" role="group" aria-label="Nine-cell inlay court">
        ${pattern.board.map((value, index) => fixed.has(index)
          ? `<span role="img" class="pattern-cell is-fixed" data-mark="${value}" aria-label="${position(index)}, fixed ${patternMarkLabel(value!)}"><i aria-hidden="true">${mark(value!)}</i><small>Fixed</small></span>`
          : `<button class="pattern-cell ${value ? "has-piece" : "is-open"} ${conflicts.has(index) ? "is-conflict" : ""}" type="button" data-pattern-cell="${index}" data-mark="${value ?? "open"}" aria-label="${position(index)}, ${value ? `${patternMarkLabel(value)} in changeable cell${conflicts.has(index) ? ", breaks the current rule" : ""}` : "Open changeable cell"}"><i aria-hidden="true">${value ? mark(value) : "+"}</i><small>${value ? "Change" : "Place"}</small></button>`).join("")}
      </div>
    </div>
  </section>`;
}

function renderChoiceVisual(game: GameDefinition, display: string, covered: boolean): string {
  if (game.kind === "memory") {
    if (covered) return `<div class="lantern-veil" aria-hidden="true"><i class="lantern-veil-panel lantern-veil-panel-left"></i><i class="lantern-veil-panel lantern-veil-panel-right"></i><span class="lantern-veil-clasp"><b></b><small>The velvet is drawn.</small><b></b></span></div>`;
    const lanterns = display.split(" · ");
    const numerals = ["I", "II", "III", "IV", "V", "VI", "VII"];
    return `<div class="lantern-instrument" style="--lantern-count:${lanterns.length}" aria-hidden="true">
      <span class="lantern-reading-line"><i></i><b>Read left to right</b><i></i></span>
      <div class="lantern-procession">${lanterns.map((name, index) => `
        <span class="lantern lantern-${name.toLowerCase()}" data-lantern-position="${index + 1}" style="--lantern-index:${index}">
          <b class="lantern-order">${numerals[index]}</b><i class="lantern-body"><em class="lantern-flame"></em></i><small>${escape(name)}</small>
        </span>
      `).join("")}</div>
      <span class="lantern-even-glow"><i></i><b>One fixed procession</b><i></i></span>
    </div>`;
  }
  if (game.id === "mirror-forge") {
    const arrows = display.trim().split(/\s+/);
    return `<div class="mirror-stage" aria-hidden="true"><i class="mirror-ring mirror-ring-outer"></i><i class="mirror-ring mirror-ring-inner"></i><div class="mirror-orbit">${arrows.map((arrow, index) => `<span style="--glyph-index:${index}">${escape(arrow)}</span>`).join("")}</div></div>`;
  }
  const rows = display.split("\n").map((row) => row.trim().split(/\s+/));
  let tokenIndex = 0;
  return `<div class="pattern-matrix" aria-hidden="true">${rows.map((row) => `<div class="pattern-row">${row.map((token) => {
    const index = tokenIndex;
    tokenIndex += 1;
    return `<span class="${token === "?" ? "is-missing" : ""}" style="--glyph-index:${index}">${escape(token)}</span>`;
  }).join("")}</div>`).join("")}</div>`;
}

function renderBoardLines(points: readonly { id: number; x: number; y: number }[], lines: readonly (readonly number[])[]): string {
  const byId = new Map(points.map((point) => [point.id, point]));
  return lines.map((line) => {
    const coordinates = line.map((id) => byId.get(id)).filter((point): point is { id: number; x: number; y: number } => Boolean(point));
    return `<polyline points="${coordinates.map((point) => `${point.x},${point.y}`).join(" ")}" />`;
  }).join("");
}

function renderClassicStudy(active: ActiveGame, game: ClassicGameDefinition): string {
  const study = getClassicStudy(game.classicStudyId);
  const chapter = study.chapters[active.chapter];
  let studyBoard = "";
  if (chapter.board.kind === "navakankari") studyBoard = renderNavakankariStudy(chapter);
  if (chapter.board.kind === "aadu-puli-attam") studyBoard = renderAaduStudy(chapter);
  if (chapter.board.kind === "pallanguzhi") studyBoard = renderPallanguzhiStudy(chapter);
  return `
    <div class="classic-study">
      <div class="classic-study-board">
        <p class="prompt-label">Authored tactical rule study</p>
        ${studyBoard}
      </div>
      <div class="classic-study-copy">
        <p>${escape(chapter.prompt)}</p>
        <p class="study-instruction">Choose one marked destination or starting pit. Every position and outcome is fixed.</p>
        <details class="study-provenance">
          <summary>Source and scope</summary>
          <dl>
            <div><dt>Documented scope</dt><dd>${escape(study.documentedScope)}</dd></div>
            <div><dt>Included</dt><dd>${escape(study.included)}</dd></div>
            <div><dt>Omitted</dt><dd>${escape(study.omitted)}</dd></div>
          </dl>
          <a href="${escape(study.sourceUrl)}" target="_blank" rel="noreferrer">${escape(study.sourceLabel)} <span aria-hidden="true">↗</span></a>
        </details>
      </div>
    </div>
  `;
}

function renderNavakankariStudy(chapter: ClassicChapterView): string {
  if (chapter.board.kind !== "navakankari") return "";
  const board = chapter.board;
  const optionIndex = new Map(chapter.options.map((option) => [option.target, option.index]));
  return `
    <div class="line-board navakankari-board" role="group" aria-label="Navakankari placement study" aria-describedby="classicStudyDescription">
      <p id="classicStudyDescription" class="sr-only classic-study-description">${escape(chapter.description)}</p>
      <svg viewBox="-4 -4 108 108" aria-hidden="true"><g>${renderBoardLines(board.points, board.lines)}</g></svg>
      ${board.points.map((point) => {
        const choice = optionIndex.get(point.id);
        const state = board.own.includes(point.id) ? "own" : board.occupied.includes(point.id) ? "occupied" : "empty";
        if (choice !== undefined) return `<button class="board-point is-option" type="button" data-answer="${choice}" style="--point-x:${point.x}%;--point-y:${point.y}%" aria-label="${escape(chapter.options[choice].description)}"><span>${chapter.options[choice].label}</span></button>`;
        return `<i class="board-point is-${state}" style="--point-x:${point.x}%;--point-y:${point.y}%" aria-hidden="true"></i>`;
      }).join("")}
    </div>
  `;
}

function renderAaduStudy(chapter: ClassicChapterView): string {
  if (chapter.board.kind !== "aadu-puli-attam") return "";
  const board = chapter.board;
  const optionIndex = new Map(chapter.options.map((option) => [option.target, option.index]));
  return `
    <div class="line-board aadu-board" role="group" aria-label="Aadu Puli Aattam movement study" aria-describedby="classicStudyDescription">
      <p id="classicStudyDescription" class="sr-only classic-study-description">${escape(chapter.description)}</p>
      <svg viewBox="-4 0 108 100" aria-hidden="true"><g>${renderBoardLines(board.points, board.lines)}</g></svg>
      ${board.points.map((point) => {
        const choice = optionIndex.get(point.id);
        if (choice !== undefined) return `<button class="board-point is-option" type="button" data-answer="${choice}" style="--point-x:${point.x}%;--point-y:${point.y}%" aria-label="${escape(chapter.options[choice].description)}"><span>${chapter.options[choice].label}</span></button>`;
        const isTiger = board.tigers.includes(point.id);
        const isGoat = board.goats.includes(point.id);
        const selected = point.id === board.source;
        const state = isTiger ? "tiger" : isGoat ? "goat" : "empty";
        return `<i class="board-point is-${state} ${selected ? "is-selected-piece" : ""}" style="--point-x:${point.x}%;--point-y:${point.y}%" aria-hidden="true"></i>`;
      }).join("")}
    </div>
  `;
}

function renderPallanguzhiStudy(chapter: ClassicChapterView): string {
  if (chapter.board.kind !== "pallanguzhi") return "";
  const board = chapter.board;
  const optionIndex = new Map(chapter.options.map((option) => [option.target, option.index]));
  const renderPit = (pit: number) => {
    const choice = optionIndex.get(pit);
    const seeds = board.pits[pit];
    const seedDots = Array.from({ length: Math.min(seeds, 8) }, () => "<i></i>").join("");
    if (choice === undefined) return `<span class="pallanguzhi-pit" aria-label="Pit with ${seeds} seeds"><span class="seed-cup" aria-hidden="true">${seedDots}</span><small>${seeds}</small></span>`;
    return `<button class="pallanguzhi-pit is-option" type="button" data-answer="${choice}" aria-label="${escape(chapter.options[choice].description)}"><span class="seed-cup" aria-hidden="true">${seedDots}</span><small>${chapter.options[choice].label} · ${seeds}</small></button>`;
  };
  return `
    <div class="pallanguzhi-board" role="group" aria-label="Pallanguzhi one-turn sowing study" aria-describedby="classicStudyDescription">
      <p id="classicStudyDescription" class="sr-only classic-study-description">${escape(chapter.description)}</p>
      <span class="sowing-arrow" aria-hidden="true">Anti-clockwise sowing <i>→</i></span>
      <div class="pit-row pit-row-top">${board.traversal.slice(7).map(renderPit).join("")}</div>
      <div class="pit-row pit-row-bottom">${board.traversal.slice(0, 7).map(renderPit).join("")}</div>
    </div>
  `;
}

function renderStack(active: ActiveGame, game: StackGameDefinition, lastStackMove: StackMovePresentation | null): string {
  const diskCount = game.diskCounts[active.chapter] ?? 2;
  const selectedPeg = active.selectedPeg;
  const sourcePosition = lastStackMove ? ((lastStackMove.from + .5) / 3) * 100 : 0;
  const destinationPosition = lastStackMove ? ((lastStackMove.peg + .5) / 3) * 100 : 0;
  const traceLeft = Math.min(sourcePosition, destinationPosition);
  const traceWidth = Math.abs(destinationPosition - sourcePosition);
  const travel = destinationPosition - sourcePosition;
  const traceDiscWidth = lastStackMove ? (18 + lastStackMove.disk * 11) / 3 : 0;
  return `
    <div class="stack-instruction">
      <p>Move the top disc to an empty plinth or onto a larger disc.</p>
      <span class="stack-action-rhythm" aria-hidden="true"><i>Lift</i><b></b><i>Traverse</i><b></b><i>Settle</i></span>
      <button class="quiet-action reset-stack" type="button" data-reset-stack>Reset this tower</button>
    </div>
    <div class="stack-board" data-stack-state="${lastStackMove ? "placed" : selectedPeg === null ? "ready" : "lifted"}" style="--disc-count: ${diskCount}" aria-label="Three-plinth tower puzzle">
      <span class="stack-datum" aria-hidden="true"><i></i><b>01</b><i></i><b>02</b><i></i><b>03</b><i></i></span>
      ${lastStackMove ? `<span class="stack-move-trace" data-stack-from="${lastStackMove.from}" data-stack-to="${lastStackMove.peg}" style="--stack-source: ${sourcePosition}%; --stack-travel: ${travel}cqw; --trace-left: ${traceLeft}%; --trace-width: ${traceWidth}%; --trace-disc-width: ${traceDiscWidth}cqw" aria-hidden="true"><i></i><b></b></span>` : ""}
      ${active.pegs.map((peg, pegIndex) => `
        <button class="peg ${selectedPeg === pegIndex ? "is-selected" : ""}" type="button" data-peg="${pegIndex}" aria-pressed="${selectedPeg === pegIndex}" aria-label="${describePeg(peg, pegIndex)}">
          <span class="peg-post" aria-hidden="true"></span>
          <span class="discs" aria-hidden="true">
            ${[...peg].reverse().map((disk) => `<i class="disc ${selectedPeg === pegIndex && peg.at(-1) === disk ? "is-lifted" : ""} ${lastStackMove?.peg === pegIndex && lastStackMove.disk === disk ? "is-placed" : ""}" data-disc="${disk}" style="--disc: ${disk}"></i>`).join("")}
          </span>
          <span class="peg-label">${["First", "Second", "Third"][pegIndex]} plinth</span>
        </button>
      `).join("")}
    </div>
  `;
}

function describePeg(peg: readonly number[], pegIndex: number): string {
  const name = ["First", "Second", "Third"][pegIndex];
  if (peg.length === 0) return `${name} plinth. No discs.`;
  return `${name} plinth. Discs from bottom to top: ${peg.join(", ")}. Top disc: ${peg.at(-1)}.`;
}
