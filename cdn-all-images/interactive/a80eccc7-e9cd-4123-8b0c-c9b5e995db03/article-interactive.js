/* রাষ্ট্রক্ষমতার সুরতহাল: one crowd of lights, moved by the article's own words.
   Add this script to the article page. It does nothing on any other page.
   A bar fixed to the top of the site is detected; to set its height yourself,
   put data-top="60" (pixels) on the script tag. */
(()=>{
'use strict';
const me=document.currentScript, forcedTop=me&&me.dataset.top;

function run(){
const nfc=s=>s.normalize('NFC');
const first=[...document.querySelectorAll('p')].find(p=>nfc(p.textContent).includes(nfc('০০১ থেকে ২০২৬')));
if(!first||document.querySelector('.lm-slot'))return;
const root=first.parentElement;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const bn=n=>n.toLocaleString('en-IN').replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const TAU=Math.PI*2, ALL=6091, N=10000, SPARKS=260;

/* Colours keep one meaning throughout: red = the killed or targeted, ink = state power,
   amber = the mourned (and the added deaths), greys = everyone else. */
const C={
  red:[.79,.19,.13,1], rose:[.86,.52,.45,.7], ink:[.07,.19,.24,1], crowd:[.50,.48,.45,.85],
  pale:[.60,.56,.51,.42], ghost:[.50,.47,.43,.13], amber:[.90,.57,.09,1]
};

/* ---------- drawing with lights ----------
   Each picture is drawn once as flat shapes, then filled with evenly spaced lights.
   Units: (0,0) is the middle of the stage, y runs from -1 to 1, x from -X to X. */
const put=(b,x,y,s,c,k=0)=>{b.x.push(x);b.y.push(y);b.s.push(s);b.c.push(c);b.k.push(k)};
const hash=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
const wide=(u,max=1.5)=>Math.min(max,u.w/2/u.R);
const board=document.createElement('canvas'),pen=board.getContext('2d',{willReadFrequently:true});
/* parts: [colour (null cuts away), draw, group]; exact = use precisely this many lights */
function picture(b,u,parts,exact,most=N){
  const q=2,w=Math.ceil(u.w*q),h=Math.ceil(u.h*q);
  board.width=w;board.height=h;pen.setTransform(u.R*q,0,0,u.R*q,w/2,h/2);pen.lineCap=pen.lineJoin='round';
  parts.forEach((p,i)=>{pen.save();if(p[0])pen.fillStyle=pen.strokeStyle=`rgb(${(i+1)*6},0,0)`;else{pen.fillStyle=pen.strokeStyle='#000';pen.globalCompositeOperation='destination-out'}p[1](pen);pen.restore()});
  const d=new Uint32Array(pen.getImageData(0,0,w,h).data.buffer),top=0xff000000;
  const id=i=>{const v=d[i];return v>=top&&(v&0xffff00)===0&&(v&255)%6===0&&d[i-1]===v&&d[i+1]===v?(v&255)/6:0};
  let area=0;for(let i=0;i<d.length;i++)if(d[i]>=top)area++;
  const n=exact||Math.min(most,Math.floor(area/(q*q)/(2.05*2.05*.866)));
  let cell=Math.sqrt(area/n/.866)*(exact?1:1.005),out=[];
  for(let tries=0;tries<30;tries++,cell*=.985){
    out=[];let row=0;
    for(let y=cell/2;y<h;y+=cell*.866,row++)for(let x=(row%2?.5:1)*cell;x<w-1;x+=cell){const k=id((y|0)*w+(x|0));if(k)out.push(x/q,y/q,k-1)}
    if(!exact||out.length>=n*3)break;
  }
  const have=out.length/3,m=Math.min(n,have),s=Math.max(1.4,cell/q*.9);
  for(let i=0;i<m;i++){const k=Math.floor(i*have/m)*3,p=parts[out[k+2]];put(b,u.x+out[k],u.y+out[k+1],s,p[0],p[2]||0)}
}
/* smooth closed outline through points */
function blob(g,pts){
  const n=pts.length;g.beginPath();
  for(let i=0;i<n;i++){const p=pts[i],r=pts[(i+1)%n],mx=(p[0]+r[0])/2,my=(p[1]+r[1])/2;i?g.quadraticCurveTo(p[0],p[1],mx,my):g.moveTo(mx,my)}
  g.quadraticCurveTo(pts[0][0],pts[0][1],(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);g.closePath();
}
const poly=(g,pts)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
const limb=(g,w,...pts)=>{g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
/* never thinner than a row of lights, however small the stage */
const thin=(u,w)=>Math.max(w,2.6/u.R);
const oval=(g,x,y,a,b)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill()};
const round=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const HALF=[[.03,-.83],[.045,-.79],[.10,-.772],[.155,-.745],[.172,-.62],[.182,-.47],[.176,-.415],[.142,-.42],[.137,-.50],[.12,-.63],[.108,-.52],[.118,-.42],[.112,-.22],[.09,-.05],[.105,0],[.032,0],[.034,-.2],[.012,-.40]];
const BODY=HALF.concat(HALF.slice().reverse().map(p=>[-p[0],p[1]]));
/* a standing person, feet at (x,y); halo keeps neighbours apart; hollow draws only the outline */
function person(g,x,y,h,opt={}){
  const shapes=f=>{g.beginPath();g.ellipse(0,-.915,.068,.083,0,0,TAU);f();blob(g,BODY);f()};
  g.save();g.translate(x,y);g.scale(h,h);
  if(opt.hollow){g.lineWidth=opt.hollow/h;shapes(()=>g.stroke())}
  else{
    if(opt.halo){g.save();g.globalCompositeOperation='destination-out';g.lineWidth=opt.halo*2/h;shapes(()=>g.stroke());g.restore()}
    shapes(()=>g.fill());
  }
  g.restore();
}
/* head and shoulders */
function bust(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);oval(g,0,-.70,.2,.25);g.fillRect(-.085,-.5,.17,.2);
  g.beginPath();g.moveTo(-.48,0);g.bezierCurveTo(-.48,-.33,-.25,-.36,0,-.38);g.bezierCurveTo(.25,-.36,.48,-.33,.48,0);g.closePath();g.fill();g.restore();
}
/* a body in a shroud seen from the side: head, chest, knees, feet */
function shroud(g,x,y,w){
  g.save();g.translate(x,y);g.scale(w,w);
  g.beginPath();g.moveTo(-.47,.08);g.bezierCurveTo(-.53,.03,-.51,-.085,-.425,-.085);g.bezierCurveTo(-.365,-.085,-.36,-.02,-.325,-.005);
  g.bezierCurveTo(-.30,-.13,-.19,-.155,-.09,-.125);g.bezierCurveTo(.0,-.095,.06,-.07,.13,-.075);g.bezierCurveTo(.2,-.08,.28,-.03,.365,-.01);
  g.bezierCurveTo(.40,-.03,.395,-.14,.445,-.145);g.bezierCurveTo(.50,-.14,.50,-.03,.495,.08);g.closePath();g.fill();
  g.restore();
}
/* cloth ties across the shroud, painted only where the body already is */
function ties(g,x,y,w){
  g.translate(x,y);g.scale(w,w);g.globalCompositeOperation='source-atop';g.lineWidth=Math.max(.014,5/(g.getTransform().a/2));
  [[-.32,-.335],[-.13,-.155],[.1,.08],[.355,.35]].forEach(([p,q])=>{g.beginPath();g.moveTo(p,-.2);g.quadraticCurveTo(p+.02,-.02,q,.1);g.stroke()});
}
/* someone walking with both arms raised to carry a load at height `top` */
function carrier(g,x,y,h,top,step){
  const sh=y-h*.76;oval(g,x,y-h*.915,h*.068,h*.083);limb(g,h*.17,[x,sh+h*.07],[x,y-h*.47]);
  limb(g,h*.06,[x-h*.06,sh+h*.03],[x-h*.17,sh-h*.08],[x-h*.13,top]);limb(g,h*.06,[x+h*.06,sh+h*.03],[x+h*.17,sh-h*.08],[x+h*.13,top]);
  limb(g,h*.085,[x-h*.03,y-h*.46],[x+step*h*.10,y-h*.24],[x+step*h*.13,y-h*.04]);limb(g,h*.085,[x+h*.03,y-h*.46],[x-step*h*.05,y-h*.24],[x-step*h*.17,y-h*.06]);
}
/* someone gripping the bars on either side; `less` shrinks it, to leave an outline */
function captive(g,x,y,h,reach,less=0){
  const w=a=>Math.max(.01,a*h-less),sh=y-h*.75;oval(g,x,y-h*.905,h*.072-less/2,h*.088-less/2);
  limb(g,w(.2),[x,sh+h*.08],[x,y-h*.46]);
  [-1,1].forEach(d=>{limb(g,w(.075),[x+d*h*.08,sh+h*.03],[x+d*reach*.72,sh+h*.24],[x+d*reach*.95,sh+h*.06]);limb(g,w(.095),[x+d*h*.052,y-h*.46],[x+d*h*.06,y-h*.045])});
}
const candle=(g,x,y,h,w)=>{round(g,x-w/2,y-h,w,h,w*.18);g.fill();limb(g,w*.12,[x,y-h],[x,y-h-w*.35])};
const flame=(g,x,y,s)=>{g.beginPath();g.moveTo(x,y-s);g.bezierCurveTo(x+s*.16,y-s*.62,x+s*.36,y-s*.45,x+s*.27,y-s*.17);g.bezierCurveTo(x+s*.2,y+s*.02,x-s*.2,y+s*.02,x-s*.27,y-s*.17);g.bezierCurveTo(x-s*.36,y-s*.45,x-s*.16,y-s*.62,x,y-s);g.fill()};
/* flame lights sway more the higher they are; the glow breathes */
const flicker=(base,tall)=>(u,t,i,o,k)=>{if(k!==9)return;const up=clamp((u.cy+base*u.R-o.y)/(tall*u.R),0,1.4);
  o.x+=Math.sin(t*5.1+o.x*.02+up*2)*up*up*u.R*.035+Math.sin(t*8.3+up*3)*up*u.R*.012;o.y-=Math.sin(t*6.7+o.x*.03)*up*u.R*.02;o.a=.82+.18*Math.sin(t*9+i)};

/* ---------- a figure made of exactly 100 lights: one light is still one person ---------- */
let mini=null;
function crowdOf100(b,u,total,pick){
  if(!mini){const t={x:[],y:[],s:[],c:[],k:[]};
    picture(t,unit(-50,-50,100,100),[[C.red,g=>{oval(g,0,-.70,.2,.24);round(g,-.33,-.40,.66,.80,.17);g.fill();g.fillRect(-.21,.2,.42,.78)}]],100);
    mini=t.x.map((x,i)=>[x/50,t.y[i]/50]).sort((p,q)=>q[1]-p[1])}
  const figs=Math.ceil(total/100);let best={h:0};
  for(let rows=2;rows<9;rows++){const cols=Math.ceil(figs/rows),h=Math.min(u.h*.98/rows,u.w*.99/cols/.44);if(h>best.h)best={h,rows,cols}}
  const{h,rows,cols}=best,cw=Math.min(h*.5,u.w*.99/cols),s=Math.max(1.35,h*.043);
  for(let f=0;f<figs;f++){
    const row=Math.floor(f/cols),inRow=Math.min(cols,figs-row*cols),X=u.cx+(f%cols-(inRow-1)/2)*cw,Y=u.cy+(row-(rows-1)/2)*h;
    for(let j=0;j<100;j++){const i=f*100+j;if(i>=total)break;const p=pick(i);put(b,X+mini[j][0]*h*.45,Y+mini[j][1]*h*.45-(p.up||0)*h*.07,s,p.c)}
  }
}
const people=(from,to)=>(b,u)=>crowdOf100(b,u,ALL,i=>i>=from&&i<to?{c:C.red,up:1}:{c:i<from?C.rose:C.pale});

/* ---------- pieces used by more than one scene ---------- */
const scales=tilt=>(b,u)=>{
  const arm=.64,cs=Math.cos(tilt),sn=Math.sin(tilt),top=-.74,L=[-arm*cs,top-arm*sn],R=[arm*cs,top+arm*sn],drop=.62,heavy=tilt>.1;
  const sw=thin(u,.02),pan=(g,p)=>{limb(g,sw,[p[0],p[1]],[p[0]-.27,p[1]+drop]);limb(g,sw,[p[0],p[1]],[p[0]+.27,p[1]+drop]);g.beginPath();g.ellipse(p[0],p[1]+drop,.3,.13,0,0,Math.PI);g.fill()};
  const frame=heavy?C.crowd:C.amber;
  picture(b,u,[
    [frame,g=>{limb(g,.055,[0,-.9],[0,.86]);round(g,-.34,.86,.68,.11,.04);g.fill();oval(g,0,-.92,.06,.06);limb(g,.06,L,R);pan(g,L);pan(g,R)}],
    [heavy?C.red:C.crowd,g=>person(g,L[0],L[1]+drop-.01,.56)],
    [C.ink,g=>{const x=R[0],y=R[1]+drop-.012,k=heavy?1.35:.85;poly(g,[[x-.13*k,y-.3*k],[x+.13*k,y-.3*k],[x+.2*k,y],[x-.2*k,y]]);g.lineWidth=.045*k;g.beginPath();g.arc(x,y-.34*k,.06*k,0,TAU);g.stroke()}]]);
};
const cage=empty=>(b,u)=>{
  const gap=.58,xs=[-gap,0,gap],edge=gap*1.5,bar=thin(u,.045),all=(g,less)=>xs.forEach(x=>captive(g,x,.86,1.52,gap/2,less));
  picture(b,u,[
    [C.pale,g=>{for(let i=0;i<4;i++)limb(g,bar,[(i-1.5)*.46,-.84],[(i-1.5)*.46,.8]);limb(g,bar,[-.7,-.84],[.7,-.84])}],
    [null,g=>xs.forEach(x=>captive(g,x,.86,1.52,gap/2,-.05))],
    [empty?C.crowd:C.red,g=>all(g,0)],...(empty?[[null,g=>all(g,2*thin(u,.034))]]:[]),
    [null,g=>{for(let i=0;i<4;i++)limb(g,bar+.03,[(i-1.5)*gap,-.95],[(i-1.5)*gap,.9])}],
    [C.ink,g=>{for(let i=0;i<4;i++)limb(g,bar*1.15,[(i-1.5)*gap,-.95],[(i-1.5)*gap,.92]);[-.95,.94].forEach(y=>limb(g,.08,[-edge-.05,y],[edge+.05,y]))}]]);
};

/* ---------- scenes: p = words in the article, n = large text, t = caption ---------- */
const OPEN={n:0,t:'প্রতিটি আলো একজন মানুষ',make:(b,u)=>{
  picture(b,u,[[C.red,g=>person(g,0,.98,1.96)]],ALL);
  /* the first light is the heart; the rest spread outwards from it */
  const hx=u.cx+u.R*.06,hy=u.cy-u.R*.34,o=b.x.map((x,i)=>[Math.hypot(x-hx,b.y[i]-hy),x,b.y[i]]).sort((p,q)=>p[0]-q[0]);
  o.forEach((p,i)=>{b.x[i]=p[1];b.y[i]=p[2]});
}};
const SCENES=[
 {p:'৬০৯১ জন মানুষ',n:ALL,t:'লাশ হয়ে ফিরেছেন, ২০০১ থেকে জুন ২০২৬',
  
  /* the red body is exactly 6,091 lights; grey bearers walk beneath it */
  make:(b,u)=>{const X=wide(u,1.45);picture(b,u,[[C.red,g=>shroud(g,0,-.48,X*1.66)],[C.pale,g=>ties(g,0,-.48,X*1.66)]],ALL);
    const top=-.29,n=Math.round(X*2/.56);b.k.fill(1);picture(b,u,[[C.crowd,g=>{limb(g,.06,[-X*.97,top],[X*.97,top]);for(let i=0;i<n;i++)carrier(g,(i-(n-1)/2)*X*1.8/n,.98,1.12,top,i%2?1:-1)}]],0,N-ALL)},
  tick:(u,t,i,o,k)=>{const x=(o.x-u.cx)/u.R,up=clamp((u.cy+.9*u.R-o.y)/(u.R*.9),0,1);o.y+=(Math.sin(t*2.6)*.012+Math.sin(t*1.3+x*1.2)*.014)*u.R*up;if(!k&&o.y>u.cy+.45*u.R)o.x+=Math.sin(t*2.6+Math.round(x*3))*.02*u.R}},
 {p:'সংখ্যা ১৪০০',n:1400,t:'জুলাই গণ-অভ্যুত্থানে নিহত। প্রতিটি অবয়বে ১০০ জন',make:people(0,1400)},
 {p:'২৯৩ জন',n:293,t:'মব লিঞ্চিংয়ে নিহত। প্রতিটি অবয়বে ১০০ জন',make:people(1400,1693)},
 {p:'শতাধিক মানুষ',n:100,plus:true,t:'বর্তমান সরকারের আমলে নিহত',make:people(1693,1793)},
 {p:'দশ হাজারের বেশি',n:10000,plus:true,t:'বিচারবহির্ভূত হত্যাকাণ্ডসহ। হলুদ: বাড়তি অংশ',
  make:(b,u)=>crowdOf100(b,u,N,i=>({c:i<ALL?C.red:C.amber}))},
 {p:'ফল্গুধারার মতো নাগরিকের রক্ত',n:'রক্তের ফল্গুধারা',t:'পায়ের নিচে বয়ে চলে। এর উৎস কোন ক্ষমতা?',
  /* the Falgu runs unseen beneath the sand: everyday life above, the red river below */
  make:(b,u)=>{const X=wide(u,1.6),n=Math.round(X*2/.42),hs=[.8,.74,.84,.5,.78,.82,.72,.54];
    picture(b,u,[[C.crowd,g=>{for(let i=0;i<n;i++)person(g,(i-(n-1)/2)*.42+(hash(i+3)-.5)*.1,-.12,hs[i%8])}],
      [C.ink,g=>{g.lineWidth=.06;g.beginPath();for(let x=-X;x<=X+.01;x+=.05)g.lineTo(x,-.09+Math.sin(x*4)*.012);g.stroke()}],
      [C.pale,g=>{for(let i=0;i<150;i++)oval(g,(hash(i+.2)-.5)*2*X,.02+hash(i+.6)*.2,.022,.022)}]],0,4200);
    const river=Math.min(5600,Math.round(u.w*u.R*.075));for(let i=0;i<river;i++){const o=stream(u,0,i);put(b,o.x,o.y,Math.max(1.6,u.R*.017),i%5?C.red:C.rose,i+1)}},
  tick:(u,t,i,o,k)=>{if(!k)return;const p=stream(u,t,k-1);o.x=p.x;o.y=p.y;o.a=p.a}},
 {p:'সামাজিক নিরাপত্তা দেবে',n:'প্রতিশ্রুতি',t:'রাষ্ট্র মাথার উপর ছাতা ধরবে',
  make:(b,u)=>{picture(b,u,[
    [C.crowd,g=>person(g,-.17,.98,1.02)],
    [C.ink,g=>{g.beginPath();g.ellipse(0,-.08,.88,.8,0,Math.PI,TAU);g.fill();limb(g,.035,[0,-.96],[0,.42]);limb(g,.035,[0,.42],[.03,.5],[.09,.5],[.12,.43])}],
    [null,g=>{[-.66,-.22,.22,.66].forEach(x=>oval(g,x,-.07,.205,.12));[-.44,.44].forEach(x=>{g.lineWidth=.02;g.beginPath();g.moveTo(0,-.88);g.quadraticCurveTo(x*1.02,-.72,x,-.13);g.stroke()})}]]);
    for(let i=0;i<620;i++)put(b,u.cx+(hash(i)-.5)*2*wide(u)*u.R,u.cy+(hash(i+.5)*1.9-1)*u.R,Math.max(1.5,u.R*.016),C.crowd,5)},
  /* rain falls, and stops at the umbrella */
  tick:(u,t,i,o,k)=>{if(k!==5)return;const x=(o.x-u.cx)/u.R,end=Math.abs(x)<.87?-.09-.8*Math.sqrt(1-(x/.88)**2):.98,q=(hash(i*1.7)+t*(.55+hash(i)*.25)*2/(end+1.02))%1;
    o.y=u.cy+(-1+q*(end+1))*u.R;o.a=smooth(q*8)*smooth((1-q)*12)}},
 {p:'জীবন ও মৃত্যুর বিভীষিকাকে',n:'বাস্তবতা',t:'জীবন ও মৃত্যুর সুতো রাষ্ট্রের হাতে',
  make:(b,u)=>picture(b,u,[
    [C.ink,g=>{round(g,-.62,-.97,1.24,.1,.04);g.fill();round(g,-.07,-1,.14,.2,.04);g.fill()}],
    [C.crowd,g=>{limb(g,thin(u,.022),[-.55,-.87],[-.5,-.2]);limb(g,thin(u,.022),[.55,-.87],[.46,-.34]);limb(g,thin(u,.022),[0,-.8],[0,-.5]);limb(g,thin(u,.022),[-.3,-.87],[-.19,.44]);limb(g,thin(u,.022),[.3,-.87],[.25,.38])},1],
    [C.red,g=>{oval(g,0,-.36,.125,.15);limb(g,.21,[0,-.08],[0,.2]);limb(g,.085,[-.05,-.1],[-.33,.06],[-.5,-.18]);limb(g,.085,[.05,-.1],[.3,-.06],[.46,-.32]);limb(g,.105,[-.05,.25],[-.19,.5],[-.1,.86]);limb(g,.105,[.05,.25],[.25,.46],[.2,.82])},1]]),
  tick:(u,t,i,o,k)=>{const px=u.cx,py=u.cy-.9*u.R,a=k?Math.sin(t*1.5)*.13:Math.sin(t*1.5+.6)*.05,x=o.x-px,y=o.y-py,f=k?Math.sin(t*3)*.012*u.R*(y/u.R):0;
    o.x=px+x*Math.cos(a)-y*Math.sin(a)+f;o.y=py+x*Math.sin(a)+y*Math.cos(a)}},
 {p:'তার নির্দিষ্ট সীমানা আছে',n:'আইনের পাল্লা',t:'বলপ্রয়োগ কতটুকু, আইনে তা মাপা আছে',make:scales(0)},
 {p:'কোনও সীমানা নির্ধারণ করা নেই',n:'সীমানা নেই',t:'পাল্লা হেলে পড়ে ক্ষমতার দিকে',make:scales(.42)},
 {p:'অমনিপোটেন্ট সার্বভৌম ক্ষমতা',n:'সর্বময় ক্ষমতা',t:'তার নিচে নাগরিকের জীবন ও মরণ',
  make:(b,u)=>{const X=wide(u,1.4);picture(b,u,[
    [C.ink,g=>{g.beginPath();g.moveTo(-.46,-1);g.lineTo(.06,-1);g.bezierCurveTo(.06,-.6,.05,-.35,.12,-.2);g.bezierCurveTo(.25,-.02,.62,-.02,.74,.16);g.bezierCurveTo(.8,.25,.79,.31,.78,.35);g.lineTo(-.5,.35);g.bezierCurveTo(-.53,.1,-.44,-.2,-.46,-1);g.fill();
      poly(g,[[-.52,.39],[.8,.39],[.79,.5],[-.06,.5],[-.09,.56],[-.51,.56]])}],
    [null,g=>{for(let i=0;i<5;i++)limb(g,.026,[-.13+i*.012,-.82+i*.15],[.12+i*.03,-.87+i*.15]);limb(g,.02,[-.44,-.72],[-.2,-.72]);for(let i=0;i<7;i++)limb(g,.022,[.1+i*.1,.45],[.1+i*.1,.52])}],
    [C.red,g=>{const n=Math.round(X*2/.25);for(let i=0;i<n;i++)person(g,(i-(n-1)/2)*.25,.99,.43)},1]])},
  /* the boot rises slowly and comes down hard */
  tick:(u,t,i,o,k)=>{const c=(t%4.6)/4.6,up=c<.12?0:c<.75?smooth((c-.12)/.63):1-Math.pow((c-.75)/.25,2.6),x=(o.x-u.cx)/u.R;
    if(!k)o.y+=u.R*(.16-.34*up);else if(x>-.6&&x<.86){const base=u.cy+.99*u.R;o.y=base+(o.y-base)*(1-.42*Math.max(0,1-up*2.2))}}},
 {p:'কাকে বাঁচিয়ে রাখতে চায়',n:'কে বাঁচবে, কে মরবে',t:'সিদ্ধান্ত নেয় রাষ্ট্র',
  make:(b,u)=>{picture(b,u,[0,1,2,3,4].map(i=>[C.crowd,g=>person(g,(i-2)*.43,.94,1.45),i]),0,8000);
    picture(b,u,[[C.ink,g=>{const w=thin(u,.05);g.lineWidth=w;g.beginPath();g.arc(0,-.2,.32,0,TAU);g.stroke();[0,1,2,3].forEach(k=>{const a=k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);limb(g,w,[c*.15,-.2+s*.15],[c*.47,-.2+s*.47])})},8]],0,1900)},
  /* the sight moves from one person to the next */
  tick:(u,t,i,o,k)=>{const seq=[2,0,3,1,4],m=t/1.7,a=seq[Math.floor(m)%5],z=seq[(Math.floor(m)+4)%5],q=t<1.7?1:smooth((m%1)*2.4);
    if(k===8)o.x+=(z+(a-z)*q-2)*.43*u.R;else if(k===a&&q>.85)o.c=C.red}},
 {p:'আমরা বনাম তারা',n:'আমরা বনাম তারা',t:'মাঝখানে একটি দেয়াল ওঠে',
  make:(b,u)=>picture(b,u,[
    [C.crowd,g=>{[-.78,-.52,-.26].forEach(x=>person(g,x,.72,1.2,{halo:.018}));[-.9,-.65,-.39,-.13].forEach(x=>person(g,x,.95,1.2,{halo:.022}))}],
    [C.ink,g=>g.fillRect(.09,-.62,.32,1.57)],
    [null,g=>{const j=thin(u,.03);for(let r=0;r<8;r++){const y=-.62+r*.196;g.fillRect(.06,y-j/2,.38,j);g.fillRect(r%2?.17:.29,y,j,.196)}}],
    [C.red,g=>{person(g,.63,.95,1.12);person(g,.9,.95,1.12)}]])},
 {p:'state of exception',n:'ব্যতিক্রম অবস্থা',t:'‘অপর’ থাকে খাঁচায়, অধিকার বাইরে',make:cage(false)},
 {p:'Living dead',n:'Living dead',t:'দেহ আছে, জীবনের স্বীকৃতি নেই',make:cage(true)},
 {p:'প্রায় ১৪০০ নাগরিক',n:1400,t:'আলোয় গড়া একটি মুষ্টি, জুলাইয়ের শহিদেরা',
  make:(b,u)=>picture(b,u,[
    [C.red,g=>{poly(g,[[-.26,.2],[.27,.2],[.24,.98],[-.22,.98]]);round(g,-.42,-.3,.84,.62,.16);g.fill();for(let i=0;i<4;i++){round(g,-.44+i*.218,-.86+[.05,0,.03,.12][i],.2,.66,.09);g.fill()}}],
    [null,g=>{limb(g,.028,[-.42,-.16],[.42,-.16]);g.lineWidth=.03;round(g,-.52,-.12,.66,.24,.11);g.stroke()}],
    [C.red,g=>{round(g,-.5,-.1,.62,.2,.09);g.fill()}]],1400)},
 {p:'প্রতীকী পুঁজি',n:'প্রতীকী পুঁজি',t:'মৃতদেহ বেদিতে ওঠে, পবিত্রতার আলোয়',
  make:(b,u)=>{const X=wide(u,1.5);picture(b,u,[
    [C.amber,g=>{for(let i=0;i<11;i++){const a=Math.PI*(1.04+i*.092),c=Math.cos(a),s=Math.sin(a),far=Math.min(1.15,Math.abs(X/c)*.98);limb(g,.045,[c*.62,.12+s*.5],[c*far,.12+s*1.08])}},7],
    [C.red,g=>shroud(g,0,.2,1.36)],
    [C.ink,g=>{g.fillRect(-.6,.36,1.2,.17);g.fillRect(-.77,.565,1.54,.17);g.fillRect(-.94,.77,1.88,.19)}]])},
  tick:(u,t,i,o,k)=>{if(k===7){const d=Math.hypot(o.x-u.cx,o.y-u.cy-.12*u.R)/u.R;o.a=.28+.72*Math.pow(.5+.5*Math.sin(d*7-t*2.6),1.6)}}},
 {p:'শরীফ ওসমান হাদির মৃত্যু',n:'একটি মৃত্যু',t:'একটি মোমবাতি, তাকে ঘিরে জমায়েত',
  make:(b,u)=>{const X=wide(u,1.5);picture(b,u,[
    [C.amber,g=>flame(g,0,-.42,.52),9],
    [C.pale,g=>candle(g,0,.7,1.06,.24)],
    [C.crowd,g=>{for(let i=-3;i<4;i++)if(i&&Math.abs(i*.5)<X-.15)bust(g,i*.5,.72,.62)}],
    [null,g=>{for(let i=-3;i<3;i++)if(Math.abs(i*.5+.25)<X-.2)bust(g,i*.5+.25,.985,.81)}],
    [C.ink,g=>{for(let i=-3;i<3;i++)if(Math.abs(i*.5+.25)<X-.2)bust(g,i*.5+.25,1,.74)}]])},
  tick:flicker(-.42,.52)},
 {p:'শোক পালনের সীমানায় রাখা হয়নি',n:'শোকের সীমানা',t:'একজনের জন্য আলো, বাকিরা অন্ধকারে',
  make:(b,u)=>{const X=wide(u,1.45);picture(b,u,[
    [C.amber,g=>{flame(g,-X*.72,-.46,.3);flame(g,X*.72,-.46,.3)},9],
    [C.amber,g=>{shroud(g,0,-.2,X*1.12);candle(g,-X*.72,-.08,.36,.11);candle(g,X*.72,-.08,.36,.11);limb(g,.03,[-X*.95,.02],[X*.95,.02])}],
    [C.pale,g=>{for(let r=0;r<2;r++)for(let c=0;c<3;c++)shroud(g,(c-1)*X*.65,.38+r*.38,X*.58)}]])},
  tick:flicker(-.46,.3)},
 {p:'শোকযোগ্য (Grievable)',n:'কার ছবি টাঙানো হয়?',t:'কিছু মুখ আলোয়, বাকিগুলো মুছে যায়',
  make:(b,u)=>{const X=wide(u,1.5),lit=[1,6],cw=X*2/4,w=Math.min(.64,cw*.86),at=i=>[(i%4-1.5)*cw,i<4?-.5:.5];
    const one=(g,i)=>{const[x,y]=at(i);g.lineWidth=.045;g.strokeRect(x-w/2,y-.42,w,.84);g.save();g.beginPath();g.rect(x-w/2+.06,y-.36,w-.12,.72);g.clip();bust(g,x,y+.36,Math.min(.74,w*1.15));g.restore()};
    picture(b,u,[[C.pale,g=>{for(let i=0;i<8;i++)if(!lit.includes(i))one(g,i)}],[C.amber,g=>lit.forEach(i=>one(g,i))]])}},
 {p:'চরম নীরবতা',n:'নীরবতা',t:'টিভির পর্দায় হতাহতের কোনও খবর নেই',
  make:(b,u)=>picture(b,u,[
    [C.ink,g=>{round(g,-.97,-.5,1.94,1.28,.12);g.fill();limb(g,.035,[0,-.5],[-.42,-.97]);limb(g,.035,[0,-.5],[.36,-.97]);poly(g,[[-.7,.78],[-.56,.78],[-.66,.98],[-.74,.98]]);poly(g,[[.7,.78],[.56,.78],[.66,.98],[.74,.98]])}],
    [null,g=>{round(g,-.84,-.37,1.32,1.02,.12);g.fill();oval(g,.72,-.2,.085,.085);oval(g,.72,.06,.085,.085);for(let i=0;i<4;i++)g.fillRect(.62,.28+i*.08,.2,.035)}],
    [C.crowd,g=>{round(g,-.80,-.33,1.24,.94,.09);g.fill()},4]]),
  /* static, then the picture collapses to a line, a dot, and nothing */
  tick:(u,t,i,o,k)=>{if(k!==4)return;const c=t%7.5,mx=u.cx-.18*u.R,my=u.cy+.14*u.R;
    if(c<2.4){const f=Math.floor(t*13);o.x+=(hash(i+f*.37)-.5)*.05*u.R;o.y+=(hash(i*1.3+f*.61)-.5)*.05*u.R;o.a=.15+hash(i*.7+f*.29)*.95}
    else{const v=smooth((c-2.4)/.28),w=smooth((c-2.75)/.35);o.y=my+(o.y-my)*(1-v*.985);o.x=mx+(o.x-mx)*(1-w*.97);o.a=1-smooth((c-3.15)/.4);if(c>7)o.a=0}}},
 {p:'কয়েকটি পত্রিকা কিনতে',n:'টুকরো সত্য',t:'কয়েকটি পত্রিকা মিলিয়ে সত্যের কাছাকাছি',slow:.5,
  make:(b,u)=>{const X=wide(u,1.35),parts=[],true_=[[2,9],[4,11],[1,6,7,12]];
    [[-X*.45,.03,-.2],[X*.45,.03,.18],[0,.02,-.02]].forEach(([x,y,a],s)=>{
      const on=f=>g=>{g.translate(x,y);g.rotate(a);f(g)},cell=(g,i)=>{const r=Math.floor(i/2);g.fillRect(i%2?.03:-.39,-.24+r*.125,i%5===3?.24:.36,.062)};
      parts.push([null,on(g=>g.fillRect(-.51,-.93,1.02,1.86))],[C.crowd,on(g=>{g.lineWidth=.025;g.strokeRect(-.47,-.89,.94,1.78)})],
        [C.ink,on(g=>{g.fillRect(-.39,-.80,.78,.13);g.fillRect(-.39,-.6,.78,.035);g.fillRect(-.39,-.51,.42,.18)})],
        [C.pale,on(g=>{for(let i=0;i<18;i++)if(!true_[s].includes(i))cell(g,i)})],[C.red,on(g=>true_[s].forEach(i=>cell(g,i)))])});
    picture(b,u,parts)}},
 {p:'Differential allocation of grievability',n:'শোকের অসম বণ্টন',t:'একই মৃত্যু, অসমান আলো',
  make:(b,u)=>{const X=wide(u,1.45),f=X*.52,cs=[[-.36,.62],[-.18,.86],[0,1.05],[.18,.8],[.36,.58]];picture(b,u,[
    [C.amber,g=>cs.forEach(c=>flame(g,-f+c[0]*X*.95,.48-c[1],.27)),9],
    [C.amber,g=>cs.forEach(c=>candle(g,-f+c[0]*X*.95,.48,c[1]-.03,.1))],
    [null,g=>{g.lineWidth=.06;g.beginPath();g.rect(-f-X*.46,.5,X*.92,.4);g.fill()}],
    [C.amber,g=>shroud(g,-f,.74,X*.9)],[C.pale,g=>shroud(g,f,.74,X*.9)]])},
  tick:(u,t,i,o,k)=>{if(k!==9)return;const p=o.x*.05;o.x+=Math.sin(t*5+p)*.014*u.R*(1+Math.sin(o.y*.2));o.a=.75+.25*Math.sin(t*8+p*2)}},
 {p:'৮ জন নিহত',n:8,t:'গোপালগঞ্জ ও মাদারীপুরে সংঘর্ষে নিহত',
  make:(b,u)=>{const X=wide(u,1.6),h=Math.min(1.5,X*2/8/.4);picture(b,u,[[C.red,g=>{for(let i=0;i<8;i++)person(g,(i-3.5)*X*2/8.3,h/2,h)}]])}},
 {p:'সীমানার ভেতরে সীমানা',n:'সীমানার ভেতরে সীমানা',t:'দেশের ভেতরেই আরেকটি দেয়াল',
  make:(b,u)=>{const k=Math.min(1.12,wide(u,1.3)/1.02),iso=(x,z,y=0)=>[(x-z)*.72*k,(x+z)*.42*k-y+.14],
    wall=(g,a,z,h)=>{poly(g,[iso(...a),iso(...z),iso(...z,h),iso(...a,h)])},q=.68,l=-.02,r=.58,ft=.3,bk=-.3;
    const slot_=(g,a,z,h)=>{const n=6;for(let i=1;i<n;i++){const p=[a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n],s=iso(...p),e=iso(...p,h);limb(g,.014,s,e)}};
    const stand=(g,x,z,h)=>{const p=iso(x,z);person(g,p[0],p[1],h,{halo:.012})};
    picture(b,u,[
      [C.ink,g=>{wall(g,[-q,-q],[q,-q],.2);wall(g,[-q,-q],[-q,q],.2)}],
      [C.crowd,g=>[[-.4,-.42],[-.48,-.05],[-.42,.36],[-.2,-.5],[-.25,.05],[-.12,.5]].forEach(p=>stand(g,p[0],p[1],.44))],
      [null,g=>{wall(g,[l,bk],[r,bk],.36);wall(g,[l,bk],[l,ft],.36)}],
      [C.rose,g=>{wall(g,[l,bk],[r,bk],.32);wall(g,[l,bk],[l,ft],.32)}],
      [C.red,g=>[[.18,-.12],[.42,-.12],[.16,.12],[.4,.14]].forEach(p=>stand(g,p[0],p[1],.46))],
      [null,g=>{wall(g,[r,bk],[r,ft],.2);wall(g,[l,ft],[r,ft],.2)}],
      [C.red,g=>{wall(g,[r,bk],[r,ft],.17);wall(g,[l,ft],[r,ft],.17)}],
      [null,g=>{slot_(g,[r,bk],[r,ft],.2);slot_(g,[l,ft],[r,ft],.2);wall(g,[q,-q],[q,q],.13);wall(g,[-q,q],[q,q],.13)}],
      [C.ink,g=>{wall(g,[q,-q],[q,q],.1);wall(g,[-q,q],[q,q],.1)}]])}},
 {p:'প্রশ্নবোধক চিহ্ন',n:'প্রশ্নবোধক চিহ্ন',t:'হাজার হাজার লাশ হাজির থাকে প্রশ্ন হয়ে',
  make:(b,u)=>picture(b,u,[
    [C.red,g=>{g.lineCap='butt';g.lineWidth=.23;g.beginPath();g.arc(0,-.5,.37,Math.PI*1.02,Math.PI*2.28);g.quadraticCurveTo(0,-.03,0,.2);g.stroke()}],
    [C.ink,g=>person(g,0,.99,.68)]])},
 {p:'সিসিফাস কমপ্লেক্স',n:'রাষ্ট্রের সিসিফাস',t:'শত্রু চিহ্নিত করার পাথর, বারবার',
  make:(b,u)=>{const m=hill(u),on=f=>g=>{g.translate(m.ax,m.ay);g.rotate(m.turn);f(g)};picture(b,u,[
    [C.ghost,g=>poly(g,[[m.ax,m.ay],[m.bx,m.by],[m.cx,.97]])],
    [C.ink,g=>{limb(g,.05,[m.ax,m.ay],[m.bx,m.by],[m.cx,.97])}],
    [null,on(g=>{oval(g,.80,-.32,.31,.31)})],
    [C.red,on(g=>{g.beginPath();for(let i=0;i<11;i++){const a=i/11*TAU,r=.27*[1,.92,1.03,.95,1,.9,1.02,.96,.91,1.02,.94][i];g.lineTo(.80+Math.cos(a)*r,-.31+Math.sin(a)*r)}g.closePath();g.fill()}),1],
    [null,on(g=>{limb(g,.02,[.68,-.42],[.78,-.33],[.76,-.2]);limb(g,.02,[.9,-.44],[.95,-.3])})],
    [C.ink,on(g=>{oval(g,.36,-.54,.066,.078);limb(g,.125,[.29,-.41],[.17,-.25]);limb(g,.055,[.31,-.42],[.43,-.36],[.54,-.38]);limb(g,.07,[.17,-.24],[.25,-.13],[.17,-.045]);limb(g,.07,[.16,-.24],[.06,-.15],[-.05,-.045])}),2]])},
  tick:(u,t,i,o,k)=>{if(!k)return;const m=hill(u),c=(t%8)/8,run=m.len-1.12,e=c<.66?smooth(c/.66):c<.74?1:Math.max(0,1-Math.pow((c-.74)/.2,2.1)),R=u.R;
    const go=e*run*R,cs=Math.cos(m.turn),sn=Math.sin(m.turn);
    if(k===1){const X=u.cx+(m.ax+.80*cs+.31*sn)*R,Y=u.cy+(m.ay+.80*sn-.31*cs)*R,a=go/(.27*R),dx=o.x-X,dy=o.y-Y;
      o.x=X+dx*Math.cos(a)-dy*Math.sin(a);o.y=Y+dx*Math.sin(a)+dy*Math.cos(a)}
    else{o.a=c<.76?1:c<.95?0:smooth((c-.95)/.05);if(c<.7)o.y+=Math.sin(t*9)*.006*R}
    o.x+=go*cs;o.y+=go*sn}}
];
/* strands of an underground river; each light keeps to its own strand */
function stream(u,t,i){
  const X=wide(u,1.6),lane=Math.floor(hash(i+.3)*11)/10,q=(hash(i)+t*(.035+.03*hash(lane*31+1)))%1,x=(q*2-1)*X;
  return{x:u.cx+x*u.R,y:u.cy+(.36+lane*.54+Math.sin(x*3.1-t*1.1+lane*2.2)*.055+(hash(i+.9)-.5)*.034)*u.R,a:smooth(q*7)*smooth((1-q)*7)};
}
function hill(u){
  const X=wide(u,1.5),ax=-X*.98,ay=.95,bx=X*.56,by=-.12,cx=X*.94,len=Math.hypot(bx-ax,by-ay);
  return{ax,ay,bx,by,cx,len,turn:Math.atan2(by-ay,bx-ax)};
}

/* ---------- page elements ---------- */
let bg='#fff';
for(let e=root;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(c&&c!=='transparent'&&!/,\s*0\)$/.test(c)){bg=c;break}}
const style=document.createElement('style');
style.textContent=`
.lm-slot{position:relative;clear:both;margin:0 0 10px}
.lm-track{position:absolute;top:0;pointer-events:none;z-index:5}
.lm-stick{position:sticky;overflow:hidden}
.lm-stick canvas{position:absolute;left:0;top:0;transition:opacity .4s}
.lm-bg{position:absolute;top:0;background:${bg};transition:opacity .4s}
.lm-bg::after{content:"";position:absolute;left:0;right:0;top:100%;height:30px;background:linear-gradient(${bg},transparent)}
.lm-cap{position:absolute;transition:opacity .4s}
.lm-c{position:absolute;left:0;right:0;opacity:0;transform:translateY(10px);transition:opacity .38s ease,transform .5s cubic-bezier(.2,.8,.2,1);color:#12303b}
.lm-c.in{opacity:1;transform:none}.lm-c.out{opacity:0;transform:translateY(-8px)}
.lm-beside .lm-c{top:50%;transform:translateY(calc(-50% + 10px))}
.lm-beside .lm-c.in{transform:translateY(-50%)}.lm-beside .lm-c.out{transform:translateY(calc(-50% - 8px))}
.lm-below .lm-c{text-align:center}
.lm-n{font-weight:700;line-height:1.25;color:#c93121;font-variant-numeric:tabular-nums}
.lm-n.word{color:#12303b}
.lm-t{color:#645d55;line-height:1.55}
.lm-hide{position:absolute;pointer-events:auto;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#8a8178;font:20px/1 sans-serif;cursor:pointer}
.lm-hide:hover{background:rgba(0,0,0,.06)}
.lm-off canvas,.lm-off .lm-cap,.lm-off .lm-bg{opacity:0}
.lm-off .lm-hide{background:#c93121;color:#fff}
.lm-k{cursor:pointer;color:inherit;border-radius:2px;padding:.06em 0;-webkit-box-decoration-break:clone;box-decoration-break:clone;
  background:linear-gradient(rgba(201,49,33,.17),rgba(201,49,33,.17)) 0 0/0% 100% no-repeat,linear-gradient(rgba(201,49,33,.55),rgba(201,49,33,.55)) 0 100%/100% 2px no-repeat;
  transition:background-size .55s cubic-bezier(.2,.8,.2,1),color .3s}
.lm-k:hover{color:#c93121}
.lm-k.on{background-size:100% 100%,100% 2px;color:#a82618}
.lm-k:focus-visible,.lm-hide:focus-visible{outline:2px solid #c93121;outline-offset:2px}
.lm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(prefers-reduced-motion:reduce){.lm-c,.lm-k{transition:none}}`;
document.head.append(style);
const make=(tag,cls,parent)=>{const e=document.createElement(tag);e.className=cls;parent.append(e);return e};
const slot=document.createElement('div');slot.className='lm-slot';first.before(slot);
const track=make('div','lm-track',slot),stick=make('div','lm-stick',track),back=make('div','lm-bg',stick),cv=make('canvas','',stick),cap=make('div','lm-cap',stick);
cv.setAttribute('aria-hidden','true');cap.setAttribute('aria-hidden','true');
const hide=make('button','lm-hide',stick);hide.type='button';
const sr=make('div','lm-sr',slot);sr.setAttribute('role','status');
let hidden=false;
const setHidden=v=>{hidden=v;stick.classList.toggle('lm-off',v);hide.textContent=v?'●':'×';hide.setAttribute('aria-label',v?'আলো দেখান':'আলো লুকান');hide.title=v?'আলো দেখান':'আলো লুকান'};
setHidden(false);hide.onclick=()=>setHidden(!hidden);

/* "sticky" needs ancestors that do not create their own scroll area; clip looks identical to hidden */
for(let e=root;e&&e!==document.body;e=e.parentElement){const s=getComputedStyle(e);if(s.overflowX==='hidden'||s.overflowY==='hidden')e.style.overflow='clip'}

/* mark phrases inside the existing text; the wording is not changed */
const marks=[];
SCENES.forEach((s,i)=>{
  const want=nfc(s.p),walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;(n=walk.nextNode());){
    if(n.parentElement.closest('.lm-slot,.lm-k'))continue;
    const text=nfc(n.nodeValue).replace(/\u00a0/g,' '),at=text.indexOf(want);
    if(at<0)continue;
    n.nodeValue=text;const hit=n.splitText(at);hit.splitText(want.length);
    const el=document.createElement('span');el.className='lm-k';el.tabIndex=0;el.setAttribute('role','button');
    hit.replaceWith(el);el.append(hit);marks.push({el,i,y:0});return;
  }
  console.warn('lm: phrase not found:',s.p);
});
marks.sort((a,b)=>a.el.compareDocumentPosition(b.el)&4?-1:1);

/* ---------- layout ---------- */
let VW=0,VH=0,TOP=0,PH=0,side=false,slotY=0,LINE=0,maxScroll=0,dpr=1,openU,mainU,cache={},gatherFrom=0,gatherTo=0;
const unit=(x,y,w,h)=>({x,y,w,h,cx:x+w/2,cy:y+h/2,R:Math.min(w,h)/2});
function barHeight(){
  if(forcedTop!=null&&forcedTop!=='')return +forcedTop||0;
  let h=0;
  for(const e of document.querySelectorAll('header,nav,[class*="header"],[class*="navbar"]')){
    const s=getComputedStyle(e),r=e.getBoundingClientRect();
    if((s.position==='fixed'||s.position==='sticky')&&(parseFloat(s.top)||0)<=2&&s.top!=='auto'&&r.height<160&&r.width>innerWidth*.6)h=Math.max(h,r.height);
  }
  return Math.round(h);
}
function layout(){
  VW=document.documentElement.clientWidth;VH=innerHeight;TOP=barHeight();
  const H=VH-TOP,box=slot.getBoundingClientRect(),text=first.getBoundingClientRect(),room=VW-text.right;
  side=false; /* always above the text, as on a phone: the right side belongs to the site's sidebar */
  const beside=!side&&text.width>=540;
  PH=side?Math.round(clamp(H*.66,380,600)):Math.round(beside?clamp(H*.34,220,320):clamp(H*.38,230,330));
  slot.style.height=PH+'px';
  const pad=side?0:Math.min(20,text.left);
  if(side){
    const w=Math.min(room-72,480),h=Math.min(w,H*.56);
    mainU=unit(text.right+36+(room-72-w)/2,H*.43-h/2,w,h);
    openU=unit(text.left+text.width/2-(PH-96)*.7,8,(PH-96)*1.4,PH-96);
  }else if(beside)openU=mainU=unit(text.left,10,Math.min(text.width*.56,(PH-20)*1.45),PH-20);
  else openU=mainU=unit(text.left,8,text.width,PH-82);
  back.style.display=side?'none':'';
  Object.assign(back.style,{left:text.left-pad+'px',width:text.width+pad*2+'px',height:PH+'px'});
  cap.className='lm-cap '+(beside?'lm-beside':'lm-below');
  cap.dataset.beside=beside?1:'';
  Object.assign(hide.style,{left:text.right-30+'px',top:'4px',display:side?'none':''});
  Object.assign(track.style,{left:-box.left+'px',width:VW+'px',height:'0px'});
  Object.assign(stick.style,{top:TOP+'px',height:H+'px'});
  const sy=scrollY;slotY=slot.getBoundingClientRect().top+sy;
  const end=root.getBoundingClientRect().bottom+sy,doc=document.body.getBoundingClientRect().bottom+sy;
  track.style.height=Math.max(PH,Math.min(end+(side?H*.35:H-PH-10),doc)-slotY)+'px';
  maxScroll=document.documentElement.scrollHeight-VH;
  LINE=side?TOP+H*.5:TOP+PH+(H-PH)*.42;
  marks.forEach(m=>m.y=m.el.getBoundingClientRect().top+sy);
  const lead=(marks.length?marks[0].y:slotY+PH)-slotY;
  gatherFrom=VH-PH*.45;gatherTo=Math.min(gatherFrom-120,LINE-lead+50);
  dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(VW*dpr);cv.height=Math.round(H*dpr);cv.style.width=VW+'px';cv.style.height=H+'px';
  if(gl)gl.viewport(0,0,cv.width,cv.height);
  cache={};placeCap();
  if(cur!==null)setScene(cur,null);
  prepare(++batch,0);
}
let batch=0;
function prepare(id,i){
  if(id!==batch||i>=SCENES.length)return;
  (window.requestIdleCallback||(f=>setTimeout(f,30)))(()=>{if(id!==batch)return;shapeOf(i);prepare(id,i+1)},{timeout:400});
}
function placeCap(){
  const u=cur!==null&&cur>=0?mainU:openU,b=cap.dataset.beside;
  const text=first.getBoundingClientRect(),n=b?46:side?46:32;
  cap.style.setProperty('--n',n+'px');
  if(b)Object.assign(cap.style,{left:u.x+u.w+22+'px',top:'0px',width:text.width-u.w-34+'px',height:PH+'px'});
  else Object.assign(cap.style,{left:u.x+'px',top:u.y+u.h+(side?14:4)+'px',width:u.w+'px',height:'90px'});
}

/* ---------- drawing: WebGL, with plain canvas as a fallback ---------- */
const FL=8,TOTAL=N+SPARKS,buf=new Float32Array(TOTAL*FL);
let gl=null,ctx=null,uRes,uTime;
function initGL(){
  gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl){ctx=cv.getContext('2d');return}
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec4 a;attribute vec4 c;uniform vec3 r;uniform float t;varying vec4 v;varying float e;
    void main(){vec2 p=a.xy+vec2(sin(t*.9+a.w),cos(t*.75+a.w*1.7))*.35;gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);
    float s=a.z*r.z+1.;gl_PointSize=s;e=1./s;v=vec4(c.rgb*c.a,c.a);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec4 v;varying float e;
    void main(){float d=length(gl_PointCoord-.5);gl_FragColor=v*(1.-smoothstep(.5-e*1.5,.5,d));}`));
  gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);
  ['a','c'].forEach((k,i)=>{const l=gl.getAttribLocation(pr,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,FL*4,i*16)});
  uRes=gl.getUniformLocation(pr,'r');uTime=gl.getUniformLocation(pr,'t');
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);gl.viewport(0,0,cv.width,cv.height);
}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
cv.addEventListener('webglcontextrestored',initGL);
function paint(count,t){
  if(gl){
    gl.uniform3f(uRes,cv.width/dpr,cv.height/dpr,dpr);gl.uniform1f(uTime,still?0:t);
    gl.clear(gl.COLOR_BUFFER_BIT);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,count*FL));gl.drawArrays(gl.POINTS,0,count);
  }else{
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,VW,VH);
    for(let i=0,o=0;i<count;i++,o+=FL){ctx.fillStyle=`rgba(${buf[o+4]*255|0},${buf[o+5]*255|0},${buf[o+6]*255|0},${buf[o+7].toFixed(2)})`;
      const s=buf[o+2];if(s>4){ctx.beginPath();ctx.arc(buf[o],buf[o+1],s/2,0,TAU);ctx.fill()}else ctx.fillRect(buf[o]-s/2,buf[o+1]-s/2,s,s)}
  }
}

/* ---------- lights: each one is a small spring ---------- */
const F=()=>new Float32Array(N);
const x=F(),y=F(),vx=F(),vy=F(),s=F(),r=F(),g=F(),b_=F(),a=F(),
      tx=F(),ty=F(),ts=F(),tr=F(),tg=F(),tb=F(),ta=F(),when=F(),stiff=F(),phase=F(),who=new Int32Array(N).fill(-1),next=new Int32Array(N).fill(-1);
for(let i=0;i<N;i++){stiff[i]=52+hash(i+.2)*44;phase[i]=hash(i+.6)*TAU}
const shuffled=Array.from({length:N},(_,i)=>i).sort((p,q)=>hash(p+.4)-hash(q+.4));
const keys=new Float64Array(N);
/* Order points column by column, so each light travels to a nearby place and paths do not tangle */
function inOrder(ids,px,py,n){
  const out=new Int32Array(n),K=16384;
  for(let i=0;i<n;i++)keys[i]=Math.round((px[ids[i]]+4000)*8)*K+i;
  const kx=keys.subarray(0,n).sort();for(let i=0;i<n;i++)out[i]=ids[kx[i]%K];
  const m=Math.ceil(Math.sqrt(n)),tmp=new Float64Array(m);
  for(let from=0;from<n;from+=m){
    const c=Math.min(m,n-from);for(let i=0;i<c;i++)tmp[i]=Math.round((py[out[from+i]]+4000)*8)*K+i;
    const ky=tmp.subarray(0,c).sort(),copy=out.slice(from,from+c);for(let i=0;i<c;i++)out[from+i]=copy[ky[i]%K];
  }
  return out;
}
function shapeOf(i){
  const key=i<0?'open':i;if(cache[key])return cache[key];
  const b={x:[],y:[],s:[],c:[],k:[]};(i<0?OPEN:SCENES[i]).make(b,i<0?openU:mainU);
  b.n=Math.min(N,b.x.length);b.order=inOrder(Array.from({length:b.n},(_,k)=>k),b.x,b.y,b.n);
  return cache[key]=b;
}

let cur=null,shape=null,sceneT=0,clock=0,lastSwitch=-9,gatherK=-1;
function setScene(i,from){
  const fresh=cur===null,changed=cur!==i;cur=i;shape=shapeOf(i);if(changed)sceneT=clock;gatherK=-1;
  const n=shape.n,lit=[],dark=[];
  for(const k of shuffled)(ta[k]>0?lit:dark).push(k);
  const chosen=lit.slice(0,n);
  for(let k=0;chosen.length<n;k++){
    const q=dark[k];chosen.push(q);
    if(a[q]<.03&&from){x[q]=from.x+(hash(q)-.5)*from.w;y[q]=from.y+(hash(q+.1)-.5)*from.h;vx[q]=(hash(q+.2)-.5)*160;vy[q]=(hash(q+.3)-.5)*160}
  }
  next.fill(-1);
  const u=i<0?openU:mainU,slow=i>=0&&SCENES[i].slow||0;
  if(fresh)for(let k=0;k<n;k++)next[k]=k;
  else{const line=inOrder(chosen,x,y,n);for(let k=0;k<n;k++)next[line[k]]=shape.order[k]}
  for(let k=0;k<N;k++){
    const j=next[k];let d=hash(k+.8)*.1;
    if(j>=0&&from)d+=Math.min(.24,Math.hypot(shape.x[j]-from.x,shape.y[j]-from.y)/1800);
    if(slow)d=hash(k+.5)*slow;
    when[k]=still||fresh?0:clock+d;
    if(j<0){/* not needed now: fade where it is */who[k]=-1;ta[k]=0}
  }
  if(fresh)for(let k=0;k<N;k++){const j=next[k];x[k]=j>=0?shape.x[j]:u.cx;y[k]=j>=0?shape.y[j]:u.cy}
  if(changed){
    marks.forEach(m=>m.el.classList.toggle('on',m.i===i));
    placeCap();caption(i<0?OPEN:SCENES[i]);
    if(from&&!still)spark(from,u);
  }
}
/* a light takes on its new place, size and colour */
function adopt(k){
  const j=next[k];who[k]=j;const c=shape.c[j];
  tx[k]=shape.x[j];ty[k]=shape.y[j];ts[k]=shape.s[j];tr[k]=c[0];tg[k]=c[1];tb[k]=c[2];ta[k]=c[3];
  if(a[k]<.03){r[k]=c[0];g[k]=c[1];b_[k]=c[2];s[k]=shape.s[j]}
  next[k]=-1;
}

/* sparks: a thread of light from the word to the figure */
const sp=Array.from({length:SPARKS},()=>({t0:-9}));
function spark(from,u){
  for(let i=0;i<SPARKS;i++){const p=sp[i],q=Math.random()*TAU,d=Math.sqrt(Math.random())*u.R*.8;
    p.x=from.x+(Math.random()-.5)*from.w;p.y=from.y+(Math.random()-.5)*from.h*.6;p.X=u.cx+Math.cos(q)*d;p.Y=u.cy+Math.sin(q)*d;
    p.mx=(p.x+p.X)/2+(Math.random()-.5)*150;p.my=(p.y+p.Y)/2+(Math.random()-.5)*90;p.t0=clock+Math.random()*.38;p.len=.55+Math.random()*.4}
}

/* caption: cross-fades, and figures count up or down */
let capEl=null,numEl=null,shown=0,goal=null,countFrom=0,countT=0,plus='';
function caption(sc){
  const old=capEl;if(old){old.classList.remove('in');old.classList.add('out');setTimeout(()=>old.remove(),420)}
  capEl=make('div','lm-c',cap);numEl=make('div','lm-n',capEl);const t=make('div','lm-t',capEl);
  const digits=typeof sc.n==='number',size=parseFloat(cap.style.getPropertyValue('--n'))||32;
  numEl.style.fontSize=(digits?size:size*.62)+'px';t.style.fontSize=(size>40?16:14.5)+'px';t.textContent=sc.t;
  if(digits){countFrom=shown;goal=sc.n;countT=clock;plus=sc.plus?'+':'';if(still){shown=goal}numEl.textContent=bn(Math.round(shown))}
  else{goal=null;numEl.classList.add('word');numEl.textContent=sc.n}
  const el=capEl;requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('in')));
}

/* ---------- pointer: lights part around a finger or mouse ---------- */
let px=-999,py=-999,power=0;const shocks=[];
const local=e=>{const q=stick.getBoundingClientRect();return[e.clientX-q.left,e.clientY-q.top]};
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;[px,py]=local(e);power=1},{passive:true});
document.addEventListener('pointerleave',()=>power=0);
addEventListener('pointerdown',e=>{if(!running||hidden)return;const[mx,my]=local(e),u=cur<0?openU:mainU;
  if(Math.abs(mx-u.cx)<u.w*.6&&Math.abs(my-u.cy)<u.h*.6)shocks.push({x:mx,y:my})},{passive:true});

/* ---------- main loop ---------- */
let running=false,raf=0,last=0,tapped=null,tapY=0;const o={x:0,y:0,a:1,s:1,c:null};
function origin(m){const q=stick.getBoundingClientRect(),e=m.el.getClientRects()[0];
  if(!e||e.bottom<0||e.top>VH)return null;return{x:e.left+e.width/2-q.left,y:e.top+e.height/2-q.top,w:e.width,h:e.height}}
function choose(){
  const sy=scrollY,tail=smooth((sy-(maxScroll-VH*.45))/(VH*.45)),line=LINE+(VH-LINE)*tail;
  let m=null;for(const k of marks){if(k.y-sy<line)m=k;else break}
  if(tapped){if(Math.abs(sy-tapY)<90)m=tapped;else tapped=null}
  const want=m?m.i:-1;
  if(cur===null)setScene(want,null);
  else if(want!==cur&&(clock-lastSwitch>.32||tapped)){lastSwitch=clock;setScene(want,m?origin(m):null)}
  if(cur===-1){
    const q=clamp((gatherFrom-(slotY-sy))/(gatherFrom-gatherTo)),k=still?ALL:Math.max(1,Math.round(Math.pow(q,1.7)*ALL));
    if(k!==gatherK){gatherK=k;shown=k;goal=null;if(numEl)numEl.textContent=bn(k)}
  }
}
function step(dt,t){
  const sc=cur<0?OPEN:SCENES[cur],u=cur<0?openU:mainU,open=cur<0,tick=still?null:sc.tick,ts0=clock-sceneT;
  const fade=1-Math.exp(-dt*7.5),grow=1-Math.exp(-dt*9);
  const reach=Math.max(34,u.R*.3),reach2=reach*reach;let hit=shocks.splice(0);
  for(let i=0;i<N;i++){
    if(next[i]>=0&&clock>=when[i])adopt(i);
    const j=who[i];let gx=tx[i],gy=ty[i],ga=ta[i],gs=ts[i],k=stiff[i],cr=tr[i],cg=tg[i],cb=tb[i];
    if(j<0&&a[i]<.004){a[i]=0;continue}
    if(j>=0){
      if(open){
        if(j>=gatherK){ga=0;gx=u.cx+(gx-u.cx)*1.22;gy=u.cy+(gy-u.cy)*1.22}
        else if(j===0&&gatherK<400)gs=gs+(u.R*.15)*(1-gatherK/400);
      }
      if(tick&&next[i]<0){o.x=gx;o.y=gy;o.a=o.s=1;o.c=null;tick(u,ts0,j,o,shape.k[j]);
        if(ts0>1&&(Math.abs(o.x-x[i])>u.w*.6||Math.abs(o.y-y[i])>u.h*.5)){x[i]=o.x;y[i]=o.y;vx[i]=vy[i]=0;a[i]=0}
        if(o.x!==gx||o.y!==gy)k*=1+2.5*clamp(ts0/1.2);
        gx=o.x;gy=o.y;ga*=o.a;gs*=o.s;if(o.c){cr=o.c[0];cg=o.c[1];cb=o.c[2]}}
    }
    const dx=gx-x[i],dy=gy-y[i];
    if(still){x[i]=gx;y[i]=gy}
    else{
      const c=1.86*Math.sqrt(k),curl=tick?0:.16;
      let ax=(dx-dy*curl)*k-vx[i]*c,ay=(dy+dx*curl)*k-vy[i]*c;
      if(power){const mx=x[i]-px,my=y[i]-py,d2=mx*mx+my*my;if(d2<reach2){const d=Math.sqrt(d2)+.01,f=(1-d/reach);ax+=mx/d*f*f*5200;ay+=my/d*f*f*5200}}
      for(const h of hit){const mx=x[i]-h.x,my=y[i]-h.y,d=Math.hypot(mx,my)+1,f=Math.exp(-d/(u.R*.55))*620;vx[i]+=mx/d*f;vy[i]+=my/d*f}
      vx[i]+=ax*dt;vy[i]+=ay*dt;x[i]+=vx[i]*dt;y[i]+=vy[i]*dt;
    }
    const q=still?1:fade;
    a[i]+=(ga-a[i])*q;s[i]+=(gs-s[i])*(still?1:grow);
    r[i]+=(cr-r[i])*q;g[i]+=(cg-g[i])*q;b_[i]+=(cb-b_[i])*q;
  }
}
function frame(now){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;clock+=dt;
  choose();
  const parts=dt>.02?2:1;for(let i=0;i<parts;i++)step(dt/parts,clock);
  if(goal!==null&&numEl&&shown!==goal){const q=clamp((clock-countT)/.8),e=1-Math.pow(1-q,3);shown=q>=1?goal:countFrom+(goal-countFrom)*e;numEl.textContent=bn(Math.round(shown))+(q>=1?plus:'')}
  let n=0;
  const add=(X,Y,S,P,R,G,B,A)=>{const k=n++*FL;buf[k]=X;buf[k+1]=Y;buf[k+2]=S;buf[k+3]=P;buf[k+4]=R;buf[k+5]=G;buf[k+6]=B;buf[k+7]=A};
  for(let i=0;i<N;i++)if(a[i]>.004)add(x[i],y[i],s[i],phase[i],r[i],g[i],b_[i],a[i]);
  for(const p of sp){const q=(clock-p.t0)/p.len;if(q<=0||q>=1)continue;const e=smooth(q),f=1-e;
    add(f*f*p.x+2*f*e*p.mx+e*e*p.X,f*f*p.y+2*f*e*p.my+e*e*p.Y,2.4,0,C.red[0],C.red[1],C.red[2],Math.sin(q*Math.PI)*.8)}
  paint(n,clock);
}
marks.forEach(m=>{
  const go=()=>{tapped=m;tapY=scrollY;if(hidden)setHidden(false);const c=SCENES[m.i];sr.textContent=(typeof c.n==='number'?bn(c.n)+(c.plus?'+':''):c.n)+'. '+c.t;
    if(cur===m.i&&!still)spark(origin(m)||mainU,mainU)};
  m.el.addEventListener('click',go);
  m.el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
});

initGL();layout();choose();
/* work only while the article is on screen */
new IntersectionObserver(([e])=>{running=e.isIntersecting;cancelAnimationFrame(raf);if(running){last=performance.now();raf=requestAnimationFrame(frame)}}).observe(track);
let wait=0,seenW=innerWidth,seenH=innerHeight,seenB=0;
const relayout=()=>{clearTimeout(wait);wait=setTimeout(layout,120)};
/* phones change height slightly as the address bar hides; ignore that */
addEventListener('resize',()=>{if(innerWidth===seenW&&Math.abs(innerHeight-seenH)<130)return;seenW=innerWidth;seenH=innerHeight;relayout()});
new ResizeObserver(()=>{const h=Math.round(document.body.getBoundingClientRect().height);if(Math.abs(h-seenB)>2){seenB=h;relayout()}}).observe(document.body);
}

const ready=()=>(document.fonts?document.fonts.ready:Promise.resolve()).then(run,run);
document.readyState==='loading'?addEventListener('DOMContentLoaded',ready):ready();
})();
