const fs=require('node:fs'),esbuild=require('esbuild'),path=require('node:path')
process.chdir(__dirname)
const dir='../docs/'
const scene=esbuild.buildSync({
 entryPoints:['stage.js'],format:'esm',bundle:true,write:false,minify:true,
 external:['./vision_bundle.mjs'],target:'es2021'
}).outputFiles[0].text
for(const file of ['brand.png','song.mp3','song.m4a','gift.mp3','lights.mp3','hand.task']){
 if(!fs.statSync(path.join(dir,file)).size)throw Error('Missing '+file)
}
const lib=path.dirname(require.resolve('@mediapipe/tasks-vision'))
const font=path.dirname(require.resolve('@fontsource/great-vibes/400.css'))
for(const [from,to] of [
 ['hand-worker.js','hand-worker.js'],[font+'/files/great-vibes-latin-400-normal.woff2','font.woff2'],
 [font+'/LICENSE','Font-LICENSE.txt'],[path.resolve(path.dirname(require.resolve('three')),'../LICENSE'),'Three-LICENSE.txt'],
 [lib+'/vision_bundle.mjs','vision_bundle.mjs'],[lib+'/wasm','wasm']
])fs.cpSync(from,dir+to,{recursive:true})
fs.writeFileSync(dir+'app.js',scene)
const engine=fs.readFileSync('engine.js','utf8')
 .replace('7819105',String(fs.statSync(dir+'hand.task').size))
 .replace('9448638',String(fs.statSync(dir+'wasm/vision_wasm_nosimd_internal.wasm').size))
 .replace('9574032',String(fs.statSync(dir+'wasm/vision_wasm_internal.wasm').size))
fs.writeFileSync(dir+'engine.js',engine)
const bootstrap=esbuild.buildSync({entryPoints:['main.js'],format:'iife',bundle:true,write:false,minify:true,
 external:['./app.js?v=fast4','./engine.js?v=ready6'],target:'es2021'}).outputFiles[0].text
const bytes=name=>fs.readFileSync(dir+name).toString('base64')
const html=fs.readFileSync('index.html','utf8')
 .replace('/*BOOT*/',()=>bootstrap.replaceAll('</script','<\\/script'))
 .replace('__BRAND__',()=> 'data:image/png;base64,'+bytes('brand.png'))
 .replace('__GIFT__',()=>bytes('gift.mp3')).replace('__LIGHTS__',()=>bytes('lights.mp3'))
fs.writeFileSync(dir+'index.html',html)
const digest=require('node:crypto').createHash('sha256')
for(const file of fs.readdirSync(dir,{recursive:true}).sort()){
 if(file==='sw.js'||!fs.statSync(dir+file).isFile())continue
 if(/\.(html|js|mjs|txt)$/.test(file))digest.update(fs.readFileSync(dir+file,'utf8').replaceAll('\r',''))
 else digest.update(fs.readFileSync(dir+file))
}
fs.writeFileSync(dir+'sw.js',fs.readFileSync('sw.js','utf8').replace('__BUILD__',digest.digest('hex').slice(0,16)))
console.log('HTML bytes',Buffer.byteLength(html),'gzip',require('node:zlib').gzipSync(html).length)
