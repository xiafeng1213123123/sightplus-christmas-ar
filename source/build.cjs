const fs=require('fs'),esbuild=require('esbuild')
let dir='../site/'
fs.mkdirSync('../outputs',{recursive:true})
for(const a of ['song.mp3','brand.png','hand.task'])fs.copyFileSync(dir+a,a)
fs.mkdirSync(dir,{recursive:true})
const js=esbuild.buildSync({entryPoints:['main.js'],format:'iife',bundle:true,write:false,minify:true,external:['./vision_bundle.mjs'],target:'es2021'}).outputFiles[0].text
for(const [from,to] of Object.entries({'brand.png':'brand.png','song.mp3':'song.mp3','index.html':'index.html','node_modules/@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2':'font.woff2','node_modules/@fontsource/great-vibes/LICENSE':'Font-LICENSE.txt','node_modules/three/LICENSE':'Three-LICENSE.txt','node_modules/@mediapipe/tasks-vision/vision_bundle.mjs':'vision_bundle.mjs','node_modules/@mediapipe/tasks-vision/wasm':'wasm','hand.task':'hand.task'}))fs.cpSync(from,dir+to,{recursive:true})
fs.writeFileSync(dir+'app.js',js)
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync(dir+name).toString('base64')
const html=fs.readFileSync('index.html','utf8').replace('brand.png',()=>data('brand.png','image/png')).replace('font.woff2',()=>data('font.woff2','font/woff2')).replace('<script src="app.js"></script>',()=>'<script>'+js.replace('song.mp3',()=>data('song.mp3','audio/mpeg')).replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('../outputs/圣诞奇遇-3D预览.html',html)
