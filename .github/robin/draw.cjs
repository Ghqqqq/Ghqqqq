// Hand-pixelled Robin. Rebuild templates locally with Node and ImageMagick 7.
// The weekly job only recolours their shared palette; it needs neither renderer.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const W = 88, H = 72, RAIL = 64;
const palette = {
  0:"d4dce4", 1:"90dea5", 2:"44c467", 3:"279a49", 4:"176431", 5:"56c77a", 6:"558961",
  K:"142e51", N:"164170", B:"165aa6", D:"1579d2", C:"1c99e6", L:"28b7f4",
  H:"65d9fc", A:"97efff", I:"c5f5ff", W:"eafbff", F:"ffffff",
  P:"0c1731", V:"263863", U:"485a84", J:"8ba1c2",
  O:"a7602c", o:"eb8d35", s:"ffc244", y:"ffe678", u:"fff7c8",
  t:"c6d8ee", r:"657fa2", m:"e96451", p:"fffdf5"
};
const rgba = Object.fromEntries(Object.entries(palette).map(([k,c]) => [k, Buffer.from(c+"ff","hex")]));
const round = Math.round, sin = Math.sin, cos = Math.cos;
const mix = (a,b,t) => a + (b-a)*t;
function put(buf,x,y,k) {
  if (x < 0 || x >= W || y < 0 || y >= RAIL) return;
  rgba[k].copy(buf,4*(y*W+x));
}
function stamp(fn,x,y,rows) {
  rows.forEach((row,j) => {
    for (let i=0; i<row.length; i++) if (row[i] !== ".") fn(x+i,y+j,row[i]);
  });
}
function poly(fn,color,points) {
  const ys = points.map(p=>p[1]);
  for (let y=Math.ceil(Math.min(...ys)); y<Math.max(...ys); y++) {
    const xs = [];
    points.forEach(([a,b],i)=>{
      const [c,d] = points[(i+1)%points.length];
      if ((b>y)!==(d>y)) xs.push(mix(a,c,(y-b)/(d-b)));
    });
    xs.sort((a,b)=>a-b);
    for (let i=0;i<xs.length;i+=2)
      for (let x=Math.ceil(xs[i]); x<xs[i+1]; x++) fn(x,y,color);
  }
}
// Local pixel layers preserve small details even when the head cocks or squashes.
const SZ = 96;
function layer() {
  const pix = new Array(SZ*SZ);
  const set = (x,y,k) => {pix[(y+48)*SZ+x+48]=k};
  set.poly = (k,p) => poly(set,k,p);
  set.stamp = (x,y,rows) => stamp(set,x,y,rows);
  set.paint = (dst,px,py,angle=0,sx=1,sy=1) => {
    const c=cos(angle), s=sin(angle);
    for(let y=0;y<RAIL;y++) for(let x=0;x<W;x++) {
      const a = round(((x-px)*c+(y-py)*s)/sx);
      const b = round(((y-py)*c-(x-px)*s)/sy);
      if (Math.abs(a)>47 || Math.abs(b)>47) continue;
      const col = pix[(b+48)*SZ+a+48];
      if (col) put(dst,x,y,col);
    }
  };
  return set;
}
function base() {
  const dst=Buffer.alloc(4*W*H);
  for (let i=0;i<7;i++) for(let y=0;y<8;y++) for (let x=0;x<8;x++) {
    if ((x===0||x===7) && (y===0||y===7)) continue;
    rgba[i].copy(dst,4*((RAIL+y)*W+10+10*i+x));
  }
  return dst;
}
// Only the crown and cheeks are visible, clipped at the row of squares.
const widths = [
  5,9,11,13,15,16,17,18,19,20,21,22,22,23,23,24,24,25,25,25,26,26,26,
  27,27,27,28,28,28,29,29,30,31,31,32,32,33,33,33,33,33,33,33,33,
  33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33
];
function portrait(b,turn) {
  const shift=round(10*turn);
  for (const [row,r] of widths.entries()){
    const left=-r,right=r;
    const y=row-28;
    for(let x=left;x<=right;x++){
      const d=Math.min(x-left,right-x);
      const outer = d===0 || row===0 || Math.abs(x)>widths[row-1];
      const bias = x+shift;
      const light = Math.hypot((x+6)/1.04,y+4);
      let k = light>26 ? "B" : light>19 ? "D" : light>11 ? "C" : "L";
      if ((x>right-4 && y<1)||y<-24) k = "B";
      if ((x>right-2 && y<4)||y<-26) k = "N";
      if (y<-6 && x<-1 && x-left<=4) k = "L";
      if (y<-7 && x<-2 && x-left<=2) k = "H";
      if (y<-20 && x>=-14 && x<3 && row<5) k=row<2?"C":"L";
      if (y<-22 && x>=-10 && x<0 && row===2) k="H";
      const w=Math.abs(bias);
      const throat=6 - 0.27*Math.min(16,w) + Math.max(0,w-16)*.38;
      const plume=([6,7,14,15,23].includes(w)?-1:0);
      if(y>=throat-2+plume) k="H";
      if(y>=throat+plume) k="A";
      if(y>=throat+3+plume) k="I";
      if(y>=throat+6 && w<19) k="W";
      if(y>15 && w<12) k="F";
      if(y>15 && w>=16) k=w>25?"H":"I";
      if(y>=0&&d<5) k=x<0?"H":"D";
      if(y>2 && d<8 && d>=4 && x>0) k="C";
      if(y<1 && y>-9 && d>6 && w<12 && (x+shift)**2+(y+1)**2<64) k="L";
      if(y>=0&&d<2) k=x<0?"C":"B";
      if(outer) k=y<-6&&x<0?"N":"K";
      b(x,y,k);
    }
  }
  b.stamp(-19,-19,["..LHA",".HH..","H...."]);
  b.stamp(-13,-21,["...L.L.","LLL.C.."]);
  b.stamp(-22,-10,[".L.",".L.","L.."]);
  b.stamp(-9,-25,["..HHL.LC","LLL....."]);
  b.stamp(12,-18,["B..B",".B..","..B."]);
  b.stamp(-8-shift,12,[".I...I.....I...I.", "..I.I.I...I.I.I..", "...I...I.I...I...", "........I........"]);
}
function crest(b,t) {
  b.stamp(t-4,-38,[
    "....KKKKK...", "...KKNDDNK..", "....KKKCLNK.", ".......KBCKK",
    ".......KBLCK", ".......KDLCN", "......KNDLBN", ".....KNBCDBK",
    "....KNBCDBK.", "...KNCDBBK..", "...NBDDBN...", "...DBBBN...."
  ]);
  b.poly("N",[[t,-29],[t+5,-29],[3,-26],[-4,-26]]);
  b.poly("D",[[t+1,-30],[t+4,-30],[0,-25],[-6,-25]]);
  b.poly("C",[[t+1,-30],[t+2,-30],[-2,-25],[-5,-25]]);
}
function star(b,x,y,lit) {
  stamp(b,x-6,y-6,[
    "......o......",".....oso.....",".....oyo.....","....osyso....",
    ".ooooyyyoooo.","osyyyuuyyysso",".osyuuuuyyso.","..osyuuysso..",
    "...osyyyso...","...osyyyso...","..osyyoyyso..","..oso...oso..",
    "..o.......o.."
  ]);
  if(lit)stamp(b,x-1,y-3,[".F.","uFu","FFF",".u."]);
}

function eye(b,x,y,lid,gaze) {
  if(lid>=2){
    stamp(b,x-5,y,lid===3 ? ["..NKPPPKN..",".KP.....PK.","KN.......NK"] : ["KN.......NK",".KPPPPPPPK.","...NNNNN..."]);
    return;
  }
  const rows = lid ? [
    "..NKKKK..", ".KPPPPPK.", "KPPPPPPPK", "KPPPPPPPK", ".KVVVVVK.", "..NKKKN.."
  ] : [
    "...NKN...", "..KPPPK..", ".KPPPPPK.", ".PPPPPPK.", "KPPPPPPPK", "KPPPPPPPK",
    "KPPPPPPPK", ".VPPPPPV.", ".KVPVVVK.", "..UUUUB..", "...NNN..."
  ];
  const xx=x-4, yy=y-(lid?2:6);
  stamp(b,xx,yy,rows);
  if(!lid) {
    stamp(b,xx+2+gaze,yy+2,[".FF","WFW","H.."]);
    b(xx+5+gaze,yy+8,"L");
  }
}
function face(b,p,tx,ty) {
  const {turn:t,blink,wink,gaze}=p;
  const near=round(15-12*t), far=round(-15-8*t);
  const drawEye = (x,lid,distance) => {
    const ex=round(tx(x,-3)),ey=round(ty(x,-3));
    eye(b,ex,ey,lid,gaze);
    stamp(b,ex+(distance?-6:1),ey+6,[".C..C.","C..C.."]);
  };
  drawEye(far,blink,t);
  drawEye(near,Math.max(wink,blink),0);
  const sx=round(tx(-1-12*t,-12)),sy=round(ty(-1-12*t,-12));
  star(b,sx,sy,p.glint===2);
}
// The upper mandible covers only the pinched corner of the sheet.
function beak(b,turn,open) {
  const cx=round(-1-17*turn), cy=3;
  const lip = round(7+turn);
  b.poly("K",[[cx-lip-1,cy+1+open],[cx+8,cy],[cx+4,cy+5+open],[cx-2,cy+8+open]]);
  b.poly("V",[[cx-lip+1,cy+2+open],[cx+6,cy+1],[cx+2,cy+5+open],[cx-2,cy+7+open]]);
  b.poly("P",[[cx-lip-1,cy+1],[cx-1,cy-4],[cx+8,cy+2],[cx+1,cy+4],[cx-lip-1,cy+2]]);
  b.poly("U",[[cx-lip+1,cy+1],[cx-1,cy-3],[cx+6,cy+2],[cx-1,cy+3]]);
  b(cx-2,cy,"J");b(cx-1,cy-1,"J");b(cx-3,cy,"U");
  return [cx-lip+1,cy+2];
}
function sparkle(buf,x,y,n) {
  const sprites=[
    [],["s"],[".s.","sys",".s."],
    ["..s..","..y..","syuys","..y..","..s.."],
    ["...s...","...s...","..sys..","syyuyys","..sys..","...s...","...s..."]
  ];
  const r=Math.max(0,n-1);
  stamp((x,y,k)=>put(buf,x,y,k),x-r,y-r,sprites[n]);
}

// A real corner pivot keeps the paper in contact with the short bill.
function paper(buf,x,y,tilt,curl=0) {
  const b=layer();
  const rows=[
    "...KKKKKKKKKKKKKK",
    "..KrppppppppppptK",
    ".KtrppppppppppptK",
    "KrrrppmmmmmmmpptK",
    "KpppppmmmmmmppptK",
    "KpppppppppppppptK",
    "KpprrrrrrrrrrrptK",
    "KpppppppppppppptK",
    "KppJJJJJJJJpppptK",
    "KpppppppppppppptK",
    "KppJpppppppppDptK",
    "KppJppppppppDtptK",
    "KppJppDDppDDttptK",
    "KppJpDttDDttttptK",
    "KppJJJJJJJJJJJptK",
    "KpppppppppppppptK",
    "KtttttttttttttttK",
    "KKKKKKKKKKKKKKKKK"
  ];
  rows.forEach((s,j)=>b.stamp(-16+round(curl*(j/17)**2),j,[s]));
  b.paint(buf,round(x),round(y),tilt);
}
const defaults={x:44,y:47,turn:0,roll:0,tuft:0,gaze:0,blink:0,wink:0,open:0,glint:0,page:null};
function render(opts) {
  const p={...defaults,...opts};
  const dst=base(),{x,y,roll,turn,tuft,page}=p;
  const tx=(a,b)=>x+cos(roll)*a-sin(roll)*b;
  const ty=(a,b)=>y+sin(roll)*a+cos(roll)*b;
  const b=layer();
  portrait(b,turn);
  crest(b,tuft);
  b.paint(dst,x,y,roll);
  face((x,y,k)=>put(dst,x,y,k),p,tx,ty);
  const bill=layer();
  const [a,c]=beak(bill,turn,p.open);
  if(page) {
    const ax=page.held?tx(a,c):page.x;
    const ay=page.held?ty(a,c):page.y;
    paper(dst,ax,ay,page.tilt,page.curl);
  }
  bill.paint(dst,x,y,roll);
  if(p.glint)sparkle(dst,round(tx(-1-12*turn,-12)),round(ty(-1-12*turn,-12)),p.glint);
  return dst;
}

// Durations in centiseconds. A single held pose costs just one GIF frame.
const frames = [], marks = {};
let state={};
const mark=name=>{marks[name]=[frames.length,frames.reduce((sum,f)=>sum+f.cs,0)]};
function show(cs,patch) {
  state={...state,...patch};
  const raw=render(state);
  if(frames.at(-1)?.raw.equals(raw)) frames.at(-1).cs+=cs;
  else frames.push({cs,raw});
}
function blink(wait=12) {
  show(5,{blink:1});show(8,{blink:2});show(4,{blink:1});show(wait,{blink:0});
}
const home={...defaults,x:44,y:49,turn:.08,roll:-.05};
const floating=(x,y,tilt,curl=0)=>({x,y,tilt,curl});
const pinched=(tilt,curl=0)=>({held:true,tilt,curl});
const tucked={...home,y:104,roll:0,turn:0};
function heist() {
  mark("start");
  // A folded paper tip comes into view, followed by a curious glance.
  show(24,{...home,y:60,gaze:-1,turn:.13,roll:-.09});
  show(8,{y:62,roll:-.06,tuft:1});
  show(8,{y:68,roll:-.03});
  show(6,{y:76,tuft:0});show(6,{y:84});show(7,{y:93});show(11,tucked);
  const slide=[
    [18,64,-.07],[19,60,-.08],[20,56,-.11],[21,52,-.12],
    [22,48,-.09],[23,46,-.03],[24,44,.03],[25,44,.10],
    [26,45,.16],[26,46,.18],[26,46,.14]
  ];
  slide.forEach(v=>show(5,{page:floating(...v)}));
  mark("paper");
  show(11,{x:49,y:101,tuft:1});
  show(7,{y:97,tuft:-1});show(7,{y:92,tuft:0});show(11,{y:94,tuft:1});
  for(const y of [90,84,77,71,66,62,60])show(5,{y,tuft:y<66?-1:0,turn:.07,roll:-.02});
  show(12,{y:61,tuft:0,gaze:-1});
  mark("peek");
  show(10,{y:60,roll:-.08,turn:.16});
  show(20,{y:59,roll:-.14,turn:.22});
  blink(10);
  show(8,{y:58,tuft:-1});
  show(6,{y:56,roll:-.11});
  show(6,{y:53,roll:-.07});
  show(7,{y:50,roll:-.04,tuft:0});
  show(9,{y:48,roll:-.03,turn:.26,tuft:1});
  mark("look");
  show(18,{y:49,turn:.31,roll:-.09,tuft:0});
  show(7,{turn:.23,gaze:0,roll:-.04});
  show(9,{turn:.14,roll:0});
  show(18,{turn:.07,y:48,roll:.03});
  show(10,{turn:.20,gaze:-1});
  show(9,{turn:.30,y:47,roll:.04});
  // The paper rests just left of the face. Reach with the head, never stretch the bill.
  show(12,{x:48,turn:.35,y:45,roll:.06,tuft:1});
  show(7,{x:46,turn:.39,y:44,roll:.09,tuft:0,open:1});
  show(5,{x:44,turn:.43,y:43,roll:.10,tuft:-1,open:2});
  show(5,{x:42,turn:.46,y:43,roll:.10,blink:1});
  mark("peck");
  show(8,{x:41,y:42,turn:.46,roll:.09,blink:2,open:0,tuft:0,page:pinched(.14)});
  show(6,{x:42,y:43,roll:.09,tuft:1,page:pinched(.21,1)});
  show(6,{x:43,y:44,roll:.11,blink:1,page:pinched(.26,1)});
  show(6,{x:44,y:43,roll:.14,blink:0,tuft:0,page:pinched(.38,1)});
  show(6,{x:45,y:42,roll:.16,turn:.41,page:pinched(.44)});
  show(6,{x:46,y:41,roll:.18,turn:.39,tuft:-1,page:pinched(.42)});
  show(7,{x:47,y:41,turn:.36,roll:.15,page:pinched(.36)});
  show(7,{x:48,y:42,turn:.34,roll:.13,tuft:0,page:pinched(.29)});
  show(7,{x:49,y:43,turn:.30,roll:.11,page:pinched(.21)});
  show(8,{turn:.25,roll:.10,gaze:0,page:pinched(.24)});
  show(9,{turn:.21,roll:.09,page:pinched(.30)});
  mark("hold");
  show(55,{x:49,y:42,turn:.20,roll:.09,page:pinched(.31)});
  show(6,{wink:1,glint:1});
  show(6,{wink:3,glint:2,tuft:1,roll:.11,page:pinched(.36)});
  mark("wink");
  show(14,{wink:3,y:42,glint:3,roll:.13,page:pinched(.35)});
  show(5,{glint:2,tuft:0});
  show(5,{wink:1,glint:1});
  show(7,{wink:0,glint:0,y:43,roll:.11,page:pinched(.35)});
  show(28,{roll:.09,page:pinched(.31)});
  // Slip below the squares. Only the curled feather bobs back into view.
  mark("retreat");
  show(8,{gaze:1,turn:.14,roll:.06,page:pinched(.28)});
  show(9,{turn:.10,roll:.04,tuft:-1,page:pinched(.21)});
  show(7,{y:42,roll:0,page:pinched(.18)});
  show(6,{y:41,tuft:0,roll:-.03,page:pinched(.15)});
  const hide=[[42,.17],[44,.20],[47,.23],[51,.29],[56,.32],[62,.35],
    [69,.38],[76,.39],[83,.39],[90,.4],[96,.4],[101,.4]];
  hide.forEach(([y,a],i)=>show(5,{x:49-round(i*.45),y,turn:.12,tuft:i<5?1:0,
    roll:-.04-i*.007,page:pinched(a),blink:i===3?1:i===4?2:0}));
  mark("away");
  show(48,tucked);
  show(7,{y:99,tuft:1});show(8,{y:96,tuft:0});show(8,{y:94,tuft:-1});
  show(12,{y:95,tuft:0});show(8,{y:98,tuft:1});show(42,tucked);
  for (const y of [100,96,91,84,77,70,64,61,59]) show(5,{y,tuft:y<65?-1:0,gaze:-1,turn:.13,roll:-.09});
  show(15,{y:60,tuft:0});
}

function hide() {
  show(10,{y:47,tuft:-1});
  for(const y of [49,52,57,63,70,78,86,93,99,103]) {
    show(5,{y,roll:0,blink:y>53?2:0,tuft:y>78?0:1});
  }
}
function returnHome() {
  for(const y of [100,96,91,83,75,68,62,57,52,48,47]){
    show(5,{...home,y,tuft:y<62?-1:1});
  }
  show(6,{y:48,tuft:0});
  show(4,home);
}
function greeting(active) {
  // The first still is the recognizable, close-cropped profile portrait.
  show(46,home);
  show(12,{tuft:1,gaze:-1});
  show(9,{roll:-.10,tuft:0,turn:.12});
  show(8,{roll:-.14,turn:.17});
  show(34,{roll:-.16,turn:.21,y:50});
  blink(27);
  show(9,{roll:-.11,turn:.15});
  show(8,{roll:-.03,turn:.09,tuft:-1});
  show(20,{roll:0,turn:.04,y:49,tuft:0,gaze:0});
  if(active) {
    // A tiny double take and a twinkle on active weeks.
    show(9,{y:51,tuft:1});
    show(7,{y:53,blink:1});
    show(5,{y:51,tuft:0});
    show(5,{y:48,blink:0});
    show(5,{y:46,roll:.03,tuft:-1});
    show(8,{y:45,roll:.05,glint:1});
    show(6,{glint:2,wink:1});
    show(14,{y:46,wink:3,glint:4});
    show(6,{y:47,glint:3,tuft:0});
    show(5,{y:48,glint:2,wink:1});
    show(6,{y:49,glint:1,wink:0,tuft:1});
    show(6,{glint:0,tuft:0});
    show(10,{roll:0});
    show(17,home);
  } else {
    show(15,{y:50,tuft:1,blink:1});
    show(27,{blink:3,roll:.06,tuft:0});
    show(8,{blink:1,roll:.03});
    show(14,home);
  }
  show(70,{roll:-.04});
  show(12,{gaze:1,turn:0,roll:.04});show(28,{tuft:-1,roll:.08});
  hide();
  show(244,tucked);
  show(9,{y:100,tuft:-1});
  show(14,{y:95,tuft:1});
  show(12,{y:96,tuft:0});
  show(170,tucked);
  for(const y of [100,96,91,84,77,70,65,62,59])show(5,{...home,y,turn:.12,roll:-.07,tuft:y<65?-1:0});
}
const mode=process.argv[2]||"paper";
if(!["paper","quiet","active"].includes(mode))throw Error("Expected paper, quiet or active");
if(mode!=="paper")greeting(mode==="active");
heist();
if(mode!=="paper"){
  show(23,{y:59,gaze:1,roll:-.04});
  blink(20);
  for(const y of [61,65,71,78,85,93,99])show(5,{y,tuft:1});
  show(485,tucked);
  returnHome();
}
console.log(marks);
function exportGif(mode,frames) {
  const pam = buf => Buffer.concat([Buffer.from("P7\nWIDTH "+W+"\nHEIGHT "+H+"\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n"),buf]);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"robin-"));
  try{
    const out=path.join(__dirname,mode+".gif");
    const args=["-dispose","Background","-background","none"];
    for(const [i,frame] of frames.entries()){
      const filename=path.join(dir,i+".pam");
      fs.writeFileSync(filename,pam(frame.raw));
      args.push("-delay",String(frame.cs),filename);
    }
    execFileSync("magick",[...args,"-strip","-loop","0","-layers","Optimize",out]);
    const duration = frames.reduce((s,f)=>s+f.cs,0);
    console.log({mode,frames:frames.length,seconds:duration/100,bytes:fs.statSync(out).size});
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
exportGif(mode,frames);
