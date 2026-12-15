import * as T from '../../vendor/three.js';

// Base pose precedes the butterfly, tunnel and ocean camera overrides.
export function placeCamera(cam,pose,target,k){
 pose=pose.map((p,i)=>T.MathUtils.lerp(p,target[i],k));
 const [az,el,x,y,z,mag]=pose,a=az*Math.PI/180,e=el*Math.PI/180;
 const d=Math.max(9.35,11.9/cam.aspect)/(.425*mag);
 cam.position.set(x+d*Math.sin(a)*Math.cos(e),y+d*Math.sin(e),z+d*Math.cos(a)*Math.cos(e));
 cam.lookAt(x,y,z);
 return pose;
}
export function applyLens(cam,motion){
 cam.fov=24+motion.rush*4.2*motion.focus;
 cam.updateProjectionMatrix();
}
