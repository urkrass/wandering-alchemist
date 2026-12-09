import {cp, mkdir, readdir, writeFile} from 'node:fs/promises';
const folders = ['sdk/v1','examples'];
for (const path of folders) await cp(path, 'dist/' + path, {recursive:true});
await mkdir('dist/docs', {recursive:true});
for (const name of await readdir('docs')) {
  if (name.startsWith('classroom') || name === 'media') await cp('docs/'+name, 'dist/docs/'+name, {recursive:true});
}
if (process.env.VITE_MULTIPLAYER_URL) {
  const url = new URL(process.env.VITE_MULTIPLAYER_URL);
  if (url.protocol !== 'https:') throw Error('The published multiplayer service must use HTTPS.');
  await writeFile('dist/runtime-config.js', 'window.ALCHEMIST_CONFIG = '+JSON.stringify({endpoint:url.origin})+';\n');
}
await writeFile('dist/.nojekyll','');
