const $=id=>document.getElementById(id);
const LAYOUT={
  strip:{W:600,H:1800,w:480,h:360,pos:[0,1,2,3].map(i=>[60,110+i*400]),out:2},
  quad:{W:1200,H:1600,w:516,h:640,pos:[[75,170],[609,170],[75,832],[609,832]],out:1.5}
};
let layout='strip',shots=[],picked=[],frame='classic',filter='film',amt=60,lens=false,lensAmt=60,timer=5,stream=null,run=0,cache=new Map();
const GROUPS={
  '기본':{classic:'클래식',newyear:'새해',wine:'와인',retro:'레트로'},
  '필름':{film35:'35mm 필름',nega:'네거티브',print:'오래된 인화지'},
  '겨울':{tree:'트리',gold:'골드 조명',red:'레드',green:'빈티지 그린',candy:'캔디',night:'눈 오는 밤'},
  '심플':{pink:'블러시',white:'화이트',black:'블랙'}
};
const FILTERS={none:'원본',film:'필름',soft:'뽀샤시',bright:'화사',bw:'흑백',warm:'따뜻',cool:'차갑게'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const blurOf=()=>document.body.classList.contains('in')?13:0;
function swap(n){
  const from=blurOf();document.body.classList.toggle('in',n!=='start');
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id==='s-'+n));scrollTo(0,0);
  if(!still)$('bg').animate([{filter:`blur(${from}px)`},{filter:'blur(30px)',offset:.45},{filter:`blur(${blurOf()}px)`}],{duration:900,easing:'ease-in-out'});
}
const show=swap;
function stopCam(){run++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('count').textContent=''}
function clearShots(){stickers=[];sel=null;$('tools').classList.remove('on');stopCam();shots=[];picked=[];cache.clear();$('msg').textContent='';$('phone').hidden=true;$('ways').hidden=false;$('useCam').disabled=false}

/* 원본 비율 그대로 보관하고, 출력할 때 프레임 비율에 맞춰 자름 */
function keep(src,sw,sh,mirror){
  const s=Math.min(1,1600/Math.max(sw,sh)),c=canvas(Math.round(sw*s),Math.round(sh*s)),x=c.getContext('2d');
  if(mirror){x.translate(c.width,0);x.scale(-1,1)}
  x.drawImage(src,0,0,c.width,c.height);shots.push({canvas:c,url:c.toDataURL('image/jpeg',.85)});
}
function cover(x,img,dx,dy,w,h){const s=Math.max(w/img.width,h/img.height),sw=w/s,sh=h/s;x.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,dx,dy,w,h)}
async function addFile(f){
  if(!/^image\//.test(f.type)||f.type==='image/svg+xml'||f.size>30*1024*1024)return false;   // 사진만, 30MB까지
  const url=URL.createObjectURL(f),im=new Image();im.src=url;
  try{await im.decode();keep(im,im.naturalWidth,im.naturalHeight,false);return true}catch(_){return false}finally{URL.revokeObjectURL(url)}
}
function thumbs(){
  $('thumbs').innerHTML='';
  for(let i=0;i<8;i++){const e=document.createElement(shots[i]?'img':'span');if(shots[i]){e.src=shots[i].url;e.alt=(i+1)+'번째 컷'}$('thumbs').append(e)}
}
function phoneFallback(){$('msg').textContent=location.protocol==='content:'?'파일로 열면 카메라를 쓸 수 없어요. 웹 주소로 열거나 위 버튼을 눌러주세요.':'카메라가 켜지지 않았어요. 권한을 확인하거나 위 버튼을 눌러주세요.';$('phone').hidden=false;$('ways').hidden=true;phoneCount()}
function phoneCount(){$('n').textContent=shots.length+1;$('enough').hidden=shots.length<4}
async function startCam(){
  clearShots();const id=++run;$('useCam').disabled=true;$('msg').textContent='카메라를 켜는 중...';
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
    if(id!==run){s.getTracks().forEach(t=>t.stop());return}
    const L=LAYOUT[layout],v=$('video');stream=s;v.srcObject=s;
    $('stage').style.setProperty('--r',L.w/L.h);$('live').width=L.w>500?516:640;$('live').height=Math.round($('live').width*L.h/L.w);
    $('msg').textContent='';$('hint').textContent='';$('go').disabled=true;$('go').textContent='촬영 시작';$('shotTitle').textContent='촬영 준비';$('s-shoot').classList.add('ready');show('shoot');await v.play().catch(()=>{});
    for(let i=0;i<80&&!v.videoWidth&&id===run;i++)await sleep(100);
    if(id!==run)return;
    if(v.videoWidth){$('go').disabled=false;loadFace();return preview(id)}
    stopCam();show('method');phoneFallback();
  }catch(e){if(id===run)phoneFallback()}
}
let skip=false;
async function shoot(){
  const id=run;shots=[];cache.clear();thumbs();$('s-shoot').classList.remove('ready');$('go').textContent='● 바로 찍기';
  for(let i=0;i<8;i++){
    $('shotTitle').textContent=`${i+1}번째 컷`;skip=false;$('go').disabled=false;
    for(let t=timer;t>0&&!skip;t--){$('count').textContent=t;for(let k=0;k<10&&!skip;k++){await sleep(100);if(id!==run)return}}
    $('go').disabled=true;$('count').textContent='';
    const L=LAYOUT[layout],c=canvas(L.w*2,L.h*2),all=mirrorFrame(1280),v=view(c.width/c.height);
    c.getContext('2d').drawImage(all,v.x/v.W*all.width,v.y/v.H*all.height,v.w/v.W*all.width,v.h/v.H*all.height,0,0,c.width,c.height);
    const faces=await Promise.race([detect(all),sleep(900).then(()=>null)]);if(id!==run)return;
    dress(c,faces?.length?faces:live,performance.now(),v);keep(c,c.width,c.height,false);thumbs();
    $('flash').style.opacity=1;await sleep(150);$('flash').style.opacity=0;await sleep(600);
    if(id!==run)return;
  }
  stopCam();showPick();
}
/* ---------- 얼굴 보정과 효과 (모두 기기 안에서 처리) ---------- */
let effect='',beauty=.55,detector=null,loading=false,live=[],queue=Promise.resolve();
const debug=location.hash==='#debug';
/* 카메라 전체 화면을 거울처럼: 얼굴은 잘리기 전 화면에서 찾음 */
const whole=canvas(1,1);
function mirrorFrame(max,c=canvas(1,1)){
  const v=$('video'),s=Math.min(1,max/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*s),h=Math.round(v.videoHeight*s),x=c.getContext('2d');
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  x.setTransform(-1,0,0,1,w,0);x.drawImage(v,0,0,w,h);x.setTransform(1,0,0,1,0,0);return c;
}
/* 세로 카메라에서는 얼굴과 머리 위 효과가 함께 들어오도록 잘라낼 높이를 옮김 (.5 = 가운데) */
let aim=.5,tight=false;
function view(r){
  const v=$('video'),W=v.videoWidth,H=v.videoHeight,w=Math.min(W,H*r),h=w/r;
  return{W,H,w,h,x:(W-w)/2,y:(H-h)*aim};
}
const headroom=()=>effect?Math.max(2.4,(408-FX[effect].view[1])/120+.2):2.3;
function frameFace(r){
  const v=view(r),slack=v.H-v.h;let want=.5;tight=false;
  if(live.length){
    const p=live.map(f=>{const e=[f[0],f[1]].map(q=>[q[0]*v.W,q[1]*v.H]),y=(e[0][1]+e[1][1])/2,eye=Math.max(Math.hypot(e[0][0]-e[1][0],e[0][1]-e[1][1]),(f[3][1]*v.H-y)*.92);return[y-headroom()*eye,y+2*eye,y+1.2*eye]});
    const top=Math.min(...p.map(q=>q[0])),chin=Math.max(...p.map(q=>q[1])),mouth=Math.max(...p.map(q=>q[2]));
    let y=(top+chin-v.h)/2;if(y>top)y=Math.max(top,mouth-v.h);          // 자리가 모자라면 턱보다 머리 위를 먼저 보이게
    y=Math.max(0,Math.min(slack,y));if(slack>1)want=y/slack;
    tight=!!effect&&top<y-v.h*.1;
  }
  aim+=(want-aim)*.12;
}
const script=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.append(e)});
const limit=(p,ms)=>Promise.race([p,sleep(ms).then(()=>{throw Error('slow')})]);
/* 얼굴 찾기 도구 두 가지. 첫 번째가 안 되는 기기에서는 두 번째로 바꿈 */
const ENGINES=[
  {name:'mediapipe',async open(){
    if(!window.FaceDetection)await script('assets/face/face_detection.js');
    let found=[];const f=new FaceDetection({locateFile:n=>'assets/face/'+n});f.setOptions({model:'short',minDetectionConfidence:.5});f.onResults(r=>found=r.detections||[]);
    const t=canvas(64,64);t.getContext('2d').fillRect(0,0,64,64);await f.send({image:t});
    return async c=>{found=[];await f.send({image:c});return found.map(q=>q.landmarks.slice(0,4).map(p=>[p.x,p.y]))};
  }},
  {name:'face-api webgl',open:()=>backup('webgl',224)},
  {name:'face-api cpu',open:()=>backup('cpu',160)}
];
async function backup(kind,inputSize){
  if(!window.faceapi)await script('assets/face/backup/face-api.js');
  const F=window.faceapi,dir='assets/face/backup';if(!await F.tf.setBackend(kind))throw Error(kind);await F.tf.ready();
  if(!F.nets.tinyFaceDetector.isLoaded){await F.nets.tinyFaceDetector.loadFromUri(dir);await F.nets.faceLandmark68TinyNet.loadFromUri(dir)}
  const o=new F.TinyFaceDetectorOptions({inputSize,scoreThreshold:.4});
  return async c=>{
    if(F.tf.getBackend()!==kind)await F.tf.setBackend(kind);
    return(await F.detectAllFaces(c,o).withFaceLandmarks(true)).slice(0,4).map(r=>{const p=r.landmarks.positions,mid=(...i)=>[i.reduce((a,k)=>a+p[k].x,0)/i.length/c.width,i.reduce((a,k)=>a+p[k].y,0)/i.length/c.height];return[mid(36,37,38,39,40,41),mid(42,43,44,45,46,47),mid(30),mid(48,54,51,57)]});
  };
}
/* 얼굴을 한 번이라도 찾은 도구를 계속 쓰고, 5초 동안 못 찾으면 다음 도구로 돌아가며 시도 */
let engine=0,tries=0,since=0,ever=false,scan=0;
async function loadFace(){
  if(detector||loading)return;loading=true;
  for(let n=0;n<ENGINES.length&&!detector;n++){
    const e=ENGINES[engine];
    if(!e.bad)try{detector=e.ready||(e.ready=await limit(e.open(),20000))}catch(_){e.bad=true}
    if(!detector)engine=(engine+1)%ENGINES.length;
  }
  loading=detector?false:'fail';tries=0;since=performance.now();
}
/* 같은 얼굴이 두 번 잡히거나 아주 작은 오인식은 버림 */
function distinct(f,r){
  const eye=q=>Math.max(Math.hypot((q[0][0]-q[1][0])*r,q[0][1]-q[1][1]),Math.abs(q[3][1]-(q[0][1]+q[1][1])/2)*.92),big=Math.max(0,...f.map(eye)),out=[];
  for(const q of [...f].sort((a,b)=>eye(b)-eye(a)))if(eye(q)>big*.35&&!out.some(o=>Math.hypot((o[2][0]-q[2][0])*r,o[2][1]-q[2][1])<eye(o)*1.6))out.push(q);
  return out;
}
/* 얼굴마다 두 눈, 코, 입의 위치 (0~1) */
function detect(c){
  if(!detector)return Promise.resolve([]);
  /* 세로로 긴 화면은 얼굴 주변만 네모나게 잘라야 잘 찾음. 아직 못 찾았으면 가운데, 위, 아래를 번갈아 봄 */
  const now=detector,h=Math.min(c.height,c.width*1.1),room=c.height-h,mid=live.length?live.reduce((a,f)=>a+f[2][1],0)/live.length*c.height-h/2:room*[.5,.15,.85][scan++%3],y0=Math.max(0,Math.min(room,mid));
  const k=Math.min(1,480/Math.max(c.width,h)),part=canvas(Math.round(c.width*k),Math.round(h*k));part.getContext('2d').drawImage(c,0,y0,c.width,h,0,0,part.width,part.height);
  return queue=queue.then(()=>limit(now(part),3000)).then(f=>f.map(q=>q.map(([x,y])=>[x,(y*h+y0)/c.height]))).then(f=>{f=distinct(f,c.width/c.height);if(f.length)ever=true;return f},()=>{ENGINES[engine].slow=(ENGINES[engine].slow||0)+1;if(ENGINES[engine].slow>2){ENGINES[engine].bad=true;ever=false;since=0;tries=9}return[]}).then(f=>{
    tries++;
    if(!ever&&tries>=6&&performance.now()-since>5000&&!loading&&stream){engine=(engine+1)%ENGINES.length;detector=null;loadFace()}
    return f;
  });
}
function follow(now){
  live=now.length===live.length?now.map((f,i)=>{const jump=Math.hypot(f[2][0]-live[i][2][0],f[2][1]-live[i][2][1])>.12;return jump?f:f.map((p,j)=>p.map((v,k)=>live[i][j][k]*.4+v*.6))}):now;
}
function preview(id){
  const c=$('live'),x=c.getContext('2d'),r=c.width/c.height;let busy=false,seen=performance.now(),cost=0;live=[];aim=.5;since=seen;tries=0;
  (function tick(){
    if(id!==run||!stream)return;
    requestAnimationFrame(tick);
    const t=performance.now(),vid=$('video');if(!vid.videoWidth)return;
    if(detector&&!busy&&(effect||beauty)){busy=true;const t0=performance.now();detect(mirrorFrame(800,whole)).then(f=>{busy=false;cost=performance.now()-t0;if(id!==run)return;if(f.length){seen=performance.now();follow(f)}else if(performance.now()-seen>600)live=[]})}
    frameFace(r);const v=view(r);
    x.setTransform(-1,0,0,1,c.width,0);x.drawImage(vid,v.x,v.y,v.w,v.h,0,0,c.width,c.height);x.setTransform(1,0,0,1,0,0);
    dress(c,live,t,v);
    $('hint').textContent=debug?`${ENGINES[engine]?.name||'none'} ${detector?'ok':loading} · face ${live.length} · ${cost|0}ms · ${v.W}x${v.H}`:!effect&&!beauty?'':loading==='fail'?'이 기기에서는 효과를 쓸 수 없어요':!detector?'효과 준비 중…':effect&&t-seen>1500?'얼굴이 화면 안에 다 보이게 맞춰주세요':tight?'조금만 뒤로 가면 효과가 다 보여요':'';
  })();
}
function measure(c,f,v){
  const k=c.width/v.w,[a,b,n,m]=f.map(([x,y])=>[(x*v.W-v.x)*k,(y*v.H-v.y)*k]),[l,r]=a[0]<b[0]?[a,b]:[b,a],mid=[(l[0]+r[0])/2,(l[1]+r[1])/2];
  return{l,r,n,m,mid,ang:Math.atan2(r[1]-l[1],r[0]-l[0]),eye:Math.max(Math.hypot(r[0]-l[0],r[1]-l[1]),Math.hypot(m[0]-mid[0],m[1]-mid[1])*.92)};
}
function dress(c,faces,t,v){for(const f of faces){const g=measure(c,f,v);if(g.eye<8)continue;if(beauty)try{soften(c,g,beauty)}catch(_){}if(effect)wear(c,g,effect,t)}}
/* 피부색과 비슷하고 경계가 아닌 곳만 부드럽게. 눈과 입은 그대로 */
function soften(c,g,k){
  const x=c.getContext('2d',{willReadFrequently:true}),e=g.eye,ca=Math.cos(g.ang),sa=Math.sin(g.ang),cx=g.mid[0]-sa*e*.35,cy=g.mid[1]+ca*e*.35,rx=e*1.3,ry=e*1.75;
  const x0=Math.max(0,cx-ry|0),y0=Math.max(0,cy-ry|0),w=Math.min(c.width,cx+ry|0)-x0,h=Math.min(c.height,cy+ry|0)-y0;if(w<8||h<8)return;
  const n=Math.max(2,e*.055),a=canvas(Math.max(2,w/n|0),Math.max(2,h/n|0)),b=canvas(w,h),y=b.getContext('2d',{willReadFrequently:true});
  a.getContext('2d').drawImage(c,x0,y0,w,h,0,0,a.width,a.height);y.imageSmoothingQuality='high';y.drawImage(a,0,0,w,h);
  const im=x.getImageData(x0,y0,w,h),d=im.data,s=y.getImageData(0,0,w,h).data;
  let tr=0,tg=0,tb=0,tn=0;                       // 볼 색을 기준 피부색으로
  for(const p of [g.l,g.r])for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){const u=Math.round((p[0]*.45+g.m[0]*.2+p[0]*.35)-sa*e*.45+i*e*.04)-x0,v=Math.round(p[1]+ca*e*.55+j*e*.04)-y0;if(u<0||v<0||u>=w||v>=h)continue;const q=(v*w+u)*4;tr+=s[q];tg+=s[q+1];tb+=s[q+2];tn++}
  if(!tn)return;const ts=tr+tg+tb+1,sr=tr/ts,sg=tg/ts,keepers=[[g.l,.3,.19],[g.r,.3,.19],[g.m,.42,.2]].map(([p,p1,p2])=>[p[0]-x0,p[1]-y0,e*p1,e*p2]);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p+=4){
    const dx=i+x0-cx,dy=j+y0-cy,u=(dx*ca+dy*sa)/rx,v=(dy*ca-dx*sa)/ry,out=u*u+v*v;if(out>=1)continue;
    const R=s[p],G=s[p+1],B=s[p+2],sum=R+G+B+1,tone=1-(Math.abs(R/sum-sr)+Math.abs(G/sum-sg))*11;if(tone<=0)continue;
    const diff=Math.abs(d[p]-R)+Math.abs(d[p+1]-G)+Math.abs(d[p+2]-B),edge=1-diff/95;
    let m=Math.min(1,(1-out)*4)*Math.min(1,tone*1.8);
    for(const [a1,b1,r1,r2] of keepers){const o=((i-a1)*ca+(j-b1)*sa)/r1,q=((j-b1)*ca-(i-a1)*sa)/r2,z=o*o+q*q;if(z<1.6)m*=z<1?0:(z-1)/.6}
    const f=edge>0?m*k*edge:0,up=11*k*m;
    d[p]+=(R-d[p])*f+up;d[p+1]+=(G-d[p+1])*f+up;d[p+2]+=(B-d[p+2])*f+up;
  }
  x.putImageData(im,x0,y0);
}
/* 로고처럼 물결치는 선: 물결 높이는 굵기의 1/4 */
const CR='#fff0d6';
function wave(d,w){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);
  const L=p.getTotalLength(),n=Math.max(1,Math.round(L/(w*4.3))),N=Math.ceil(L/3),out=[];
  for(let i=0;i<=N;i++){const t=L*i/N,a=p.getPointAtLength(Math.max(0,t-1)),b=p.getPointAtLength(Math.min(L,t+1)),q=p.getPointAtLength(t),l=Math.hypot(b.x-a.x,b.y-a.y)||1,o=Math.sin(t/L*n*Math.PI*2)*w*.25;out.push([q.x-(b.y-a.y)/l*o,q.y+(b.x-a.x)/l*o])}
  return out;
}
function ink2(x,segs,{fill,col=CR,w=14}={}){
  const pts=segs.map(d=>wave(d,w));
  if(fill){x.fillStyle=fill;x.beginPath();pts.flat().forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()}
  x.save();x.shadowColor='#2a140899';x.shadowBlur=9;x.strokeStyle=col;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.beginPath();pts.forEach(p=>p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)));x.stroke();x.restore();
}
/* 그림 좌표: 눈 (420,408) (540,408), 코끝 (480,462) */
const flip=(x,f)=>{x.save();x.translate(960,0);x.scale(-1,1);f(x);x.restore()},both=(x,f)=>{f(x);flip(x,f)};
const cheeks=(x,col,al)=>both(x,()=>{const g=x.createRadialGradient(402,462,0,402,462,56);g.addColorStop(0,`rgba(${col},${al})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(340,400,124,124)});
const noseTip=x=>{x.fillStyle=x.strokeStyle='#d9705f';x.lineWidth=9;x.lineJoin='round';x.beginPath();x.moveTo(463,452);x.quadraticCurveTo(480,448,497,452);x.lineTo(480,471);x.closePath();x.fill();x.stroke()};
const heartAt=(a,b,s)=>[`M${a} ${b+s*.8}C${a-s*1.4} ${b-s*.1} ${a-s*.7} ${b-s} ${a} ${b-s*.3}`,`M${a} ${b-s*.3}C${a+s*.7} ${b-s} ${a+s*1.4} ${b-s*.1} ${a} ${b+s*.8}`];
const roofAt=(a,b)=>`${(a-540)*.68+480} ${(b-490)*.68+236}`,roofLine=(a,b,c,d)=>`M${roofAt(a,b)}L${roofAt(c,d)}`;
const catEar=x=>{ink2(x,['M334 276L342 116','M342 116L462 172'],{fill:'#4a312a'});ink2(x,['M362 226L366 160','M366 160L420 188'],{fill:'#e88b78',w:8,col:'#e88b78'})};
const dogEar=x=>{ink2(x,['M428 158C372 120 306 150 276 226','M276 226C244 306 236 404 292 410','M292 410C352 414 366 300 428 158'],{fill:'#b87446'});ink2(x,['M318 236C292 296 288 340 296 362'],{w:9,col:'#8f5530'})};
/* 통통한 다섯 꼭지 별 */
function plump(x,a,b,r,fill){
  const P=[];for(let i=0;i<10;i++){const q=-Math.PI/2+i*Math.PI/5,l=i%2?r*.58:r;P.push([a+Math.cos(q)*l,b+Math.sin(q)*l])}
  x.save();x.lineJoin='round';x.fillStyle=x.strokeStyle=fill;x.shadowColor='#ffcf7a';x.shadowBlur=26;x.lineWidth=16;x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.stroke();x.fill();x.restore();
  ink2(x,P.map((p,i)=>{const q=P[(i+1)%10];return`M${p}L${q}`}),{w:12,fill});
}
/* [붙는 곳, 그리기, 회전 중심, 움직임, 순서] */
const FX={
  cat:{name:'고양이',view:[300,96,360,190],parts:[['head',catEar,[400,240],'twitch',0],['head',x=>flip(x,catEar),[560,240],'twitch',.35],
    ['face',x=>{both(x,()=>{for(const [a,b,c] of [[396,446,424],[392,466,466],[398,486,508]])ink2(x,[`M${a} ${b}L254 ${c}`],{w:9})});noseTip(x)},[480,462]]]},
  dog:{name:'강아지',view:[236,110,488,370],parts:[['head',dogEar,[420,165],'swing',0],['head',x=>flip(x,dogEar),[540,165],'swing',.5],
    ['face',x=>{x.fillStyle='#4a2c20';x.strokeStyle=CR;x.lineWidth=6;x.beginPath();x.ellipse(480,457,37,25,0,0,7);x.fill();x.stroke();x.fillStyle='#fff9';x.beginPath();x.ellipse(468,448,10,5,-.3,0,7);x.fill()},[480,462]]]},
  bunny:{name:'토끼',view:[310,-70,410,270],parts:[
    ['head',x=>{ink2(x,['M385 194C318 90 335 -52 372 -50','M372 -50C420 -48 446 70 440 166'],{fill:'#f6e6d8'});ink2(x,['M400 150C366 70 366 0 378 -8','M378 -8C402 0 414 80 412 146'],{fill:'#eea392',w:8,col:'#eea392'})},[412,190],'twitch',0],
    ['head',x=>{ink2(x,['M520 166C520 70 540 10 585 -14','M585 -14C640 -20 660 24 640 62','M640 62C622 100 604 150 575 194'],{fill:'#f6e6d8'});ink2(x,['M585 -14C680 -10 722 60 706 128','M706 128C660 134 640 100 640 62','M640 62C632 30 612 4 585 -14'],{fill:'#eea392'})},[548,190],'twitch',.4],
    ['face',x=>{cheeks(x,'255,125,120',.45);noseTip(x)},[480,462]]]},
  roof:{name:'지붕 모자',view:[255,-125,440,375],parts:[
    ['head',x=>ink2(x,['M590 -30C618 -62 574 -78 608 -110'],{w:8}),[590,-30],'rise',.5],['head',x=>ink2(x,heartAt(646,-62,30),{fill:'#e8745f',w:9}),[646,-60],'rise',0],['head',x=>ink2(x,heartAt(694,-100,20),{fill:'#f0a08c',w:7}),[694,-100],'rise',.3],
    ['head',x=>{ink2(x,[roofLine(640,330,640,120),roofLine(640,120,730,120),roofLine(730,120,730,380)],{fill:'#a8503a'});
      ink2(x,[roofLine(463,245,618,203),roofLine(618,203,848,447),roofLine(848,447,695,497),roofLine(695,497,463,245)],{fill:'#b85a40'});
      ink2(x,[roofLine(230,497,463,245),roofLine(463,245,695,497),roofLine(695,497,230,497)],{fill:'#dc8460'});
      ink2(x,['M402 208L402 160','M402 160L450 160','M450 160L450 208','M450 208L402 208'],{fill:'#ffc35c',w:8})},[480,236]]]},
  sunset:{name:'노을',view:[310,-5,340,225],parts:[
    ['head',x=>{for(let k=0;k<7;k++){const a=Math.PI*(1.04+k*.153),c=Math.cos(a),q=Math.sin(a);ink2(x,[`M${480+c*118} ${172+q*118}L${480+c*164} ${172+q*164}`],{w:11})}},[480,176],'shine',0],
    ['head',x=>{ink2(x,['M396 176C396 56 564 56 564 176','M564 176L396 176'],{fill:'#ffb04e'});ink2(x,['M324 208C370 190 420 208 480 198','M480 198C540 188 590 210 636 202'])},[480,190]],
    ['face',x=>{cheeks(x,'255,104,52',.5);both(x,()=>{for(const [a,b,r] of [[378,444,10],[408,462,8],[428,446,6],[392,478,6]]){x.save();x.shadowColor='#ffb04e';x.shadowBlur=8;x.fillStyle='#fff3cf';x.beginPath();x.moveTo(a,b-r);for(const [p,q] of [[r*.7,0],[0,r],[-r*.7,0],[0,-r]])x.quadraticCurveTo(a,b,a+p,b+q);x.fill();x.restore()}})},[480,462]]]},
  ribbon:{name:'리본',view:[250,20,390,270],parts:[
    ['head',x=>ink2(x,['M326 304C330 104 630 104 634 304'],{w:24,col:'#c9553f'}),[480,200]],
    ['head',x=>{x.save();x.translate(402,150);x.rotate(-.35);for(const m of [-1,1])ink2(x,[`M${m*8} 14L${m*52} 96`]);
      for(const m of [-1,1])ink2(x,[`M0 0C${m*50} -96 ${m*142} -84 ${m*128} -4`,`M${m*128} -4C${m*136} 72 ${m*50} 78 0 0`],{fill:'#e0705a'});
      ink2(x,['M-24 -22L24 -22','M24 -22L24 26','M24 26L-24 26','M-24 26L-24 -22'],{fill:'#c9553f'});x.restore()},[402,150],'swing',0],
    ['face',x=>cheeks(x,'255,125,120',.32),[480,462]]]},
  star:{name:'별빛',view:[388,-30,190,180],parts:[[282,250,36,'#ffe9b8'],[338,120,50,'#ffc766'],[482,52,62,'#ffd98a'],[622,122,46,'#ffc766'],[682,246,38,'#ffe9b8']].map(([a,b,r,f],i)=>['head',x=>plump(x,a,b,r,f),[a,b],'pop',i*.21])}
};
/* 한 번 그려 둔 조각을 얼굴에 맞춰 옮기기만 함 */
const PIECE=1.6;
function piece(p){
  if(p.img)return p.img;
  const W=1000,H=820,ox=20,oy=220,c=canvas(W*PIECE,H*PIECE),x=c.getContext('2d');x.scale(PIECE,PIECE);x.translate(ox,oy);p[1](x);
  const t=canvas(W/4,H/4),y=t.getContext('2d');y.drawImage(c,0,0,t.width,t.height);const d=y.getImageData(0,0,t.width,t.height).data;let a=1e4,b=1e4,e=0,f=0;
  for(let j=0,q=3;j<t.height;j++)for(let i=0;i<t.width;i++,q+=4)if(d[q]){a=Math.min(a,i);b=Math.min(b,j);e=Math.max(e,i);f=Math.max(f,j)}
  a=Math.max(0,a-2)*4;b=Math.max(0,b-2)*4;e=Math.min(W,(e+3)*4);f=Math.min(H,(f+3)*4);
  const o=canvas((e-a)*PIECE,(f-b)*PIECE);o.getContext('2d').drawImage(c,-a*PIECE,-b*PIECE);c.width=c.height=1;
  return p.img={o,x:a-ox,y:b-oy,w:e-a,h:f-b};
}
function wear(c,g,kind,t){
  const x=c.getContext('2d'),s=g.eye/120,sec=still?0:t/1000;
  for(const p of FX[kind].parts){
    const [where,,[px,py],move,ph=0]=p,im=piece(p);x.save();
    x.translate(...(where==='head'?g.mid:g.n));x.rotate(g.ang);x.scale(s,s);x.translate(-480,where==='head'?-408:-462);
    if(move&&!still){
      x.translate(px,py);
      if(move==='twitch'){const q=(sec*.5+ph)%1;if(q<.16)x.rotate(Math.sin(q/.16*Math.PI*2)*.09)}
      if(move==='swing')x.rotate(Math.sin((sec*.8+ph)*Math.PI*2)*.045);
      if(move==='rise'){const q=(sec*.4+ph)%1;x.translate(Math.sin(q*6)*6,18-q*46);x.globalAlpha=Math.min(1,q*5,(1-q)*3)*.6+.4}
      if(move==='shine'){const q=1+Math.sin(sec*2.4)*.035;x.scale(q,q)}
      if(move==='pop'){const q=1+Math.sin((sec*.7+ph)*Math.PI*2)*.1;x.scale(q,q);x.rotate(Math.sin((sec*.5+ph)*Math.PI*2)*.12)}
      x.translate(-px,-py);
    }
    x.drawImage(im.o,im.x,im.y,im.w,im.h);x.restore();
  }
}
/* 효과 버튼 */
['',...Object.keys(FX)].forEach(k=>{
  const b=document.createElement('button'),c=canvas(104,104),x=c.getContext('2d');
  if(k){const [a,d,w,h]=FX[k].view,s=94/Math.max(w,h);x.translate(52,52);x.scale(s,s);x.translate(-a-w/2,-d-h/2);if(k==='star')FX.star.parts[2][1](x);else FX[k].parts.forEach(p=>p[1](x))}
  else{x.strokeStyle=CR;x.lineWidth=6;x.lineCap='round';x.beginPath();x.arc(52,52,26,0,7);x.moveTo(34,70);x.lineTo(70,34);x.stroke()}
  b.append(c);b.setAttribute('aria-label',k?FX[k].name+' 효과':'효과 없음');b.setAttribute('aria-pressed',k===effect);
  b.onclick=()=>{effect=k;[...$('fx').children].forEach(e=>e.setAttribute('aria-pressed',e===b))};$('fx').append(b);
});
[...$('beauty').children].forEach(b=>b.onclick=()=>{beauty=+b.dataset.b;[...$('beauty').children].forEach(e=>e.setAttribute('aria-pressed',e===b))});
function showPick(){
  picked=[];$('picks').innerHTML='';
  shots.forEach((s,i)=>{
    const b=document.createElement('button');b.innerHTML=`<img src="${s.url}" alt="${i+1}번째 컷">`;
    b.onclick=()=>{const k=picked.indexOf(i);if(k>=0)picked.splice(k,1);else if(picked.length<4)picked.push(i);mark()};
    $('picks').append(b);
  });
  mark();show('pick');
}
function mark(){
  [...$('picks').children].forEach((b,i)=>{
    const k=picked.indexOf(i);b.setAttribute('aria-pressed',k>=0);b.querySelector('b')?.remove();
    if(k>=0){const n=document.createElement('b');n.textContent=k+1;b.append(n)}
  });
  $('pickInfo').textContent=`원하는 순서대로 눌러주세요 (${picked.length}/4)`;$('toEdit').disabled=picked.length!==4;
}

/* ---------- 필터와 렌즈 (픽셀 처리라 모든 브라우저에서 동일) ---------- */
function fisheye(c,k){
  const w=c.width,h=c.height,x=c.getContext('2d'),a=x.getImageData(0,0,w,h),b=x.createImageData(w,h),s=a.data,d=b.data;
  const cx=w/2,cy=h/2,R2=cx*cx+cy*cy,rim=Math.min(cx,cy)*.98;
  for(let y=0,p=0;y<h;y++)for(let i=0;i<w;i++,p+=4){
    const dx=i-cx,dy=y-cy,r2=dx*dx+dy*dy,f=1-k*(1-r2/R2);
    const q=(Math.round(cy+dy*f)*w+Math.round(cx+dx*f))*4;
    const r=Math.sqrt(r2),shade=r>rim?.04:r>rim*.82?1-.96*((r-rim*.82)/(rim*.18))**2:1;
    d[p]=s[q]*shade;d[p+1]=s[q+1]*shade;d[p+2]=s[q+2]*shade;d[p+3]=255;
  }
  x.putImageData(b,0,0);
}
function blurred(c,n){const t=canvas(Math.max(1,c.width/n|0),Math.max(1,c.height/n|0));t.getContext('2d').drawImage(c,0,0,t.width,t.height);const u=canvas(t.width>>1||1,t.height>>1||1);u.getContext('2d').drawImage(t,0,0,u.width,u.height);t.getContext('2d').drawImage(u,0,0,t.width,t.height);return t}
function color(c){
  if(filter==='none')return;
  const k=amt/100,w=c.width,h=c.height,x=c.getContext('2d');
  if(filter==='soft'||filter==='bright'){
    const glow=blurred(c,filter==='soft'?6:9);
    if(filter==='soft'){x.globalAlpha=.6*k;x.drawImage(glow,0,0,w,h)}
    x.globalCompositeOperation='screen';x.globalAlpha=(filter==='soft'?.45:.55)*k;x.drawImage(glow,0,0,w,h);
    x.globalCompositeOperation='source-over';x.globalAlpha=1;
  }
  const img=x.getImageData(0,0,w,h),d=img.data,rand=rng(7);
  for(let p=0;p<d.length;p+=4){
    let r=d[p],g=d[p+1],b=d[p+2];const l=r*.299+g*.587+b*.114;
    if(filter==='soft'){r+=16*k;g+=10*k;b+=13*k}
    if(filter==='bright'){const sat=1+.25*k,up=26*k;r=l+(r-l)*sat+up;g=l+(g-l)*sat+up;b=l+(b-l)*sat+up}
    if(filter==='film'){
      const sh=1-l/255,gr=(rand()-.5)*55*k;
      r=(l+(r-l)*(1-.3*k))*(1-.12*k)+k*(30+8*l/255)+gr;
      g=(l+(g-l)*(1-.3*k))*(1-.13*k)+k*(22+10*sh)+gr;
      b=(l+(b-l)*(1-.3*k))*(1-.22*k)+k*(20+18*sh)+gr;
    }
    if(filter==='bw'){const v=(l-128)*(1+.45*k)+128+8*k;r=g=b=v}
    if(filter==='warm'){r+=28*k;g+=9*k;b-=20*k}
    if(filter==='cool'){r-=20*k;g+=2*k;b+=28*k}
    d[p]=r;d[p+1]=g;d[p+2]=b;
  }
  x.putImageData(img,0,0);
  if(filter==='film'){
    const v=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.hypot(w,h)/2);
    v.addColorStop(0,'rgba(20,8,0,0)');v.addColorStop(1,`rgba(20,8,0,${.6*k})`);x.fillStyle=v;x.fillRect(0,0,w,h);
  }
}
function photo(n,w,h){
  const key=[n,w,h,filter,amt,lens&&lensAmt].join();if(cache.has(key))return cache.get(key);
  const c=canvas(w,h);cover(c.getContext('2d'),shots[n].canvas,0,0,w,h);
  if(lens)fisheye(c,.65*lensAmt/100);
  color(c);
  if(cache.size>12)cache.clear();cache.set(key,c);return c;
}

/* ---------- 프레임 (600×1800, 1200×1600) ---------- */
function dot(x,px,py,r,col){x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
const INK={wine:['#7a2a22','#fbeedd'],classic:['#f4eee3','#3a2a20'],newyear:['#16223f','#ecd7a4'],retro:['#161514','#f3e9d2']};
function today(){const d=new Date(),two=v=>String(v).padStart(2,'0');return`${two(d.getFullYear()%100)}.${two(d.getMonth()+1)}.${two(d.getDate())}`}
function glow(x,px,py,r,a,col='255,226,160'){
  const g=x.createRadialGradient(px,py,0,px,py,r);
  g.addColorStop(0,`rgba(255,250,232,${a})`);g.addColorStop(.55,`rgba(${col},${a*.75})`);g.addColorStop(1,`rgba(${col},0)`);dot(x,px,py,r,g);
}
function bow(x,px,py,s,a){
  x.save();x.translate(px,py);x.rotate(a);x.scale(s,s);x.strokeStyle='#f7f1e6';x.lineCap='round';x.shadowColor='#0009';x.shadowBlur=8;x.lineWidth=7;
  for(const m of[-1,1]){
    x.beginPath();x.moveTo(0,0);x.bezierCurveTo(m*22,-30,m*58,-22,m*42,0);x.bezierCurveTo(m*30,14,m*10,6,0,0);x.stroke();
    x.beginPath();x.moveTo(0,2);x.bezierCurveTo(m*22,22,m*6,48,m*30,74);x.stroke();
  }
  dot(x,0,0,7,'#fffaf0');x.restore();
}
/* 겨울·심플 프레임 바탕 */
function scenery(x,name,L){
  const {W,H}=L,R=rng(25);x.save();
  const fill=col=>{x.fillStyle=col;x.fillRect(0,0,W,H)};
  if(name==='tree'){
    fill('#0c1a10');x.lineCap='round';
    const greens=['#12301b','#1b4226','#255232','#173a22','#2f6039'];
    for(let i=0;i<W*H/900;i++){
      const px=R()*W,py=R()*H,a=(R()<.5?0:Math.PI)+(R()-.3)*.9,len=40+R()*70;
      x.strokeStyle=greens[R()*greens.length|0];x.lineWidth=2.2;x.beginPath();
      for(let t=0;t<len;t+=7){const qx=px+Math.cos(a)*t,qy=py+Math.sin(a)*t;for(const m of[-1,1]){x.moveTo(qx,qy);x.lineTo(qx+Math.cos(a+m*.8)*16,qy+Math.sin(a+m*.8)*16)}}
      x.moveTo(px,py);x.lineTo(px+Math.cos(a)*len,py+Math.sin(a)*len);x.stroke();
    }
    for(let i=0;i<W*H/3000;i++){const px=R()*W,py=R()*H,g=x.createRadialGradient(px,py,0,px,py,11);g.addColorStop(0,'#fffbe8');g.addColorStop(.2,'#ffdf8fcc');g.addColorStop(1,'#ffdf8f00');dot(x,px,py,11,g)}
  }else if(name==='gold'){
    fill('#3a220c');for(let i=0;i<W*H/5000;i++)glow(x,R()*W,R()*H,10+R()*R()*44,.25+R()*.6,'255,184,80');
  }else if(name==='red'){
    fill('#6e151b');for(let py=20,i=0;py<H;py+=34,i++)for(let px=20+(i%2)*17;px<W;px+=34)dot(x,px,py,4,'#8d2730');
  }else if(name==='green'){
    fill('#3b432d');x.strokeStyle='#e7dcc4';x.lineWidth=3;x.strokeRect(18,18,W-36,H-36);x.lineWidth=1;x.strokeRect(28,28,W-56,H-56);
  }else if(name==='candy'){
    fill('#f1e6d2');x.fillStyle='#7c1b22';for(let px=-H;px<W+H;px+=56){x.beginPath();x.moveTo(px,0);x.lineTo(px+28,0);x.lineTo(px+28-H*.35,H);x.lineTo(px-H*.35,H);x.fill()}
    x.fillStyle='#f1e6d2';x.fillRect(30,30,W-60,H-60);
  }else if(name==='night'){
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1230');g.addColorStop(1,'#32477a');fill(g);
    for(let i=0;i<W*H/2200;i++)dot(x,R()*W,R()*H,1+R()*R()*6,`rgba(255,255,255,${.3+R()*.7})`);
  }else if(name==='pink'){
    fill('#c9a39b');for(let i=0;i<70;i++){const px=R()*W,py=R()*H,r=60+R()*180,g=x.createRadialGradient(px,py,0,px,py,r),col=['#f7dcdc','#d9788a','#3a2428','#fff1ea'][R()*4|0];g.addColorStop(0,col+'dd');g.addColorStop(1,col+'00');dot(x,px,py,r,g)}
  }else fill(name==='white'?'#fdfcf9':'#111');
  x.restore();
}
const SAY={gold:'golden night, golden us',green:'the quiet season',candy:'sweet little us',pink:'soft days with you',black:'AFTER DARK'};
function say(x,s,px,py,font,col,gap=0,al='center'){x.font=font;x.letterSpacing=gap+'px';x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;x.fillText(s,px+(al==='center'?gap/2:0),py);x.letterSpacing='0px'}
function pill(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function holes(x,L,col,edge){
  const quad=L.W>600,w=quad?34:28,h=quad?46:38,m=quad?20:15,n=Math.round(L.H/(quad?80:72)),s=L.H/n;
  for(let i=0;i<n;i++)for(const px of [m,L.W-m-w]){pill(x,px,i*s+(s-h)/2,w,h,7);x.fillStyle=col;x.fill();if(edge){x.strokeStyle=edge;x.lineWidth=1.5;x.stroke()}}
}
function filmArt(x,name){
  const L=LAYOUT[layout],{W,H}=L,quad=W>600,k=quad?1.4:1,top=quad?88:54,main=quad?H-80:H-88,sub=quad?H-32:H-36,d=today();
  const f=(n,fam,st='')=>`${st} ${Math.round(n*k)}px ${fam}`;
  if(name==='film35'){
    x.fillStyle='#15110e';x.fillRect(0,0,W,H);holes(x,L,'#efe3cd');
    say(x,'ZIP.ONGI 400',W/2,top,f(29,'UB,sans-serif'),'#f2a33c',2*k);
    say(x,'SAFETY MOMENT ▸ '+d,W/2,(main+sub)/2,f(23,'PT,sans-serif'),'#f2a33c',3*k);
    if(!quad)L.pos.slice(1).forEach(([a,b],i)=>{say(x,'▸ '+(i+1),a+6,b-20,'700 20px PT','#f2a33c',0,'left');say(x,(i+1)+'A',a+L.w-34,b-20,'700 20px PT','#f2a33c',0,'left')});
  }else if(name==='nega'){
    const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#c8652c');g.addColorStop(.5,'#a84a1e');g.addColorStop(1,'#d07a3a');x.fillStyle=g;x.fillRect(0,0,W,H);holes(x,L,'#ffe9c6','#7a3010');
    say(x,'warm negative',W/2,top+4*k,f(23,'BD,sans-serif'),'#ffe9c6');say(x,'zip.ongi',W/2,main,f(50,'IS,serif','italic'),'#ffe9c6');say(x,d,W/2,sub+4,f(20,'PT,sans-serif'),'#ffe9c6',4*k);
  }else{
    x.fillStyle='#ece0c8';x.fillRect(0,0,W,H);
    say(x,'found in the drawer',W/2,top,f(40,'IS,serif','italic'),'#5b4030');say(x,'zip.ongi',W/2,(main+sub)/2,f(58,'IS,serif','italic'),'#5b4030');
  }
}
/* 필름 질감: 입자, 먼지, 긁힌 자국 */
const GRAIN=(()=>{const c=canvas(256,256),x=c.getContext('2d'),i=x.createImageData(256,256),R=rng(5);for(let p=0;p<i.data.length;p+=4){i.data[p]=i.data[p+1]=i.data[p+2]=R()<.5?0:255;i.data[p+3]=R()*42}x.putImageData(i,0,0);return c})();
function texture(x,L,name){
  const {W,H}=L,R=rng(name.length*31+name.charCodeAt(0)),light=['classic','white','candy','print'].includes(name);
  x.fillStyle=x.createPattern(GRAIN,'repeat');x.fillRect(0,0,W,H);
  for(let i=0;i<W*H/16000;i++)dot(x,R()*W,R()*H,.6+R()*1.7,light?`rgba(90,60,40,${.2+R()*.4})`:`rgba(255,240,215,${.2+R()*.5})`);
  x.strokeStyle=light?'#7a5a4055':'#fff0d555';x.lineWidth=1.2;
  for(let i=0;i<5;i++){const a=R()<.5?R()*50:W-R()*50,b=R()*H;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+R()*14-7,b+60,a+R()*8-4,b+120+R()*200);x.stroke()}
}
function frameArt(x,name){
  x.save();const L=LAYOUT[layout],{W,H,w,h}=L,quad=layout==='quad',k=quad?1.4:1;
  if(GROUPS['필름'][name])filmArt(x,name);
  else if(name==='wine'||!INK[name]){
    if(INK[name]){x.fillStyle=INK[name][0];x.fillRect(0,0,W,H)}else scenery(x,name,L);
    L.pos.forEach(([a,b])=>{if(name==='tree'){x.fillStyle='#f7f1e6';x.fillRect(a-6,b-6,w+12,h+12)}if(name==='candy'){x.fillStyle='#7c1b22';x.fillRect(a-5,b-5,w+10,h+10)}});
    const ink={white:'#8f1d24',candy:'#7c1b22',green:'#f1e6d2',pink:'#5c1f33'}[name]||'#fff8ec';
    x.save();if(['tree','gold','night','pink'].includes(name)){x.shadowColor=name==='pink'?'#fff':'#000b';x.shadowBlur=12}
    say(x,today(),W/2,quad?H-64:H-62,`italic ${Math.round(42*k)}px IS,serif`,ink,2);
    if(SAY[name])say(x,SAY[name],W/2,quad?(name==='candy'?98:90):name==='candy'?68:name==='green'?66:56,({gold:`italic ${Math.round(36*k)}px BM,serif`,candy:`${Math.round(38*k)}px SH,serif`,pink:`${Math.round(38*k)}px SH,serif`,black:`${Math.round(33*k)}px CC,sans-serif`}[name]||`italic ${Math.round(42*k)}px IS,serif`),ink);
    x.restore();
  }else wordArt(x,name);
  texture(x,L,name);x.restore();
}
function wordArt(x,name){
  const {W,H}=LAYOUT[layout],quad=layout==='quad',k=quad?1.4:1,[paper,ink]=INK[name],date=today();
  const top=quad?88:54,main=quad?H-80:H-88,sub=quad?H-30:H-28;
  const text=(s,y,font,gap=0,col=ink)=>{x.font=font.replace(/(\d+)px/,(_,n)=>Math.round(n*k)+'px');x.letterSpacing=gap*k+'px';x.fillStyle=col;x.fillText(s,W/2+gap*k/2,y)};
  x.fillStyle=paper;x.fillRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle';
  if(name==='classic'){
    text('A MOMENT TO REMEMBER',top,'24px PT,sans-serif',5.5);
    text('zip.ongi',main,'italic 68px IS,serif');
    text('EST. 2026 · '+date,sub,'20px PT,sans-serif',5);
  }else if(name==='newyear'){
    for(const [a,b,s] of [[.1,.031,.9],[.9,.027,.6],[.05,.139,.5],[.95,.25,.6],[.047,.362,.4],[.107,.96,.7],[.9,.978,.9],[.95,.933,.4]]){
      const px=a*W,py=b*H,r=20*s;x.fillStyle=ink;x.beginPath();x.moveTo(px,py-r);
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]])x.quadraticCurveTo(px,py,px+dx*r,py+dy*r);x.fill();
    }
    text('HELLO, 2027',top,'41px BM,serif',5);
    text('Good things ahead',main,'italic 40px BM,serif');
    text(date,sub,'19px BM,serif',4);
  }else{
    text('PHOTO DIARY',top,'48px DK,monospace',0,'#f2c14e');
    text('KEEP THIS MOMENT',main,'28px Helvetica,Arial,sans-serif',5);
    text(date,sub,'28px DK,monospace',0,'#f2c14e');
  }
  x.letterSpacing='0px';
}
function render(c,S){
  const L=LAYOUT[layout],{W,H,w,h}=L,x=c.getContext('2d');c.width=W*S;c.height=H*S;x.scale(S,S);
  if(S===1)x.drawImage(paper(frame),0,0);else frameArt(x,frame);
  L.pos.forEach(([px,py],i)=>x.drawImage(photo(picked[i],Math.round(w*S),Math.round(h*S)),px,py,w,h));
  if(frame==='tree')L.pos.forEach(([a,b],i)=>bow(x,i%2?a+w-4:a+4,b+2,layout==='strip'?.8:1.1,i%2?.25:-.25));
  if(frame==='print')L.pos.forEach(([a,b])=>{x.save();x.shadowColor='#2a0a00';x.shadowBlur=7;say(x,"'"+today().replace(/\./g,' '),a+w-18,b+h-26,`${layout==='quad'?34:28}px DK,monospace`,'#ff9a3c',0,'right');x.restore()});
  drawStickers(x);
}
/* 편집 중에는 마지막 프레임 바탕을 다시 그리지 않고 재사용 */
let lastPaper={};
function paper(name){const L=LAYOUT[layout],key=name+layout;if(lastPaper.key!==key){const c=canvas(L.W,L.H);frameArt(c.getContext('2d'),name);lastPaper={key,c}}return lastPaper.c}
/* 프레임 탭: 묶음을 고르면 그 안의 프레임 위쪽을 작게 보여줌 */
let group='기본';
function frameThumbs(){
  const L=LAYOUT[layout],list=Object.entries(GROUPS[group]);$('frames').innerHTML='';$('frames').classList.toggle('many',list.length>4);
  [...$('groups').children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===group));
  for(const [k,label] of list){
    const b=document.createElement('button'),c=canvas(152,160),x=c.getContext('2d'),s=c.width/L.W;
    x.scale(s,s);frameArt(x,k);x.fillStyle='#c4b5a6';L.pos.forEach(([px,py])=>x.fillRect(px,py,L.w,L.h));
    b.append(c);b.setAttribute('aria-label',label+' 프레임');b.setAttribute('aria-pressed',k===frame);
    b.onclick=()=>{frame=k;[...$('frames').children].forEach(e=>e.setAttribute('aria-pressed',e===b));draw()};$('frames').append(b);
  }
}
Object.keys(GROUPS).forEach(g=>{const b=document.createElement('button');b.textContent=g;b.onclick=()=>{group=g;frameThumbs()};$('groups').append(b)});
/* ---------- 데코 스티커와 글씨 ---------- */
let stickers=[],sel=null,ink='#ffffff';
const PROPS=['hat','antlers','bow','🎄','🎅','⛄','🦌','🎁','🔔','⭐','❄️','🍬','🧦','🕯️','❤️'];
const WORDS=['Merry Christmas','Happy Holidays','Let it snow','Joy','Love','Our December'];
function ribbon(x,pts,c){x.fillStyle=c;x.beginPath();x.moveTo(...pts[0]);for(let i=1;i<pts.length;i+=3)x.bezierCurveTo(...pts[i],...pts[i+1],...pts[i+2]);x.fill()}
/* 100x100 안에 그리는 소품 */
function prop(x,kind){
  if(kind==='hat'){
    ribbon(x,[[-40,24],[-34,-20],[-10,-44],[14,-36],[34,-28],[40,-6],[42,14],[30,0],[24,-6],[18,-8],[24,2],[30,14],[32,24]],'#c4201c');
    x.fillStyle='#fffaf2';x.beginPath();x.roundRect?x.roundRect(-46,18,84,22,11):x.rect(-46,18,84,22);x.fill();dot(x,42,18,11,'#fffaf2');
  }else if(kind==='antlers'){
    x.strokeStyle='#8a5326';x.lineCap='round';x.lineJoin='round';x.lineWidth=8;
    for(const m of[-1,1]){x.beginPath();x.moveTo(m*14,38);x.quadraticCurveTo(m*18,6,m*34,-16);x.lineTo(m*44,-38);x.moveTo(m*34,-16);x.lineTo(m*18,-34);x.moveTo(m*23,8);x.lineTo(m*47,-4);x.stroke()}
  }else if(kind==='bow'){
    for(const m of[-1,1]){ribbon(x,[[0,-6],[m*20,-38],[m*52,-30],[m*44,-6],[m*38,14],[m*14,8],[0,-6]],'#b81f24');ribbon(x,[[0,-4],[m*6,14],[m*18,28],[m*34,42],[m*24,40],[m*20,44],[m*16,48],[m*10,28],[m*2,14],[0,-4]],'#9a161c')}
    dot(x,0,-5,9,'#d8363a');
  }else{x.font='78px "Apple Color Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(kind,0,5)}
}
function drawStickers(x){
  for(const k of stickers){
    x.save();x.translate(k.x,k.y);x.rotate(k.a);
    if(k.text){
      x.font=`italic ${k.size}px IS,GB,serif`;x.textAlign='center';x.textBaseline='middle';
      x.shadowColor=k.ink==='#3f2010'?'#fff':'#000a';x.shadowBlur=8;x.fillStyle=k.ink;x.fillText(k.text,0,0);
      k.w=x.measureText(k.text).width+k.size*.3;k.h=k.size*1.15;
    }else{x.scale(k.size/100,k.size/100);prop(x,k.kind);k.w=k.h=k.size*1.05}
    x.restore();
  }
}
function select(k){sel=k;$('tools').classList.toggle('on',!!k);draw()}
function addSticker(o){
  if(stickers.length>=30)return;
  const L=LAYOUT[layout],n=stickers.length%5;
  const k={x:L.W/2+(n-2)*24,y:L.H*.42+n*30,a:0,size:L.W*(o.text?.13:.22),...o};
  stickers.push(k);select(k);
}
PROPS.forEach(kind=>{
  const b=document.createElement('button'),c=canvas(100,100),x=c.getContext('2d');
  x.translate(50,50);prop(x,kind);b.append(c);b.setAttribute('aria-label','스티커 '+kind);b.onclick=()=>addSticker({kind});$('stickerList').append(b);
});
WORDS.forEach(text=>{const b=document.createElement('button');b.textContent=text;b.onclick=()=>addSticker({text,ink});$('wordList').append(b)});
$('wordAdd').onclick=()=>{const text=$('wordText').value.trim();if(text){addSticker({text,ink});$('wordText').value=''}};
$('wordText').onkeydown=e=>{if(e.key==='Enter')$('wordAdd').click()};
['#ffffff','#ffe2a0','#e0323a','#1f5b33','#3f2010'].forEach((c,i)=>{
  const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label','글자 색 '+(i+1));b.setAttribute('aria-pressed',c===ink);
  b.onclick=()=>{ink=c;[...$('inks').children].forEach(e=>e.setAttribute('aria-pressed',e===b));if(sel?.text){sel.ink=c;draw()}};$('inks').append(b);
});
$('tools').onclick=e=>{
  const op=e.target.dataset.op;if(!op||!sel)return;
  if(op==='del'){stickers.splice(stickers.indexOf(sel),1);return select(null)}
  if(op==='turn')sel.a+=Math.PI/12;else sel.size=Math.max(30,Math.min(LAYOUT[layout].W*.9,sel.size*(op==='big'?1.15:.87)));
  draw();
};
/* 끌어서 옮기기 */
(()=>{
  const c=$('preview');let grab=null;
  const at=e=>{const r=c.getBoundingClientRect(),L=LAYOUT[layout];return[(e.clientX-r.left)*L.W/r.width,(e.clientY-r.top)*L.H/r.height]};
  c.onpointerdown=e=>{
    const [px,py]=at(e);let hit=null;
    for(let i=stickers.length-1;i>=0&&!hit;i--){const k=stickers[i],dx=px-k.x,dy=py-k.y,co=Math.cos(-k.a),si=Math.sin(-k.a);
      if(Math.abs(dx*co-dy*si)<=Math.max(k.w/2,40)&&Math.abs(dx*si+dy*co)<=Math.max(k.h/2,40))hit=k}
    if(hit){grab={dx:px-hit.x,dy:py-hit.y};c.setPointerCapture(e.pointerId)}
    select(hit);
  };
  c.onpointermove=e=>{if(!grab||!sel)return;const [px,py]=at(e),L=LAYOUT[layout];sel.x=Math.max(0,Math.min(L.W,px-grab.dx));sel.y=Math.max(0,Math.min(L.H,py-grab.dy));draw()};
  c.onpointerup=c.onpointercancel=()=>grab=null;
})();
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(e=>{e.setAttribute('aria-selected',e===b);$(e.dataset.tab).hidden=e!==b});
});

let queued=false;
function draw(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(picked.length!==4)return;render($('preview'),1);
  if(sel){const x=$('preview').getContext('2d');x.save();x.translate(sel.x,sel.y);x.rotate(sel.a);x.setLineDash([14,9]);x.lineWidth=4;x.strokeStyle='#fff';x.shadowColor='#000';x.shadowBlur=4;x.strokeRect(-sel.w/2,-sel.h/2,sel.w,sel.h);x.restore()}
})}
function options(id,map,get,set){
  for(const [k,label] of Object.entries(map)){
    const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',k===get());
    b.onclick=()=>{set(k);[...$(id).children].forEach(e=>e.setAttribute('aria-pressed',e===b));draw()};
    $(id).append(b);
  }
}
function labels(){$('amtV').textContent=amt+'%';$('lensV').textContent=lensAmt+'%';$('amtBox').hidden=filter==='none';$('lensBox').hidden=!lens}
options('filters',FILTERS,()=>filter,v=>{filter=v;labels()});
labels();
$('amt').oninput=e=>{amt=+e.target.value;labels();draw()};
$('lensAmt').oninput=e=>{lensAmt=+e.target.value;labels();draw()};
$('lens').onclick=()=>{lens=!lens;$('lens').setAttribute('aria-pressed',lens);labels();draw()};

/* ---------- 화면 이동 ---------- */
$('start').onclick=()=>show('layout');
document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{layout=b.dataset.l;clearShots();show('method')});
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{clearShots();show(b.dataset.go)});
$('useCam').onclick=startCam;
$('useUp').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('upload').click()}};
$('methodBack').onclick=()=>{const phone=!$('phone').hidden;clearShots();if(!phone)show('layout')};
[...$('timers').children].forEach(b=>b.onclick=()=>{timer=+b.dataset.t;[...$('timers').children].forEach(e=>e.setAttribute('aria-pressed',e===b))});
$('go').onclick=()=>{if($('s-shoot').classList.contains('ready'))shoot();else skip=true};
$('quit').onclick=$('again').onclick=()=>{clearShots();show('method')};
$('home').onclick=()=>{clearShots();show('start')};
$('snap').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!await addFile(f))$('msg').textContent='사진을 열지 못했어요. 다시 찍어주세요.';
  if(shots.length>=8)showPick();else phoneCount();
};
$('enough').onclick=showPick;
$('upload').onchange=async e=>{
  const files=[...e.target.files].slice(0,8);e.target.value='';
  if(files.length<4){$('msg').textContent='사진을 4장 이상 골라주세요.';return}
  clearShots();for(const f of files)await addFile(f);
  if(shots.length<4){$('msg').textContent='열지 못한 사진이 있어요. 30MB 이하의 JPG나 PNG를 사용해주세요.';return}
  showPick();
};
const FACES=['italic 40px IS','40px BM','italic 40px BM','40px SH','40px BD','40px UB','40px CC','40px PT','700 40px PT','40px DK'];
const fontsReady=()=>Promise.race([Promise.all(FACES.map(f=>document.fonts.load(f,'Aa1 오늘의 우리 오래도록 기억할 순간'))).catch(()=>{}),sleep(3000)]);
$('toEdit').onclick=()=>{show('edit');frameThumbs();draw();fontsReady().then(()=>{lastPaper={};frameThumbs();draw()})};
$('back').onclick=showPick;$('edit').onclick=()=>show('edit');

/* ---------- 저장/인쇄 ---------- */
let downloads=null,out=null;
if(window.claude?.use)claude.use('downloads').then(d=>downloads=d).catch(()=>{});
if(window.claude)$('print').hidden=true;
$('done').onclick=async()=>{
  select(null);
  $('done').disabled=true;await fontsReady();out=canvas(1,1);render(out,LAYOUT[layout].out);
  const u=out.toDataURL('image/jpeg',.95);$('result').src=u;document.querySelectorAll('#sheet img').forEach(i=>i.src=u);
  $('sheet').className=layout==='quad'?'one':'';$('done').disabled=false;show('out');
};
$('save').onclick=()=>out.toBlob(async blob=>{
  const filename='zip-ongi.png';
  try{
    if(downloads)await downloads.save({filename,data:blob});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click()}
  }catch(_){$('outInfo').textContent='저장하지 못했어요. 사진을 길게 누르거나 마우스 오른쪽 버튼을 눌러주세요.'}
});
$('print').onclick=()=>print();
addEventListener('pagehide',stopCam);
