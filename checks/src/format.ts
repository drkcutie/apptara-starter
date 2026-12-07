import { biome, rustfmt } from "./formatters.ts";
import { loadProject } from "./project.ts";

const project = loadProject(process.cwd());

for (const formatter of [biome, rustfmt]) {
  formatter.write(project.root, project.files.filter(formatter.formats));
}
