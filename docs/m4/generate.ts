import { writeFileSync } from "node:fs";
import { contactSheet } from "../../examples/celebrate.js";
writeFileSync(new URL("./celebrate.svg", import.meta.url), contactSheet());
