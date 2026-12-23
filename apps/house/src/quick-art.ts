import type { GameId } from "./salon-catalog";

function linear(id: string, colors: string[], x = 1, y = 0): string {
  return `<linearGradient id="${id}" x2="${x}" y2="${y}">${colors.map((color, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="#${color}"/>`).join("")}</linearGradient>`;
}

const brass = ["81432d", "d3944b", "fff0ab", "d69043", "743d29"];
const scenes: Record<GameId, [string, string]> = {
  "pattern-court": ["236866", `
    <defs>
      ${linear("qc-stone", ["ffffe8", "f9dba7", "c38555"], .6, 1)}
      ${linear("qc-inlay", ["53c5ab", "177978", "0d364a"], .4, 1)}
      ${linear("qc-ruby", ["fa9965", "bf383b", "63162a"], .5, 1)}
      <pattern id="qc-weave" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M0 0L32 32M32 0L0 32M5 16L16 5L27 16L16 27Z" stroke="#ebc47c" stroke-opacity=".22" fill="none"/>
        <path d="M16 11L21 16L16 21L11 16Z" fill="#ebb16a" opacity=".35"/>
      </pattern>
      <g id="qc-tile">
        <rect x="-25" y="-17" width="54" height="53" rx="6" fill="#040e1c" opacity=".65"/>
        <rect x="-25" y="-19" width="50" height="50" rx="5" fill="#75452d" stroke="#1f1621" stroke-width="2"/>
        <rect x="-25" y="-25" width="50" height="50" rx="5" fill="url(#qc-stone)" stroke="#faca85" stroke-width="1.5"/>
        <path d="M-15-21H15L21-15V15L15 21H-15L-21 15V-15Z" stroke="#b16d3c" fill="none"/>
      </g>
      <g id="qc-arch">
        <use href="#qc-tile"/>
        <path d="M-14 14V-2Q-14-11 0-17Q14-11 14-2V14Z" fill="url(#qc-inlay)"/>
        <path d="M-9 14V-1Q-9-8 0-11Q9-8 9-1V14" fill="none" stroke="#ffdf99" stroke-width="2"/>
      </g>
      <g id="qc-sun">
        <use href="#qc-tile"/>
        <path d="M0-18L5-11L13-13L11-5L18 0L11 5L13 13L5 11L0 18L-5 11L-13 13L-11 5L-18 0L-11-5L-13-13L-5-11Z" fill="url(#qc-ruby)"/>
        <circle r="7" fill="url(#qc-stone)"/>
      </g>
      <g id="qc-leaf">
        <use href="#qc-tile"/>
        <path d="M-13 14Q-21-13 16-15Q16 20-13 14" fill="url(#qc-inlay)"/>
        <path d="M-16 17L10-9M-4 4L-6-5M-4 4L5 6" stroke="#ffe6a3" stroke-width="2" fill="none"/>
      </g>
    </defs>
    <path d="M0 0H320V150H0Z" fill="url(#qc-weave)"/>
    <g transform="translate(160 74) rotate(-8) skewX(16) scale(1.12 .7)">
      <rect x="-87" y="-87" width="174" height="182" rx="10" fill="#192830" stroke="#bc834c" stroke-width="3"/>
      <use href="#qc-arch" x="-54" y="-54"/><use href="#qc-sun" y="-54"/><use href="#qc-arch" x="54" y="-54"/>
      <use href="#qc-leaf" x="-54"/><use href="#qc-leaf" x="54" transform="scale(1 -1)"/>
      <use href="#qc-arch" x="-54" y="54"/><use href="#qc-sun" y="54"/><use href="#qc-arch" x="54" y="54"/>
      <g transform="translate(-3 -8) scale(1.08)">
        <use href="#qc-tile"/>
        <rect x="-24" y="-24" width="48" height="48" rx="4" fill="url(#qc-ruby)"/>
        <path d="M-19 0L0-20L19 0L0 20Z" fill="url(#qc-stone)"/>
        <path d="M-11 0L0-12L11 0L0 12Z" fill="#9d2132"/>
      </g>
    </g>`],

  navakankari: ["593548", `
    <defs>
      ${linear("qn-slate", ["445f76", "1a354e", "0b182e"], .7, 1)}
      ${linear("qn-gold", brass)}
      ${linear("qn-coral", ["ffdd9b", "ed7450", "941e34"], .5, 1)}
      <g id="qn-piece">
        <ellipse cx="5" cy="2" rx="15" ry="12" fill="#080c1a" opacity=".65"/>
        <path d="M-12-9A12 10 0 0 0 12-9V0A12 10 0 0 1-12 0Z" fill="url(#qn-gold)"/>
        <ellipse cy="-9" rx="12" ry="11" stroke="#ffe19b" stroke-width="1.6"/>
        <ellipse cy="-9" rx="7" ry="6.5" stroke="#763f31" opacity=".62" fill="none"/>
      </g>
    </defs>
    <g transform="translate(160 73) rotate(7) skewX(-24) scale(1.14 .64)">
      <rect x="-91" y="-78" width="185" height="189" rx="11" fill="#080c1a" opacity=".75"/>
      <rect x="-91" y="-80" width="182" height="182" rx="9" fill="url(#qn-gold)"/>
      <rect x="-91" y="-91" width="182" height="182" rx="9" fill="url(#qn-slate)" stroke="#ffc97f" stroke-width="2"/>
      <rect x="-85" y="-85" width="170" height="170" rx="5" fill="none" stroke="#e9b266" stroke-dasharray="2 4" stroke-width="2"/>
      <g stroke="#f3c98b" stroke-width="2.5" fill="none">
        <path d="M0-72V-24M0 72V24M-72 0H-24M72 0H24"/>
        ${[72, 48, 24].map(r => `<path d="M-${r}-${r}H${r}V${r}H-${r}Z"/>
          ${Array.from({ length: 4 }, (_, i) => `<g transform="rotate(${90 * i})" fill="#182136">
            <circle cx="${r}" cy="${r}" r="4"/><circle cx="${r}" r="4"/></g>`).join("")}`).join("")}
      </g>
      <g fill="url(#qn-coral)"><use href="#qn-piece" y="-48"/><use href="#qn-piece" x="48"/></g>
      <g fill="url(#qn-gold)"><use href="#qn-piece" x="-72" y="72"/><use href="#qn-piece" y="72"/><use href="#qn-piece" x="72" y="72"/></g>
    </g>`],

  "mirror-forge": ["196885", `
    <defs>
      ${linear("qf-metal", brass, 1, .4)}
      ${linear("qf-mirror", ["63c3c8", "216080", "112842", "081526"], .6, 1)}
      ${linear("qf-light", ["ffffed", "ffcb69", "f47a38"], .2, 1)}
    </defs>
    <g transform="translate(160 75)">
      <path d="M-160 0H160M-124-60L124 60M-124 60L124-60" stroke="#7fe8e6" opacity=".22"/>
      <circle r="95" stroke="#c1f9ed" stroke-opacity=".35" fill="none"/>
      <circle cy="7" r="66" fill="#07152b"/>
      <circle r="66" fill="url(#qf-metal)" stroke="#ffe1a7"/>
      <circle r="60" fill="url(#qf-mirror)" stroke="#572f2b" stroke-width="3"/>
      <circle r="54" fill="none" stroke="#ffeab5" stroke-width="6" stroke-dasharray="1 6.068"/>
      <path d="M0-47L8-16L33-33L16-8L47 0L16 8L33 33L8 16L0 47L-8 16L-33 33L-16 8L-47 0L-16-8L-33-33L-8-16Z" fill="#9be2e2" opacity=".37"/>
      <path d="M-45-1A45 45 0 0 1 0-45M45 1A45 45 0 0 1 0 45" stroke="#ccffff" stroke-width="3" fill="none"/>
      <path d="M-4-51L10-44L-5-39M4 51L-10 44L5 39" fill="#ccffff"/>
      <g transform="rotate(45)">
        <path d="M0-55L21-8L8-14V30L0 47L-8 30V-14L-21-8Z" transform="translate(6 4)" fill="#07172e" opacity=".7"/>
        <path d="M0-55L21-8L8-14V30L0 47L-8 30V-14L-21-8Z" fill="url(#qf-light)" stroke="#fff3ba"/>
        <path d="M0-55L0-20L-21-8Z" fill="#fffcda"/>
        <path d="M0-55L21-8L0-20V43L-7 30V-14L0-20" fill="#b95030"/>
        <circle r="8" fill="url(#qf-metal)" stroke="#ffdeb0" stroke-width="2"/>
      </g>
      <path d="M-113-22L-106-4L-90 0L-106 4L-113 22L-120 4L-136 0L-120-4ZM113-22L120-4L136 0L120 4L113 22L106 4L90 0L106-4Z" fill="#6fbabb" opacity=".5"/>
    </g>`],

  "aadu-puli-attam": ["28624f", `
    <defs>
      ${linear("qa-tiger", ["fff4ad", "f8ad45", "e66a2e", "842625"], .4, 1)}
      ${linear("qa-goat", ["fffdee", "ffe4aa", "bd7950"], .2, 1)}
      ${linear("qa-base", brass)}
      <g id="qa-plinth">
        <ellipse cy="4" rx="51" ry="11" fill="#071520" opacity=".75"/>
        <path d="M-48-6H48V0A48 9 0 0 1-48 0Z" fill="url(#qa-base)"/>
        <ellipse cy="-6" rx="48" ry="9" fill="#563535" stroke="#ffd68c" stroke-width="2"/>
      </g>
    </defs>
    <g fill="none" stroke="#f1cc92" stroke-width="1.8" opacity=".56">
      <path d="M47 126L160 13L273 126ZM123 126L160 13L197 126M34 52H286V94H34ZM34 73H286"/>
      <circle cx="160" cy="13" r="4" fill="#f1cc92"/>
    </g>
    <use href="#qa-plinth" x="104" y="113"/>
    <use href="#qa-plinth" transform="translate(219 111) scale(.79)"/>
    <path d="M78 72Q48 79 40 58C32 33 65 42 54 58" fill="none" stroke="#ffb54c" stroke-linecap="round" stroke-width="7"/>
    <path d="M72 86L65 105H86Q88 99 78 98L96 80M109 85L111 106H133Q134 101 123 98L127 78" fill="#9e4024"/>
    <path d="M58 100C59 91 53 74 69 63C83 54 104 67 118 50L124 42Q122 31 131 35L137 41L147 44L151 53L161 58L159 67L144 71L133 85L135 99Q146 99 146 107H123L114 84Q99 94 85 86L75 99Q84 100 84 107H58Z"
      fill="url(#qa-tiger)" stroke="#ffd980" stroke-width="1.5"/>
    <path d="M128 55L137 61L150 58L161 58L159 67L144 71L133 85L131 74L137 68ZM87 80Q102 86 114 76L114 84Q99 94 85 86Z" fill="#ffedc2"/>
    <path d="M61 71L77 67L67 79L58 81ZM77 60L90 60L81 83L82 68ZM93 61L104 60L98 69L91 74ZM108 58L117 52L114 70L107 78ZM121 48L134 52L126 55L134 61L115 56ZM128 37L135 43L128 45ZM140 42L147 44L143 49ZM137 51L147 52L143 55ZM153 57L162 58L159 63ZM132 71L123 67L128 79L139 70ZM120 94L131 91L122 98ZM58 91L68 88L58 96Z" fill="#32202b"/>
    <path d="M148 64L158 65M36 50L43 49M46 63L51 58M56 71L58 64" stroke="#352032" stroke-width="2"/>
    <path d="M198 57Q224 43 213 27Q216 46 191 50M193 54Q212 38 201 27Q206 41 186 51" fill="url(#qa-base)"/>
    <path d="M211 82L215 105H222L220 78M239 81L241 105H248L250 75" fill="#b5784b"/>
    <path d="M181 61L187 49L198 49L215 46Q216 54 204 58L214 67Q231 63 242 68L252 59Q257 70 248 73L247 84L236 96L236 105H228L230 93L235 86L212 88L205 105H197L202 86L195 67L189 67L187 74L183 67L175 68L174 63Z"
      fill="url(#qa-goat)" stroke="#ffe8b5"/>
    <path d="M195 68L206 62L210 66L197 72Z" fill="#ba3a34"/>
    <path d="M174 63L180 64L175 67M188 55L193 55L190 58M199 53L211 49L203 55" fill="#37283a"/>
    <circle cx="199" cy="74" r="3" fill="#ffc656"/>
    ${[0, 1].map(i => `<path transform="translate(${i * 320}) scale(${i ? -1 : 1} 1)" d="M0 150V27Q22 48 17 84Q21 57 31 61Q34 84 16 107Q34 81 51 86L25 113Q49 105 61 113L26 126Q69 120 83 150Z" fill="#0c3031"/>`).join("")}`],

  "stack-architect": ["54384f", `
    <defs>
      ${linear("qs-finial", brass)}
      ${linear("qs-wood", ["ac6840", "472736", "151a2b"], 0, 1)}
      ${linear("qs-jade", ["0c3641", "25888a", "71cfb0", "137478", "153042"])}
      ${linear("qs-red", ["5f212e", "bf3e47", "ff916d", "b12e3d", "48172c"])}
      <g id="qs-spindle">
        <rect x="-4" y="35" width="8" height="76" fill="url(#qs-finial)"/>
        <circle cy="33" r="6" fill="url(#qs-finial)" stroke="#f7cc86"/>
        <path d="M-6 43H6" stroke="#ffe095" stroke-width="3"/>
      </g>
    </defs>
    ${[64, 160, 256].map(x => `<path d="M${x - 48} 127V55q0-26 23-33q5-14 25-18q20 4 25 18q23 7 23 33v72" fill="#17182f" opacity=".46" stroke="#ce8760" stroke-width="2"/>`).join("")}
    <rect x="15" y="109" width="290" height="20" rx="6" fill="url(#qs-wood)"/>
    <path d="M20 117H300M27 99H293L305 113H15Z" fill="#734437" stroke="#cb8551"/>
    <use href="#qs-spindle" x="64"/><use href="#qs-spindle" x="160"/><use href="#qs-spindle" x="256"/>
    ${[[64, 98, 46, "red", "e56853"], [64, 83, 39, "jade", "49b69d"], [64, 68, 32, "finial", "ffcf75"], [64, 53, 26, "red", "ef735a"], [256, 98, 21, "jade", "4bc9b5"], [256, 83, 15, "finial", "ffd177"]].map(([x, y, r, glaze, top]) => `
      <g transform="translate(${x} ${y})">
        <path d="M-${r} 0H${r}V13A${r} 6 0 0 1-${r} 13Z" fill="url(#qs-${glaze})" stroke="#1b1425"/>
        <ellipse rx="${r}" ry="6" fill="#${top}" stroke="#ffdea0" stroke-width="1.1"/>
        <path d="M-${r} 10A${r} 6 0 0 0 ${r} 10" fill="none" stroke="#ffdf8e" opacity=".7"/>
        <ellipse rx="6" ry="2" fill="#421d28"/>
        <rect x="-4" y="-7" width="8" height="7" fill="url(#qs-finial)"/>
      </g>`).join("")}`],

  pallanguzhi: ["24606b", `
    <defs>
      ${linear("qp-wood", ["f4b567", "bd6742", "77342d", "ae6043"], .25, 1)}
      ${linear("qp-rim", ["32172b", "854232", "411f2a", "281427", "92482c"])}
      ${linear("qp-pit", ["1d1322", "421c26", "a14e30"], 0, 1)}
      <radialGradient id="qp-seed" cx=".3" cy=".23" r=".8">
        <stop stop-color="#fff"/><stop offset=".4" stop-color="#fff1c6"/><stop offset="1" stop-color="#c08c58"/>
      </radialGradient>
      <g id="qp-shell">
        <ellipse cx="1" cy="2" rx="5" ry="4" fill="#311822"/>
        <ellipse rx="5" ry="4" fill="url(#qp-seed)"/>
        <path d="M-3 0Q0-2 3 0" fill="none" stroke="#9c6c48"/>
      </g>
      <path id="qp-tray" d="M-112-39H112Q132-40 136-19L151 0L136 19Q132 40 112 39H-112Q-132 40-136 19L-151 0L-136-19Q-132-40-112-39Z"/>
    </defs>
    <g transform="translate(160 68) rotate(-10) skewX(9)">
      <use href="#qp-tray" x="3" y="20" fill="#060f20" opacity=".7"/>
      <use href="#qp-tray" y="13" fill="url(#qp-rim)"/>
      <use href="#qp-tray" y="9" fill="none" stroke="#c58449"/>
      <use href="#qp-tray" fill="url(#qp-wood)" stroke="#ffc679" stroke-width="2"/>
      <path d="M-120 0H120M-127-8L-137 0L-127 8ZM127-8L137 0L127 8Z" stroke="#f9c875" stroke-width="2" fill="#70342b"/>
      ${[2, 0, 3, 1, 2, 0, 3, 0, 3, 1, 3, 2, 3, 1].map((count, i) => `
        <g transform="translate(${(i % 7 - 3) * 34} ${i < 7 ? -18 : 18})">
          <ellipse rx="14.5" ry="13" fill="url(#qp-pit)" stroke="#ecad68" stroke-width="1.5"/>
          ${["translate(-4 4) rotate(-32)", "translate(5 2) rotate(43)", "translate(-2 -4) rotate(9)"].slice(0, count).map(position => `<use href="#qp-shell" transform="${position}"/>`).join("")}
        </g>`).join("")}
    </g>
    <use href="#qp-shell" transform="translate(231 122) scale(1.4) rotate(27)"/>
    <use href="#qp-shell" transform="translate(250 126) scale(1.3) rotate(-17)"/>
    <use href="#qp-shell" transform="translate(267 116) scale(1.5) rotate(-64)"/>`],

  "lantern-ledger": ["482e54", `
    <defs>
      ${linear("ql-brass", brass)}
      <radialGradient id="ql-glow">
        <stop stop-color="#ffd16a" stop-opacity=".7"/><stop offset="1" stop-color="#ff7e50" stop-opacity="0"/>
      </radialGradient>
      <g id="ql-lamp">
        <path d="M0-120V-47" stroke="#c48b5b" stroke-width="2"/>
        <ellipse rx="70" ry="80" fill="url(#ql-glow)"/>
        <path d="M-22-17L-5-39H5L22-17L19 21L8 32H-8L-19 21Z" fill="currentColor" stroke="#ffd582" stroke-width="2"/>
        <path d="M-11-20L-8 20H8L11-20Z" fill="#ffffb1" opacity=".47"/>
        <path d="M0-15L7 1L0 17L-7 1Z" fill="#fffccc"/>
        <path d="M-22-17L-12-19L-8 20L-19 21M22-17L12-19L8 20L19 21" fill="#421233" fill-opacity=".18" stroke="#64342a" stroke-width="1.7"/>
        <path d="M-26-17Q-7-32-6-37H6Q7-32 26-17L10-20H-10ZM-22 20H22L8 31L4 33L0 45L-4 33L-8 31ZM-9-37L0-49L9-37Z" fill="url(#ql-brass)" stroke="#ffca76"/>
        <path d="M-10-24L0-33L10-24M-12 24H12" fill="none" stroke="#763835" stroke-width="2"/>
        <circle cy="-49" r="4" fill="url(#ql-brass)"/>
      </g>
    </defs>
    <path d="M0 125H320M0 135H320M18 122V52Q18 20 53 14Q75 10 80-5Q92 13 112 14Q142 17 142 53V122M178 122V52Q178 20 213 14Q235 10 240-5Q252 13 272 14Q302 17 302 53V122" stroke="#dd956c" stroke-width="3" opacity=".26" fill="none"/>
    <use href="#ql-lamp" transform="translate(33 73) scale(.48)" color="#7384ef"/>
    <use href="#ql-lamp" transform="translate(287 55) scale(.54)" color="#fff3d8"/>
    <use href="#ql-lamp" transform="translate(89 55) scale(.85)" color="#1bdfb6"/>
    <use href="#ql-lamp" transform="translate(231 79) scale(.86)" color="#f7364d"/>
    <use href="#ql-lamp" transform="translate(160 72) scale(1.23)" color="#ffa51f"/>`],

  "sector-sprint": ["203752", `
    <defs>
      ${linear("qr-sky", ["2a336a", "b95f78", "ffa868", "fff0ae"], 0, .68)}
      ${linear("qr-road", ["efa266", "673a54", "302747", "161b35"], 0, 1)}
      <radialGradient id="qr-dusk">
        <stop stop-color="#fffec6"/><stop offset="1" stop-color="#ffb548" stop-opacity="0"/>
      </radialGradient>
      <g id="qr-tree">
        <path d="M-7 1L-3-39L-23-64L-2-48L9-81L4-46L23-60L5-35L7 1Z" fill="#181c35"/>
        <path d="M-35-47Q-43-54-37-67Q-48-82-30-89Q-26-108-10-100Q6-114 19-99Q38-105 39-85Q57-69 45-60Q42-49 29-55Q20-37 7-54Q-4-43-11-59Q-22-43-35-47Z" fill="currentColor"/>
        <path d="M24-98Q44-102 39-85Q57-69 45-60Q42-49 29-55Q42-60 38-69Q50-69 34-84Q36-99 24-98M23-54Q20-37 7-54Q16-47 23-54" fill="#ed9449"/>
      </g>
    </defs>
    <path fill="url(#qr-sky)" d="M0 0H320V150H0Z"/>
    <circle cx="160" cy="81" r="77" fill="url(#qr-dusk)"/>
    <circle cx="160" cy="81" r="27" fill="#fff2aa"/>
    <path d="M35 33L91 38L146 36L83 40ZM197 43L245 37L273 40ZM101 19L135 22L174 21L143 24Z" fill="#ffd08f" opacity=".72"/>
    <path d="M0 39L30 47L66 31L89 49L105 46L133 66L146 62L166 76L186 58L197 61L217 47L229 49L257 30L320 58V100H0Z" fill="#ab5970" opacity=".62"/>
    <path d="M0 56L43 45L73 66L85 58L112 71L123 69L155 84L177 77L195 67L215 68L230 57L259 66L290 46L320 54V105H0Z" fill="#59416a"/>
    <path d="M40 96V55L122 72V96ZM78 62Q85 47 77 28L110 40Q97 52 104 71Z" fill="#402e46"/>
    <path d="M51 49Q81 73 123 66L123 72L51 59ZM77 28L110 40L103 43Z" fill="#ffc27c"/>
    <path d="M104 43L110 40Q97 52 104 66H98Q95 53 104 43" fill="#d77852"/>
    <path d="M77 65V94M86 67V94M95 69V94M103 70V94M111 71V94M118 72V94" stroke="#c17b62" stroke-width="3"/>
    <path d="M199 96V58L275 32V96" fill="#3b2b48"/>
    <path d="M196 58L272 30L275 40L196 61ZM202 65L211 62L210 95H203ZM215 61L224 58L225 96H216Z" fill="#ed955c"/>
    <path d="M227 57L235 54L236 96H228Z" fill="#d54d3c"/>
    <path d="M231 67L271 56M231 76L271 69M231 85L271 82" stroke="#d1755a" stroke-width="4"/>
    <path d="M0 95H320V150H0Z" fill="#172239"/>
    <path d="M141 95H179L320 150H0Z" fill="url(#qr-road)"/>
    <path d="M0 128L138 95L0 138ZM320 128L182 95L320 138Z" fill="#bf6654"/>
    <path d="M0 150L141 95L13 150ZM320 150L179 95L307 150ZM150 98L139 111L144 111ZM132 120L106 150H118L138 120ZM170 98L181 111H176ZM188 120L214 150H202L182 120Z" fill="#ffcb79"/>
    ${[0, 1].map(i => `<g transform="translate(${i * 320}) scale(${i ? -1 : 1} 1)">
      <use href="#qr-tree" transform="translate(141 96) scale(.13)" color="#7f4854"/>
      <use href="#qr-tree" transform="translate(130 98) scale(.23)" color="#58374b"/>
      <use href="#qr-tree" transform="translate(107 100) scale(.26)" color="#2d3544"/>
      <use href="#qr-tree" transform="translate(54 104) scale(.55)" color="#233946"/>
      <use href="#qr-tree" transform="translate(3 118) scale(1.21)" color="#12263b"/>
      <path d="M84 102V63L95 61" stroke="#2c2840" stroke-width="2" fill="none"/>
      <path d="M90 63L98 61" stroke="#ffde82" stroke-width="2"/>
    </g>`).join("")}
    <ellipse cx="160" cy="107" rx="20" ry="3.5" fill="#ffb557" opacity=".51"/>
    <path d="M160 24L184 53L160 87L136 53Z" fill="#fba12d" stroke="#733335" stroke-width="3"/>
    <path d="M160 24L184 53L160 87L136 53Z" fill="none" stroke="#fff8ae" stroke-width="2"/>
    <path d="M160 24L150 53L136 53ZM150 53L170 53L160 87Z" fill="#fffad2"/>
    <path d="M160 24L184 53H170ZM136 53H150L160 87Z" fill="#be4e24"/>
    <path d="M160 24L170 53H150Z" fill="#ffdb52"/>`],
};

export function quickArt(id: GameId): string {
  const [color, scene] = scenes[id];
  return `<svg class="quick-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="quick-${id}" cy=".44" r=".64">
      <stop stop-color="#${color}"/><stop offset="1" stop-color="#091529"/>
    </radialGradient></defs>
    <path d="M0 0H320V150H0Z" fill="url(#quick-${id})"/>${scene}
  </svg>`;
}
