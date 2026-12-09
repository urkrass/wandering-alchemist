import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const result = await build({
  entryPoints: ["src/classroom.js"], outfile: "v1/classroom.js", format: "esm", target: "es2022",
  bundle: true, platform: "browser", minify: true, legalComments: "eof", metafile: true,
  banner: { js: "/* Alchemist Classroom SDK 1.1.0 • MIT • third-party notices: ./LICENSES.txt */" }
});
const dependencies = new Set(Object.keys(result.metafile.inputs).map(path =>
  /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(path)?.[1]
).filter(Boolean));
const names = ["license", "LICENSE", "LICENSE.txt", "LICENSE.md", "LICENSE-MIT", "LICENSE-MIT.txt"];
const notices = ["Alchemist Classroom SDK 1.1.0\n\n" + (await readFile("LICENSE", "utf8")).trim()];
for (const name of [...dependencies].sort()) {
  let license;
  for (const file of names) {
    try { license = await readFile('node_modules/' + name + '/' + file, 'utf8'); break; } catch {}
  }
  if (!license) throw new Error('Find license for ' + name);
  notices.push(name + '\n\n' + license.trim());
}
await writeFile("v1/LICENSES.txt", notices.join("\n\n") + "\n");
