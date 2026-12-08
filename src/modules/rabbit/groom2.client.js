import masks from "./art/groom2-layout.client.js";

export const eyeCentre=key=>masks[key].lash.slice(0,2);
export const riseDegrees = 13;
const radians = Math.PI / 180;
const smooth = value => {
  const t = Math.max(0, Math.min(1, value));
  return t*t*(3-2*t);
};

function surface(w,h) {
  const tile=document.createElement("canvas");
  tile.width=w; tile.height=h;
  return tile.getContext("2d",{willReadFrequently:true});
}

function bytes(encoded) {
  return Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
}

function cut(source,part) {
  const [x,y,w,h]=part.rect, runs=bytes(part.mask);
  const pixels=new ImageData(w,h), out=pixels.data;
  const color=part.color ? bytes(part.color) : null;
  let i=0;
  for(let k=0;k<runs.length;k+=2){
    const end=i+runs[k], coverage=runs[k+1]/255;
    for(;i<end;i++){
      const j=4*((y+Math.floor(i/w))*source.width+x+i%w);
      for(let c=0;c<3;c++)out[4*i+c]=color ? color[i*3+c] : source.data[j+c];
      out[4*i+3]=source.data[j+3]*coverage;
    }
  }
  const ctx=surface(w,h);
  ctx.putImageData(pixels,0,0);
  return {x,y,pixels,canvas:ctx.canvas};
}

export function washJoint(x,y,w,h,lift) {
  const pin=smooth((y/h-.69)/.20)*smooth((x/w-.34)/.11);
  const a=riseDegrees*radians*lift*(1-pin), dx=x-.69*w, dy=y-.91*h;
  return {x:.69*w+Math.cos(a)*dx-Math.sin(a)*dy,y:.91*h+Math.sin(a)*dx+Math.cos(a)*dy};
}

export function washPose(hood,beat,w,h) {
  const x=hood?153:115,y=hood?201:142;
  const rise=riseDegrees*beat.lift*radians;
  return {w,h,lift:beat.lift,at:washJoint(x,y,w,h,beat.lift),dip:beat.dip*radians,
    headDirection:Math.atan2(-.82,-.57)+rise,ear:beat.ear*radians*h*.42};
}

// Keep the whole crown in the head sector. Blending the Cartesian position
// across an ear can fold that ear over itself on a deep nod. This twist
// preserves radius and is monotone in angle, including outside the silhouette.
function headWeight(angle,pose) {
  return smooth((Math.cos(angle-pose.headDirection)+.62)/1.29);
}
const earWeight=(y,h)=>smooth((.39-y/h)/.39);

export function washPoint(x,y,pose) {
  const {w,h,lift,at}=pose;
  const back=washJoint(x,y,w,h,lift),dx=back.x-at.x,dy=back.y-at.y;
  const angle=-pose.dip*headWeight(Math.atan2(dy,dx),pose);
  const py=at.y+Math.sin(angle)*dx+Math.cos(angle)*dy;
  return {x:at.x+Math.cos(angle)*dx-Math.sin(angle)*dy+pose.ear*earWeight(py,h),y:py};
}

function inverse(u,v,pose) {
  const {at,w,h,lift,dip}=pose;
  const dx=u-pose.ear*earWeight(v,h)-at.x,dy=v-at.y;
  const angle=Math.atan2(dy,dx);
  let lo=0,hi=dip;
  for(let i=0;i<13;i++){
    const mid=(lo+hi)*.5;
    if(mid<dip*headWeight(angle+mid,pose))lo=mid;else hi=mid;
  }
  const a=(lo+hi)*.5;
  const bx=at.x+Math.cos(a)*dx-Math.sin(a)*dy,by=at.y+Math.sin(a)*dx+Math.cos(a)*dy;
  let x=bx,y=by;
  for(let i=0;i<8;i++){
    const back=washJoint(x,y,w,h,lift);
    x+=bx-back.x; y+=by-back.y;
  }
  return [x,y];
}

const mix=(a,b,t)=>a+(b-a)*t;

// A circular centreline from the tucked elbow to the pad. A transverse
// section rotates continuously along it, carrying cuff, toes and fur together.
export function pawArc(near,hood,beat,pose) {
  const {w,h,lift}=pose;
  const x=hood?(near?111:67):(near?94:58);
  const y=hood?(near?255:253):(near?184:179);
  const padY=hood?(near?346:340):(near?241:239);
  const length=padY-y, reach=near?beat.reach:beat.farReach;
  const root=washJoint(x,y,w,h,lift);
  root.x+=lift*beat.gather*length*(near?.20:.08);
  root.y+=lift*beat.gather*length*.12;
  const flickX=root.x-length*((near?.54:.62)+.46*reach);
  const flickY=root.y+length*((near?.14:-.12)+.51*reach);
  // These points are on the original cheek; the near pad follows the eye
  // on the upstroke and the chin on the return. The far pad cups the muzzle.
  const highX=near?(hood?64:50):-3, highY=hood?164:113;
  const lowX=near?(hood?49:38):2, lowY=hood?213:157;
  let cheekX=mix(lowX,highX,beat.wipe)-length*.20*beat.outward;
  let cheekY=mix(lowY,highY,beat.wipe*(near?1:.62))+(near?0:-5);
  // On the two deep downstrokes the muzzle settles between the pads.
  const deep=smooth((beat.dip-30)/8);
  cheekY-=deep*length*(near?.06:.11);
  cheekX-=deep*length*(near?.07:0);
  cheekX=mix(cheekX,near?(hood?28:23):-3,beat.lick);
  cheekY=mix(cheekY,hood?187:140,beat.lick);
  const cheek=washPoint(cheekX,cheekY,pose);
  const dx=mix(flickX,cheek.x,beat.gather)-root.x;
  const dy=mix(flickY,cheek.y,beat.gather)-root.y;
  const chord=mix(length,Math.hypot(dx,dy),lift);
  const direction=Math.atan2(-dx,dy)*lift;
  const bend=lift*mix(55-26*reach,71+19*beat.wipe,beat.gather)*radians;
  // Finish the curl at the cuff. The pad keeps its length even when the
  // whole arm points towards the viewer on the low part of the ellipse.
  const wrist=.69, pad=(1-wrist)*length*(1-.10*lift);
  const half=bend/2, side=pad*Math.sin(half);
  const forward=Math.sqrt(Math.max(0,chord*chord-side*side));
  const fore=Math.max(1,forward-pad*Math.cos(half));
  const start=direction-half-Math.atan2(side,forward);
  const curvature=2*Math.sin(half)/fore;
  const arcLength=bend>.00001?bend/curvature:fore;
  return {x,y,length,root,bend,cos:Math.cos(start),sin:Math.sin(start),curvature,
    wrist,fore,arcLength,pad,lift};
}

function bentPaw(part,target,arc) {
  const {x,y,length,root,bend,cos,sin,curvature,wrist,fore,arcLength,pad,lift}=arc;
  const cw=Math.cos(bend),swrist=Math.sin(bend);
  const wx=-fore*Math.sin(bend/2),wy=fore*Math.cos(bend/2);
  const src=part.pixels.data, sw=part.pixels.width, sh=part.pixels.height;
  const {pixels}=target, dst=pixels.data, tw=pixels.width;
  dst.fill(0);
  // Work only inside the swept cutout, including its soft proximal cap.
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let k=0;k<=12;k++){
    const t=(part.y+k*sh/12-y)/length, ang=Math.min(1,Math.max(0,t/wrist))*bend;
    let cx=curvature ? -2*Math.sin(ang/2)**2/curvature : 0;
    let cy=curvature ? Math.sin(ang)/curvature : Math.min(1,Math.max(0,t/wrist))*fore;
    if(t>wrist){cx-=swrist*(t-wrist)*pad/(1-wrist);cy+=cw*(t-wrist)*pad/(1-wrist);}
    if(t<0)cy=t*arcLength/wrist;
    for(const edge of [part.x-x,part.x+sw-x]){
      const u=cx+edge*Math.cos(ang),v=cy+edge*Math.sin(ang);
      const px=root.x+u*cos-v*sin-target.x,py=root.y+u*sin+v*cos-target.y;
      minX=Math.min(minX,px); maxX=Math.max(maxX,px);
      minY=Math.min(minY,py); maxY=Math.max(maxY,py);
    }
  }
  for(let j=Math.max(0,Math.floor(minY)-2);j<=Math.min(pixels.height-1,maxY+2);j++){
    for(let i=Math.max(0,Math.floor(minX)-2);i<=Math.min(tw-1,maxX+2);i++){
      const dx=i+target.x-root.x,dy=j+target.y-root.y;
      const u=cos*dx+sin*dy,v=cos*dy-sin*dx;
      const nx=1+curvature*u,ny=curvature*v;
      // Inverse polar map, rationalised to also handle near-zero curvature.
      const angle=Math.atan2(ny,nx);
      let across=u,along=v*wrist/arcLength;
      if(-swrist*(u-wx)+cw*(v-wy)>=0){
        across=cw*(u-wx)+swrist*(v-wy);
        along=wrist+(-swrist*(u-wx)+cw*(v-wy))*(1-wrist)/pad;
      }else if(v>0 && bend>.00001){
        across=(2*u+curvature*(u*u+v*v))/(1+Math.sqrt(nx*nx+ny*ny));
        along=wrist*angle/bend;
      }
      // In profile the cupped pad narrows; round the two outer corners
      // of the planted sole as the wrist turns its palm towards the face.
      const flex=lift*smooth((along-.48)/.48);
      const sx=x+across/(1-.16*flex)-part.x;
      const round=flex*Math.min(1.5,(across/(length*.28))**2)*length*.105;
      const sy=y+along*length+round-part.y;
      if(sx<0 || sy<0 || sx>=sw-1 || sy>=sh-1)continue;
      const ix=sx|0,iy=sy|0,p=4*(iy*sw+ix),r=p+4*sw,t=sx-ix,f=sy-iy;
      const a=src[p+3]*(1-t)*(1-f),b=src[p+7]*t*(1-f);
      const c=src[r+3]*(1-t)*f,d=src[r+7]*t*f, alpha=a+b+c+d;
      if(alpha<.5)continue;
      const o=4*(j*tw+i);
      dst[o+3]=alpha;
      for(let k=0;k<3;k++)dst[o+k]=(a*src[p+k]+b*src[p+4+k]+c*src[r+k]+d*src[r+4+k])/alpha;
    }
  }
  target.ctx.putImageData(pixels,0,0);
}

function drawPart(c,part,probe) {
  const {x,y,pixels,canvas}=part;
  if(!probe){c.drawImage(canvas,x,y);return;}
  const pt=new DOMPoint(probe.x,probe.y).matrixTransform(c.getTransform().inverse());
  const ix=Math.floor(pt.x-x),iy=Math.floor(pt.y-y);
  if(ix>=0 && ix<pixels.width && iy>=0 && iy<pixels.height)
    probe.hit ||= pixels.data[4*(iy*pixels.width+ix)+3]>45;
}

function preserveFur(rgba,w,h,strength) {
  const src=new Uint8ClampedArray(rgba);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const o=4*(y*w+x);
    if(src[o+3]<245 || src[o-1]<245 || src[o+7]<245 || src[o-4*w+3]<245 || src[o+4*w+3]<245)continue;
    for(let c=0;c<3;c++){
      const avg=(src[o-4+c]+src[o+4+c]+src[o-4*w+c]+src[o+4*w+c])*.25;
      const d=src[o+c]-avg;
      if(Math.abs(d)>18)continue;
      rgba[o+c]=Math.max(0,Math.min(255,src[o+c]+d*strength));
    }
  }
}

export class SideWashPaint {
  constructor(puppet,key) {
    const [sx,sy,w,h]=puppet.parts[key], hood=key==="coatSide";
    const ctx=surface(w,h);
    ctx.drawImage(hood?puppet.extra.extensionImage:puppet.extra.image,sx,sy,w,h,0,0,w,h);
    const original=ctx.getImageData(0,0,w,h), rig=masks[key];
    const edges=bytes(rig.edge);
    for(let i=0;i<edges.length;i+=6){
      const offset=4*(edges[i]+256*edges[i+1]+65536*edges[i+2]);
      original.data.set(edges.subarray(i+3,i+6),offset);
    }
    for(const name of ["body","near","far","lid","skin"])this[name]=cut(original,rig[name]);
    if(!hood){
      preserveFur(this.near.pixels.data,this.near.pixels.width,this.near.pixels.height,.75);
      preserveFur(this.far.pixels.data,this.far.pixels.width,this.far.pixels.height,.75);
    }
    const cropped=this.body;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(cropped.canvas,cropped.x,cropped.y);
    const input=ctx.getImageData(0,0,w,h).data;
    if(!hood)preserveFur(input,w,h,.75);
    // Interpolate linear coverage and premultiplied pigment at soft fur tips.
    for(let i=0;i<input.length;i+=4){
      const a=input[i+3]/255;
      for(let k=0;k<3;k++)input[i+k]*=a;
    }
    // Warm reflected light on the sliver of lower belly revealed by the paws.
    this.belly=new Uint8Array(w*h);
    if(!hood)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const distance=((x/w-.43)/.13)**2+((y/h-.83)/.125)**2;
      this.belly[y*w+x]=15*smooth(1-distance);
    }
    this.lash=rig.lash;
    this.openEye=cut(original,{...rig.skin,color:null}).pixels.data;
    this.arms={near:this.near,far:this.far};
    for(const name of ["near","far"]){
      const arm=surface(Math.ceil(w*.8)+48,h);
      this[name]={ctx:arm,canvas:arm.canvas,pixels:arm.createImageData(arm.canvas.width,h),x:-48,y:0};
    }
    this.source=input;
    this.w=w; this.h=h; this.hood=hood;
    this.target=surface(w+64,h+32);
    const pixels=this.target.createImageData(w+64,h+32);
    this.body={pixels,canvas:this.target.canvas,x:-32,y:-32};
    this.cols=Math.ceil(pixels.width/8)+1;
    this.rows=Math.ceil((h+32)/8)+1;
    this.grid=new Float32Array(2*this.cols*this.rows);
  }

  register(beat) {
    const {w,h,hood,grid,cols,rows,source}=this;
    const pose=washPose(hood,beat,w,h);
    if(!this.last || ["lift","reach","farReach","gather","wipe","outward","lick","dip"].some(k=>beat[k]!==this.last[k])){
      for(const name of ["far","near"])
        bentPaw(this.arms[name],this[name],pawArc(name==="near",hood,beat,pose));
    }
    this.last=beat;
    if(beat.lift===this.lift && beat.dip===this.dip && beat.ear===this.ear && beat.blink===this.blink)return;
    if(beat.blink!==this.blink)this.setEye(beat.blink);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const i=2*(row*cols+col);
      const [x,y]=inverse(8*col-32,8*row-32,pose);
      grid[i]=x;grid[i+1]=y;
    }
    const output=this.body.pixels, dst=output.data;
    for(let y=0;y<output.height;y++){
      const fy=(y%8)/8;
      for(let col=0;col<cols-1;col++){
        const a=2*((y>>3)*cols+col),b=a+2*cols;
        let u=grid[a]+fy*(grid[b]-grid[a]),v=grid[a+1]+fy*(grid[b+1]-grid[a+1]);
        const du=(grid[a+2]+fy*(grid[b+2]-grid[a+2])-u)/8;
        const dv=(grid[a+3]+fy*(grid[b+3]-grid[a+3])-v)/8;
        for(let x=col*8,end=Math.min(output.width,x+8);x<end;x++,u+=du,v+=dv){
          const o=4*(y*output.width+x);
          if(u<-.5 || v<-.5 || u>w-.5 || v>h-.5){dst[o+3]=0;continue;}
          const sx=Math.max(0,Math.min(w-1,u)),sy=Math.max(0,Math.min(h-1,v));
          const ix=sx|0,iy=sy|0,t=sx-ix,f=sy-iy;
          const p=4*(iy*w+ix),q=p+(ix+1<w?4:0),r=p+(iy+1<h?4*w:0),s=r+q-p;
          const k0=(1-t)*(1-f),k1=t*(1-f),k2=(1-t)*f,k3=t*f;
          const alpha=source[p+3]*k0+source[q+3]*k1+source[r+3]*k2+source[s+3]*k3;
          dst[o+3]=alpha;
          if(alpha>0){
            const gain=255/alpha, light=this.belly[iy*w+ix]*beat.lift;
            for(let c=0;c<3;c++)
              dst[o+c]=(source[p+c]*k0+source[q+c]*k1+source[r+c]*k2+source[s+c]*k3)*gain+light;
          }
        }
      }
    }
    this.target.putImageData(output,0,0);
    this.lift=beat.lift;this.dip=beat.dip;this.ear=beat.ear;
  }

  setEye(amount) {
    const {x,y,pixels}=this.skin, skin=pixels.data, lid=this.lid.pixels.data;
    const [ex,ey,radius]=this.lash, open=this.openEye, w=pixels.width;
    const slit=1-amount, lash=smooth((amount-.52)/.48);
    // Compress the original eye pigment towards the curved lash on clean fur.
    // No opacity crossfade of the open eye. All pixels then enter inverse().
    for(let ix=0;ix<w;ix++){
      const u=Math.max(-1,Math.min(1,(x+ix-(ex+radius*.12))/radius));
      const axis=ey-y+radius*(.065-.095*u-.142*(1-u*u));
      for(let iy=0;iy<pixels.height;iy++){
        const i=4*(iy*w+ix);
        if(!skin[i+3])continue;
        const cov=skin[i+3]/255;
        const v=slit>0 ? axis+(iy-axis)/slit : -1;
        const row=Math.floor(v),f=v-row,p=4*(row*w+ix),q=p+4*w;
        const o=4*((iy+y)*this.w+ix+x);
        for(let c=0;c<3;c++){
          let ink=0;
          if(row>=0 && row<pixels.height && skin[p+3])ink+=(1-f)*(open[p+c]-skin[p+c]);
          if(row+1>=0 && row+1<pixels.height && skin[q+3])ink+=f*(open[q+c]-skin[q+c]);
          const next=mix(skin[i+c],lid[i+c],lash)+ink*Math.min(1,slit*12);
          this.source[o+c]=mix(open[i+c],next,cov);
        }
      }
    }
    this.blink=amount;
  }

  draw(c,name,probe) { drawPart(c,this[name],probe); }
}

