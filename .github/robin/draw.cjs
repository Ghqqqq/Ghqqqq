// Optional pixel-art source: node .github/robin/draw.cjs (ImageMagick 7).
// The updater uses the committed template, so scheduled runs do not need ImageMagick.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
process.chdir(__dirname);
const W=44,H=36,Y=32;
// Distinct template colors identify each square even after GIF optimization.
const palette={
  0:"d4dce4",1:"90dea5",2:"44c467",3:"279a49",4:"176431",5:"56c77a",6:"558961",
  K:"102743",N:"1a447a",B:"2062ad",D:"287dce",C:"3198e0",L:"4cb4ec",
  H:"75d8fc",A:"99e8fc",I:"c9f6fe",W:"ebfdff",F:"ffffff",
  P:"101933",V:"222c53",U:"3f527c",J:"798fba",T:"2e5d96",
  g:"a55b26",o:"f19926",s:"ffc744",y:"ffe779",u:"ffffcf",
  r:"7392b0",t:"9ab4c9",x:"deedf5"
};
const rgba=Object.fromEntries(Object.entries(palette).map(([c,h])=>[c,Buffer.from(h+"ff","hex")]));
const shape=[ // left and right edges of the exposed silhouette, in local coordinates
  [11,19],[8,22],[7,24],[5,25],[4,26],[4,26],[3,27],[3,27],[2,28],
  [2,28],[2,28],[2,28],[1,29],[1,29],[1,29],[0,30],[0,30],[0,30],
  [0,30],[0,30],[1,29],[1,29],[1,29],[2,28],[3,27],[4,26],[5,25],[6,24],
  [7,23],[8,22],[9,21],[10,20]
];
const maplo=[14,14,14,15,15,16,16,17,17,17,17,17,16,16,16,15,16,16,16,17,17,17,17,17,16,16,15,15,14,14,14];
function render(pose){
  const {rise,shift=0,turn=0,gaze=0,pitch=0,lid=0,wink=0,roll=0,tuft=0,left=0,right=0,
         sparkle=0,breath=0,wave=0}=pose;
  const raw=Buffer.alloc(W*H*4);
  const put=(x,y,k)=>{
    if(x<0||x>=W||y<0||y>=H||k===".")return;
    if(!rgba[k])throw Error("Invalid color: "+k);
    rgba[k].copy(raw,4*(x+W*y));
  };
  const sprite=(xx,yy,data,fn=point)=>data.forEach((row,j)=>{
    for (let i=0;i<row.length;i++) if(row[i]!==".")fn(xx+i,yy+j,row[i]);
  });
  const y0=Y-rise;
  const x0=22+shift;
  // Rotate using lattice shears, so the outline stays sharp and connected.
  function point(x,y,k) {
    const u=x-15, v=y-13;
    const a=u-Math.round(v*roll/2);
    const b=v+Math.round(a*roll);
    const x1=x0+a-Math.round(b*roll/2), y1=y0+b+13;
    if(y1<Y)put(x1,y1,k);
  }
  // Each crest is a complete unit so that a tilted head cannot split its tip.
  const curve = [
    ["..KKK...","....BK..","....DK..","...BDK..","...CDK..","...DBK.."],
    ["..KKK...","....BK..","....CDK.","....DBK.","...CDK..","...DBK.."],
    ["...KKK..",".....DK.","....LCK.","....DBK.","...CDK..","...DBK.."],
    ["....KKK.","......DK",".....LCK","....CDBK","...CCBK.","...DBK.."],
    [".....KKK","......DK",".....LCK","....CDBK","...CCBK.","...DBK.."]
  ];
  const root = x0 + Math.round(13*roll);
  const tip = Math.max(-2,Math.min(2,tuft+Math.round(roll*5)));
  // Discrete levels of blue, an upper left rim light, a white breast.
  shape.forEach(([l,r],y)=>{
    const above=shape[y-1]||[99,-1];
    for(let x=l;x<=r;x++){
      let col="K";
      if(x>l&&x<r&&x>=above[0]&&x<=above[1]){
        let edge=maplo[Math.max(0,Math.min(30,x-turn))]+pitch;
        const d=((x-12-turn*.3)/14)**2+((y-14)/14)**2;
        col=d>1.08?"N":d>.88?"B":d>.54?"D":d>.28?"C":"L";
        if(x===l+1&&y>3&&y<16)col="L";
        if(x===r-1&&y<19)col="N";
        if(y>=edge){
          const w=Math.abs(x-14-turn);
          col=w>12?"C":w>10?"H":y===edge?"A":(y<=edge+2||w>8)?"I":"W";
          if(y>=20&&w<=8)col="W";
          if(y>=24-breath&&w<=6)col="F";
          if(y>=25&&w>=11)col="L";
        }
      }
      point(x,y,col);
    }
  });
  sprite(6,1,["...LLHHHHLL.",".HHAHH......","LH..........","H..........."]);
  sprite(root-4,y0-5,curve[tip+2],(x,y,k)=>{if(y<Y)put(x,y,k)});
  sprite(root-1,y0,["DBK","CDB",".D."],(x,y,k)=>{if(y<Y)put(x,y,k)});
  sprite(21,4,["BB.","..B"]);
  sprite(5,8,[".H","L."]);
  // The original gold forehead star, inset into a slightly darker crown.
  const faceX=15+turn,faceY=8+pitch;
  sprite(faceX-4,faceY-4,[
    "....g....","...gsg...","...gyg...","gggyuysgg",".gsyyysg.",
    "..oyyso..","..ysosy..",".og...go."
  ]);
  function eye(cx,cy,closed,side){
    if(closed>=3){
      sprite(cx-2,cy,[".....",".....","K...K",".KPK.","....."]);
    }else if(closed===2){
      sprite(cx-2,cy,[".....",".....","KPPPK",".NNN.","....."]);
    }else if(closed===1){
      sprite(cx-2,cy,[".....",".KKK.","KPPPK","KPPVK",".NTN."]);
    }else{
      const dx=Math.sign(gaze);
      sprite(cx-2,cy,[".KKK.","KPPVK","KPPPK","KPPPK","KPVUK",".NTN."]);
      point(cx+dx,cy+1,"F");
      point(cx+dx,cy+2,"H");
      point(cx-dx,cy+4,"T");
      if(side<0&&turn<0)point(cx+1,cy+3,"V");
    }
  }
  eye(faceX-7,10+pitch,lid,-1);
  eye(faceX+7,10+pitch,Math.max(lid,wink),1);
  sprite(faceX-4,14+pitch,["...KKK...","..KJUVK..",".KUUVVVK.","KUVVVVVVK",".KPPPPPK.","..KPPPK..","...KKK..."]);
  sprite(3+turn,16+pitch,["LLL.",".H.."]);
  sprite(22+turn,16+pitch,[".LLL","..H."]);
  sprite(10,21+pitch-breath,["I...I...I",".I.I.I.I.","..I...I.."]);
  if (sparkle){
    if(sparkle===1||sparkle===5)sprite(faceX-1,faceY-2,[".u.","uFu",".u."]);
    else sprite(faceX-2,faceY-3,["..u..","..F..","uFFFu","..F..","..u.."]);
    if(sparkle>=2&&sparkle<=4){
      const spark=sparkle===3?["..s..","..u..","syFys","..u..","..s.."]:[".....","..s..",".sFs.","..s..","....."];
      sprite(x0+13,y0+1,spark,put);
      if (sparkle===4) sprite(x0+12,y0-3,[".s.","sus",".s."],put);
    }
  }
  // A single-pixel ink keyline closes diagonal joins in the silhouette.
  const original=Buffer.from(raw);
  for(let y=0;y<Y;y++)for(let x=1;x<W-1;x++){
    const i=4*(y*W+x);
    if(original[i+3]!==0)continue;
    const up=original[i+3-4*W],down=original[i+3+4*W];
    const l=original[i-1],r=original[i+7];
    if((l && r)||(up&&down))put(x,y,"K");
  }
  // The baseline is a fixed prop. Wings stay planted while the head turns.
  // Seven small contribution squares form a perch, at the original grid spacing.
  for(let j=0;j<7;j++) {
    const x=5+5*j;
    const shade=String(j);
    for(let y=0;y<4;y++)for(let xoff=0;xoff<4;xoff++){
      put(x+xoff,Y+y,shade);
    }
  }
  function wing(x,h,flip){
    if(!h)return;
    const rows=["..KKK...",".KHHLK..","KHLLCDK.","KLCCDDBK","KDBDBBNK",".KBNKNK.","..KK.K.."];
    const extra=4-h;
    if(h<=2){
      const small=h===1?["..KKK..",".KHDCK.","..KKK.."]:["..KKK..",".KHLCK.","KHCCBDK",".KBDBK.","..KKK.."];
      sprite(x,Y-h+1,small,put);
      return;
    }
    for(let j=0;j<rows.length;j++)for(let i=0;i<8;i++){
      const color=rows[j][i];
      if(color==="."||j>2+h)continue;
      put(x+(flip?7-i:i),Y-4+j+extra,color);
    }
  }
  wing(6,left,false);
  if(wave){
    // The wing rotates about its shoulder. The tip leads, feathers follow.
    const flipper=[
      ["...KKK..","..KHHLK.",".KHCLCK.","KHCCBDK.","KCBDBK..","KDDNK...","KNK....."],
      ["....KKK..","...KHLLK.","..KHCCDKK",".KLCCDBDK","KLCCDBBNK","KCCDBBNK.","KDBDBNK..","KDDNK....","KKK......"],
      ["..KKK....",".KHHCK...",".KHCDKK..","KHLCDDBK.","KLLCDBDK.","KLCDBDBK.","KCCBDBNK.","KDCBBNK..","KNBBNK...","KKKK....."]
    ][wave-1];
    sprite(33,Y-flipper.length+1,flipper,put);
  }else wing(30,right,true);
  return raw;
}
const frames=[];
let pose={rise:18,gaze:-1,turn:-1};
const show=(cs,p={})=>{pose={...pose,...p};frames.push({cs,pose,raw:render(pose)})};
function rest(cs){show(cs,{rise:-1,turn:0,roll:0,pitch:0,tuft:0,gaze:0,lid:0,wink:0,left:0,right:0,shift:0,breath:0,sparkle:0})}
function rise(cs,sequence) {
  for(const step of sequence)show(cs,typeof step==="number"?{rise:step}:step);
}
function blink(wink=false){
  const key=wink?"wink":"lid";
  for(const [cs,value] of [[4,1],[3,2],[8,3],[3,2],[4,1],[8,0]])show(cs,{[key]:value});
}
// The first frame must be usable even in a static image viewer.
show(32,{rise:23,turn:-1,gaze:-1,roll:-.08,left:3,right:2});
show(8,{rise:22,roll:-.06,tuft:1});
rise(5,[{rise:23,left:4,right:3},{rise:25,right:4,roll:0,tuft:-1}]);
show(12,{rise:26,tuft:-2});
show(12,{rise:25,tuft:-1});
show(32,{tuft:0});
show(10,{gaze:0});show(18,{turn:0});
blink();
show(26,{breath:1});
show(9,{gaze:-1});
show(7,{turn:-1,roll:-.04});
show(7,{turn:-2,roll:-.10,tuft:1});
show(9,{roll:-.16,shift:-1,tuft:2,rise:24});
show(14,{roll:-.19,tuft:1});
show(37,{roll:-.17,tuft:0});
show(8,{gaze:0,breath:0});
show(7,{roll:-.12,turn:-1});show(7,{roll:-.06,shift:0});
show(14,{roll:0,tuft:-1,turn:0,rise:25});
show(7,{tuft:0,wave:1});
show(7,{wave:2,sparkle:1,wink:1});
show(7,{wave:3,sparkle:2,wink:3});show(10,{sparkle:3,rise:26,breath:1});
show(7,{wave:2,sparkle:4,rise:25,wink:1});show(8,{wave:3,sparkle:5,wink:0});
show(13,{wave:2,sparkle:0,breath:0});show(7,{wave:1});show(26,{wave:0});
show(8,{rise:26,tuft:-1});
rise(4,[{rise:25,right:3},{rise:23,right:2,tuft:1},{rise:20,left:2,right:0,lid:2},
  {rise:16,left:0,lid:3},{rise:11,tuft:2},{rise:6},{rise:1,lid:0,tuft:1}]);
show(13,{rise:-1,tuft:0});
show(8,{rise:0,tuft:-1});rest(222);
show(10,{rise:0,tuft:-1});show(9,{rise:0,tuft:1});rest(182);
// A second, shorter, curious look. No repetition of the full wave.
show(11,{rise:0,shift:1,tuft:1});
rise(5,[{rise:3,shift:2},{rise:7,shift:3},{rise:11,tuft:0,gaze:-1},
  {rise:14,roll:-.05,turn:-1},{rise:16,roll:-.09,turn:-2},{rise:17,roll:-.12}]);
show(29,{rise:16,tuft:-1});
show(9,{gaze:1});show(24,{turn:0,roll:.04,tuft:1,rise:17});
blink();show(22,{rise:16,tuft:0});
rise(5,[{rise:14,tuft:1},{rise:10},{rise:6,shift:2},{rise:2,shift:1},{rise:0,shift:0}]);
rest(335);show(8,{rise:0,tuft:-1});show(8,{rise:0,tuft:-2});rest(198);
show(9,{rise:0,tuft:1});
rise(5,[{rise:3},{rise:6,tuft:2},{rise:10},{rise:14,tuft:1,gaze:-1},{rise:17,tuft:0},
  {rise:20,turn:-1,left:1,roll:-.04},{rise:22,roll:-.08,left:2,right:1}]);
const pam=buf=>Buffer.concat([Buffer.from("P7\nWIDTH "+W+"\nHEIGHT "+H+"\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n"),buf]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"robin-"));
try{
  const args=["-dispose","Background","-background","none"];
  for(const [i,frame] of frames.entries()){
    const filename=path.join(tmp,i+".pam");
    fs.writeFileSync(filename,pam(frame.raw));
    args.push("-delay",String(frame.cs),filename);
  }
  execFileSync("magick",[...args,"-sample","200%","-strip","-loop","0","-layers","Optimize","template.gif"]);
}finally{
  for(const i of frames.keys())fs.unlinkSync(path.join(tmp,i+".pam"));
  fs.rmdirSync(tmp);
}
