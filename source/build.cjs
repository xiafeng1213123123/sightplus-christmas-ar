const fs=require('node:fs'),esbuild=require('esbuild'),path=require('node:path')
process.chdir(__dirname)
const dir='../docs/'
const js=esbuild.buildSync({
 entryPoints:['main.js'],format:'iife',bundle:true,write:false,minify:true,
 external:['./vision_bundle.mjs'],target:'es2021'
}).outputFiles[0].text
for(const file of ['brand.png','song.mp3','gift.mp3','lights.mp3','hand.task']){
 if(!fs.statSync(path.join(dir,file)).size)throw Error('Missing '+file)
}
const lib=path.dirname(require.resolve('@mediapipe/tasks-vision'))
const font=path.dirname(require.resolve('@fontsource/great-vibes/400.css'))
for(const [from,to] of [
 ['index.html','index.html'],[font+'/files/great-vibes-latin-400-normal.woff2','font.woff2'],
 [font+'/LICENSE','Font-LICENSE.txt'],[path.resolve(path.dirname(require.resolve('three')),'../LICENSE'),'Three-LICENSE.txt'],
 [lib+'/vision_bundle.mjs','vision_bundle.mjs'],[lib+'/wasm','wasm']
])fs.cpSync(from,dir+to,{recursive:true})
fs.writeFileSync(dir+'app.js',js)
