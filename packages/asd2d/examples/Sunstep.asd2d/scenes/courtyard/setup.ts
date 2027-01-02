import { scene } from "../../asd2d.ts";

function garden() {
  let seed = 29;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const repeat = (n: number, f: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => f(i)).join("");
  const tree = (
    x: number,
    y: number,
    s: number,
  ) => `<g transform="translate(${x} ${y}) scale(${s})">
 <path fill="#315861" d="M-17 0L-6-247 -83-364 0-270 54-448 14-242 13 0Z"/>
 ${repeat(55, (i) => `<circle cx="${random() * 330 - 165}" cy="${-260 - random() * 220}" r="${22 + random() * (i > 32 ? 35 : 68)}" fill="${["#24615e", "#327c69", "#53965d", "#90bd56", "#c1da64"][Math.floor(i / 11)]}"/>`)}
 ${repeat(80, (i) => {
   const dx = random() * 350 - 175,
     dy = -249 - random() * 249,
     angle = random() * 180;
   const cx = x + s * dx,
     cy = y + s * dy;
   if (cx > 540 + 12 * s || cx < -12 * s || cy < -12 * s) return "";
   return `<path transform="translate(${dx} ${dy}) rotate(${angle})" fill="${i % 2 ? "#f6ef90" : "#488860"}" opacity=".55" d="M-12 0Q0-10 12 0Q0 10-12 0"/>`;
 })}
 </g>`;
  return `<g transform="scale(2)">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#78d4e2"/><stop offset=".49" stop-color="#fffbd8"/></linearGradient>
 <linearGradient id="walk" x2=".25" y2="1"><stop stop-color="#ffefc7"/><stop offset="1" stop-color="#749da9"/></linearGradient>
 <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#e1ec86"/><stop offset="1" stop-color="#5dc2bb"/></linearGradient>
 </defs>
 <rect width="540" height="960" fill="url(#sky)"/>
 <path fill="#fffef1" d="M0 232Q132 230 178 194Q199 155 243 159Q310 60 365 164L480 217Z"/>
 <path fill="#bad8d7" d="M183 450V282H376V450Z"/>
 ${repeat(40, (i) => `<rect x="${194 + (i % 8) * 23}" y="${294 + Math.floor(i / 8) * 28}" width="13" height="17" fill="#91b9be"/>`)}
 ${tree(261, 455, 0.3)}${tree(350, 459, 0.39)}
 <path fill="#fff6d9" d="M0 37L205 244V469L0 535Z"/>
 <path fill="#447381" d="M0 124L199 278V350L0 262Z M0 320L180 381V466L0 498Z"/>
 <path fill="#85c4c6" d="M0 130L105 213 24 273 0 262Z M121 225L184 275 141 323 63 289Z M0 340L134 382 52 490H0Z"/>
 ${repeat(7, (i) => `<path d="M${i * 31} ${120 + i * 24}v${150 - 13 * i}" stroke="#edf6da" stroke-width="4"/>`)}
 <path fill="#abcac4" d="M0 278L234 366 176 387 0 346Z M0 52L222 251 221 264 0 85Z"/>
 <path fill="#fffde7" d="M0 247L234 355V366L0 278Z M27 339L59 346V497H27Z M151 374H166V472H151Z"/>
 <path fill="url(#walk)" d="M0 497L304 444H540V960H0Z"/>
 <path fill="url(#pool)" d="M0 497L304 444 0 827Z"/>
 ${repeat(45, () => {
   const x = random() * 213;
   return `<path stroke="#fffed5" opacity=".7" stroke-width="2" d="M${x} ${501 + random() * (275 - x * 1.24)}h${random() * 35}"/>`;
 })}
 <path d="M-5 846L303 445 0 808Z" fill="#365863"/>
 ${repeat(8, (i) => `<path stroke="#507b83" opacity=".42" d="M0 ${470 + i * i * 10}l540 -35"/>`)}
 <path fill="#e3f6e4" d="M352 443L540 477V823Z"/>
 <path fill="#65978b" d="M352 443L540 735V823Z"/>
 ${tree(406, 478, 0.54)}${tree(471, 539, 0.89)}${tree(560, 626, 1.38)}
 <path fill="#23535a" d="M362 438L540 385V685Z"/>
 ${repeat(160, (i) => {
   const x = random() * 210;
   return `<path transform="translate(${360 + x} ${424 + 1.32 * x - random() * 78}) rotate(${random() * 135 - 75}) scale(${0.15 + x / 190})" fill="${["#397e64", "#73a949", "#b5d957", "#1d6661"][i % 4]}" d="M0 0Q-33-31 0-79Q18-39 0 0"/>`;
 })}
 ${repeat(34, () => `<ellipse cx="${random() * 540}" cy="${664 + random() * 306}" rx="${random() * 75}" ry="${random() * 14}" fill="#fffbc5" opacity=".22"/>`)}
 </g>`;
}
export default scene({ garden: garden() });
