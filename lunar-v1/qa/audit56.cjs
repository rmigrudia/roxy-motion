// Archive reproducible evidence without committing the large generated screenshots.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),assert=require('node:assert/strict');
const qa=__dirname,root=path.resolve(qa,'../..'),proof=path.resolve(qa,'../proof');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const live=read(path.join(proof,'interactive/results.json'));
assert.deepEqual(live.before,live.after);
assert.equal(live.after.length,66);
const ref=read(path.join(qa,'reference.json')),render=read(path.join(proof,'current/results.json'));
assert.deepEqual(ref.frames,render.frames);
assert.equal(Object.keys(render.frames).length,58);
const files=read(path.join(qa,'runtime.json'));
const hashes={};
for(const file of files){
 hashes[file]=hash(path.join(root,file));
 if(process.argv[2])assert.equal(hash(path.resolve(process.argv[2],file)),hashes[file],file);
}
const evidence={files:hashes,exportChecks:render.frames,scrollChecks:live.after,renderer:render.info};
fs.writeFileSync(path.join(qa,'v56/visual.json'),JSON.stringify(evidence,null,2)+'\n');
console.log(files.length,'runtime assets matched;',live.after.length,'interactive +',Object.keys(render.frames).length,'export checks passed');
