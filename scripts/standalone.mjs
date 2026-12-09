// Build the same Vite entry, shader code and production assets into an HTML file.
// The hosted edition keeps independent cacheable chunks; this edition embeds them.
import {build} from 'vite';
import {readFile,writeFile,mkdir,mkdtemp,rm,readdir} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const output=path.resolve(args[0] || 'The-Wandering-Alchemist.html');
const publicSite=args[1] ? new URL(args[1]) : null;
if (publicSite && (publicSite.protocol !== 'https:' || publicSite.username || publicSite.password)) {
  throw new Error('The optional classroom site URL must be an HTTPS site without credentials.');
}
if (publicSite && !publicSite.pathname.endsWith('/')) publicSite.pathname+='/';
const scratch=await mkdtemp(path.join(os.tmpdir(),'first-ferry-standalone-'));
try {
  await build({
    root,
    configFile:path.join(root,'vite.config.js'),
    publicDir:false,
    base:'./',
    define:{'import.meta.env.VITE_MULTIPLAYER_URL':'""'},
    build:{
      outDir:scratch,
      emptyOutDir:true,
      assetsInlineLimit:()=>true,
      cssCodeSplit:false,
      modulePreload:false,
      reportCompressedSize:false,
      chunkSizeWarningLimit:96*1024,
      rollupOptions:{output:{inlineDynamicImports:true}},
    },
  });
  let html=await readFile(path.join(scratch,'index.html'),'utf8');
  const assetDir=path.join(scratch,'assets');
  const assets=await readdir(assetDir);
  const js=assets.filter(n=>n.endsWith('.js'));
  const css=assets.filter(n=>n.endsWith('.css'));
  if (js.length!==1 || css.length!==1 || assets.length!==2) {
    throw new Error('An asset escaped the single-file build: '+assets.join(', '));
  }
  const script=await readFile(path.join(assetDir,js[0]),'utf8');
  const licenseDir=path.join(root,'docs/licenses');
  const licensePaths=(await readdir(licenseDir)).filter(name=>/\.(txt|md)$/i.test(name)).sort().map(name=>path.join(licenseDir,name));
  licensePaths.push(path.join(root,'sdk/v1/LICENSES.txt'));
  const licenseText=(await Promise.all(licensePaths.map(async name=>path.basename(name)+'\n\n'+await readFile(name,'utf8')))).join('\n\n');
  const credits='Character meshes, rigs and animation adapted from Kay Lousberg’s KayKit Adventurers (CC0).\nhttps://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0\n\n'+licenseText;
  const notices='<script id="distribution-notices" type="text/plain">'+credits.replace(/<\/script/gi,'<\\/script')+'</script>';
  const styles=await readFile(path.join(assetDir,css[0]),'utf8');
  html=html.replace(/<script\b[^>]*src=["'][^"']*runtime-config\.js["'][^>]*>\s*<\/script>/i,'')
    .replace(/<script\b[^>]*type=["']module["'][^>]*src=["'][^"']+["'][^>]*>\s*<\/script>/i,'')
    .replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi,'');
  html=html.replace('</head>',()=>'<style>'+styles.replace(/<\/style/gi,'<\\/style')+'</style>\n</head>');
  // file:// play performs no discovery requests. Classroom navigation, when present,
  // points to the publisher's verified HTTPS edition rather than a local subfolder.
  const link=/<a\b[^>]*href=["']\.\/examples\/guide\.html["'][^>]*>[\s\S]*?<\/a>/i;
  const escapeAttr=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  if (publicSite) {
    const guide=new URL('examples/guide.html',publicSite);
    html=html.replace(link,'<a href="'+escapeAttr(guide.href)+'" target="_blank" rel="noopener">Classroom <i aria-hidden="true" data-icon="external"></i></a>');
    html=html.replace(/(<button\b[^>]*id="coop"[^>]*>)[\s\S]*?(<\/button>)/,'$1Open online edition <i aria-hidden="true" data-icon="external"></i>$2');
  } else {
    html=html.replace(link,'').replace(/(<button\b[^>]*id="coop")/,'$1 hidden');
  }
  const config='<script>window.ALCHEMIST_CONFIG={endpoint:""};'+(publicSite
    ? 'document.getElementById("coop").addEventListener("click",e=>{e.stopImmediatePropagation();window.open('+JSON.stringify(publicSite.href).replaceAll('<','\\u003c')+',"classroom-online","noopener")},true);'
    :'')+'</script>';
  // Module execution is deferred until parsing is complete. Embedded code has
  // no imports, modulepreloads or local subfiles for file-origin CORS to block.
  html=html.replace('</body>',()=>notices+'\n'+config+'\n<script type="module">\n'+script.replace(/<\/script/gi,'<\\/script')+'\n</script>\n</body>');
  await mkdir(path.dirname(output),{recursive:true});
  await writeFile(output,html,'utf8');
  console.log(output+' · '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
} finally {
  await rm(scratch,{recursive:true,force:true});
}
