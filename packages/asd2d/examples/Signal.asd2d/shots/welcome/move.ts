import { shot, smooth } from "../../asd2d.ts";
export default shot(({ t }) => ({
  signal: `<g transform="translate(332 88) scale(${smooth(Math.min(t * 3, 1))})" fill="#ffbb51" stroke="#192c47" stroke-width="3"><path d="M-17-25 3-6 27-19 11 4 22 26-2 13-26 23-11 0Z"/></g>`,
}));
