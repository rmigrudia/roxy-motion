const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const chrome=process.env.ROXY_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const base=process.env.ROXY_URL || 'http://127.0.0.1:18773/lunar-v1/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.json':'application/json'};
async function serve(root,run){
 root=fs.realpathSync(root);
 const server=http.createServer((req,res)=>{
  try{
   let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(name.endsWith('/'))name+='index.html';
   const file=fs.realpathSync(path.join(root,name)),type=types[path.extname(file)];
   if(!file.startsWith(root+path.sep)||!type||name.includes('/.'))throw Error();
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
   fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404);res.end()}
 });
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 try{return await run('http://127.0.0.1:'+server.address().port+'/lunar-v1/')}
 finally{server.close();server.closeAllConnections()}
}
module.exports={chrome,base,serve};
