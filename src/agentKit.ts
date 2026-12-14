import { restricted } from "./compiler";
import { strToU8, zipSync } from "fflate";
import { clean, type Project } from "./model";
import { brief, fileName } from "./handoff";
import { raster, saveFile } from "./export";
import type { Task } from "./agentGraph";

export async function agentKit(project: Project, task: Task) {
  if (restricted(project)) throw Error("Private fields");
  const p = clean(project);
  const png = await raster(p, false);
  const zip = zipSync(
    {
      "brief.md": strToU8(brief(p, task)),
      "diagram.png": new Uint8Array(await png.arrayBuffer()),
    },
    { level: 0 },
  );
  saveFile(
    new Blob([new Uint8Array(zip)], { type: "application/zip" }),
    fileName(p) + " - " + task + ".zip",
  );
}
