// Ink and ruling share a single, lit surface. Coordinates are in reading
// order, including on a phone where the notebook is viewed a quarter turn on.
import {sketch} from './notes-sketches.js?v=163f1bf58ca995cd';

const blue='#152f52',pen='#183754',rust='#a23f25',link='#15538b';
const script='"Notes Caveat","Bradley Hand","Segoe Print",cursive';
const hand='"Notes Kalam","Bradley Hand","Segoe Print",cursive';
const kai='"Notes Kai","Kaiti SC","STKaiti","KaiTi","DFKai-SB",serif';
const han=/[\u3000-\u9fff\uff01-\uffef]/;
const family=(s,heading=false)=>han.test(s)?kai:heading?script:hand;
const font=(s,size,heading=false)=>(heading&&!han.test(s)?'600 ':'400 ')+size+'px '+family(s,heading);

function paintPaper(c,W,H,tall,spacing,start,margin){
  const wash=c.createLinearGradient(0,0,W,H);
  for(const [offset,color] of [[0,'#efe2c5'],[.28,'#fcf4e0'],[.63,'#fbf2dd'],[1,'#f2e6c9']])
    wash.addColorStop(offset,color);
  c.fillStyle=wash;c.fillRect(0,0,W,H);
  const shade=c.createLinearGradient(0,0,tall?0:W,tall?H:0);
  for(const [x,col] of [[0,'#341b07aa'],[.012,'#66381255'],[.044,'#80522816'],[.10,'#b9854110'],
    [.18,'#fff5d500'],[.94,'#fffcee00'],[.99,'#82501b0b'],[1,'#5d351025']])shade.addColorStop(x,col);
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  // A deterministic grain keeps fibres fixed to the page between repaints.
  let seed=3712;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<3600;i++){
    c.fillStyle=i%3?'rgba(105,62,21,.036)':'rgba(255,255,255,.35)';
    c.fillRect(rnd()*W,rnd()*H,1+2*rnd(),.4+.6*rnd());
  }
  c.fillStyle='rgba(61,105,141,.22)';
  for(let n=start;n<H-33;n+=spacing)c.fillRect(2,n,W-4,1.16);
  c.fillStyle='rgba(172,64,46,.29)';c.fillRect(margin,2,1.4,H-4);
  c.fillStyle='rgba(179,55,38,.08)';c.fillRect(margin-3,2,1,H-4);
}
function brush(c,x,y,w,color=rust,thickness=2.3){
  c.save();c.strokeStyle=color;c.lineWidth=thickness;
  c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x+w*.35,y-3.4,x+w*.69,y+1.4,x+w,y-1.8);c.stroke();
  c.lineWidth=thickness*.52;c.beginPath();c.moveTo(x+w*.06,y+3);
  c.quadraticCurveTo(x+w*.23,y+1,x+w*.58,y+1.8);c.stroke();c.restore();
}
function arrow(c,x,y,w,depth=0){
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.25,y+depth-2,x+w*.78,y+depth,x+w,y);c.stroke();
  const angle=Math.atan2(-depth,w*.22);
  for(const delta of [-.54,.47]){
    c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w-10*Math.cos(angle+delta),y-10*Math.sin(angle+delta));c.stroke();
  }
}
function loop(c,topics,W,H,tall){
  const size=tall?30:35, gap=W*(tall?.104:.097);
  const y=H-(tall?99:93);
  c.save();c.fillStyle=blue;c.strokeStyle=rust;c.lineWidth=2.5;
  const lengths=topics.map(t=>{c.font=font(t,size,true);return c.measureText(t).width;});
  const total=lengths.reduce((a,b)=>a+b,0)+2*gap;
  const factor=Math.min(1,W*.77/total);
  c.translate(W*.525-total*.5*factor,y);c.scale(factor,factor);
  let x=0;
  topics.forEach((s,i)=>{
    c.font=font(s,size,true);c.fillText(s,x,i===1?-3:1);
    x+=lengths[i];if(i<2){arrow(c,x+10,-12,gap-20,i===0?-4:4);x+=gap;}
  });
  const middle=lengths[0]+gap+lengths[1]/2;
  c.lineWidth=1.7;c.beginPath();c.ellipse(middle,-13,lengths[1]*.5+14,size*.68,-.085,.18,6.57);c.stroke();
  c.lineWidth=1.95;arrow(c,total-lengths[2]*.35,14,-total+(lengths[2]+lengths[0])*.35,38);
  c.restore();
}

// Words stay whole (including connected letters); Chinese wraps at character
// boundaries. Vary pressure and baseline subtly without shifting link targets.
function linesFor(c,runs,size,width,firstLine=0){
  const lines=[{parts:[],length:0}];
  let space=0;
  for(const run of runs){
    const tokens=run.href?[run.text]:run.text.match(/\s+|[\u3000-\u9fff\uff01-\uffef]|[^\s\u3000-\u9fff\uff01-\uffef]+/gu)||[];
    for(const word of tokens){
      c.font=font(word,size);
      let line=lines[lines.length-1];
      if(!word.trim()){space=size*.255;continue;}
      const length=c.measureText(word).width;
      if(line.parts.length&&line.length+space+length>width(firstLine+lines.length-1)&&!/^([，。？！：；、）,.!?])/.test(word)){
        line={parts:[],length:0};lines.push(line);
      }
      if(line.parts.length)line.length+=space;
      line.parts.push({...run,word,length,x:line.length});line.length+=length;space=0;
    }
  }
  // A one-character Chinese orphan looks particularly abrupt on a ruled
  // page. Move a few preceding characters down without splitting a link.
  const last=lines.at(-1),above=lines.at(-2);
  if(above&&last.length<size*4&&last.parts.some(part=>han.test(part.word))){
    while(above.parts.length>6&&last.length<size*6){
      const part=above.parts.at(-1);
      if(!han.test(part.word)||part.href)break;
      above.parts.pop();
      above.length=part.x;
      for(const p of last.parts)p.x+=part.length;
      last.parts.unshift({...part,x:0});last.length+=part.length;
    }
  }
  return lines;
}
function letter(c,word,size,x,y,color,phase){
  c.save();c.font=font(word,size);c.fillStyle=color;
  c.translate(x,y+Math.sin(phase*2.17)*size*.029);
  const chinese=han.test(word);
  c.rotate((chinese ? .043:.013)*Math.sin(phase*.93));
  c.scale(1,1+(chinese ? .039:.025)*Math.sin(phase*1.72));
  c.globalAlpha=.952+.046*Math.cos(phase*2.23);
  c.fillText(word,0,0);c.restore();
}
function writeLines(c,lines,size,x,y,step,color,hits){
  let phase=y*.39;
  lines.forEach(({parts},i)=>{
    const left=x+Math.sin(i*7.49+y)*2.4,base=y+i*step+Math.cos(i*9.27+y)*1.6;
    for(const part of parts){
      const px=left+part.x,py=base+Math.sin(part.x*.012+i);
      letter(c,part.word,size,px,py,part.href?link:color,phase++);
      if(part.href){
        brush(c,px-1,py+4,part.length+3,link,1.6);
        hits.push({run:part,x:px-3,y:py-size,w:part.length+6,h:size*1.3});
      }
    }
  });
}
function heading(c,title,x,y,size,maxWidth){
  c.save();c.translate(x,y);c.rotate(-.021);c.font=font(title,size,true);
  const w=c.measureText(title).width,scale=Math.min(1,maxWidth/Math.max(1,w));
  c.scale(scale,scale);c.fillStyle=blue;
  if(han.test(title)){
    let x=0;
    for(const ch of title){
      letter(c,ch,size,x,0,blue,x*.027);
      x+=c.measureText(ch).width;
    }
  }else c.fillText(title,0,0);
  brush(c,-3,10,w*.86,rust,3);c.restore();
}
function number(c,value,x,y,r){
  c.save();c.translate(x,y);c.rotate(-.105);c.lineWidth=1.9;c.strokeStyle=rust;c.fillStyle=rust;
  c.beginPath();c.ellipse(0,0,r*1.07,r,-.12,-1.7,4.99);c.stroke();
  c.font=font(String(value),r*1.53,true);const width=c.measureText(String(value)).width;
  c.fillText(String(value),-width/2,r*.44);c.restore();
}
function research(c,d,m,hits){
  const {W,H,tall,left,margin}=m,{index,zh,title,paragraphs}=d;
  const topics=(zh?[
    ['计划','行动','反馈'],['检索','证据','再提问'],['观察','规划','行动'],['人','界面','智能体']
  ]:[
    ['plan','act','reflect'],['query','evidence','refine'],['observe','plan','act'],['people','GenUI','agents']
  ])[index];
  const sketchW=tall?177:270;
  const sketchX=W-sketchW-(tall?16:32);
  const top=tall?145:146,step=tall?42:43,first=top+step*1.57;
  sketch(c,index,sketchX,tall?38:55,sketchW);
  number(c,index+1,margin*.57,top-20,tall?18:23);
  heading(c,title,left,top,zh?(tall?43:54):(tall?52:67),sketchX-left-8);
  const width=line=>(!tall&&line<2?sketchX-17:W-(tall?30:48))-left;
  const allowed=Math.floor((H-167-first)/step)+1;
  let rows,size=tall||zh?30:32;
  do{
    rows=[];
    for(const runs of paragraphs){
      if(rows.length)rows.push(null);
      rows.push(...linesFor(c,runs,size,width,rows.length));
    }
    if(rows.length<=allowed||size<=19)break;
    size-=.5;
  }while(true);
  // Keep one blank ruled line between paragraphs whenever space permits.
  if(rows.length>allowed)rows=rows.filter(Boolean);
  const spacing=Math.min(step,(H-162-first)/Math.max(1,rows.length-1));
  const accent=(zh?['通用智能体','搜索','机器人','AgentOS']:
    ['general-purposeagents','Agenticsearch','robot','AgentOS'])[index];
  let marked=false;
  rows.forEach((line,i)=>{
    if(!line)return;
    const y=first+spacing*i;
    // A dry highlighter stroke ends with the selected phrase, never mid-word.
    if(!marked){
      const phrase=line.parts.map(p=>p.word).join('');
      const offset=phrase.indexOf(accent);
      if(offset>=0){
        let n=0;
        const selected=line.parts.filter(p=>{
          n+=p.word.length;
          return n>offset&&n-p.word.length<offset+accent.length;
        });
        const a=selected[0],b=selected.at(-1);
        c.save();c.globalAlpha=.24;
        brush(c,left+a.x-1,y-6,b.x+b.length-a.x+3,'#eba439',13);
        c.restore();marked=true;
      }
    }
    writeLines(c,[line],size,left,y,step,pen,hits);
  });
  loop(c,topics,W,H,tall);
}
function papers(c,d,m,hits){
  const {W,H,tall,left,margin}=m;
  const label=d.zh?'论文手记':'Papers';
  heading(c,label,left,tall?123:102,tall?55:60,W*.44);
  const range=d.range;
  c.font=font(range,tall?29:31,true);c.fillStyle=rust;
  c.fillText(range,W-c.measureText(range).width-W*.065,tall?119:98);
  const first=tall?189:164,slot=(H-first-37)/d.perPage;
  const width=W-left-(tall?35:48);
  d.entries.forEach((entry,i)=>{
    const y=first+i*slot;
    let size=tall?29:28,lines;
    do{
      lines=linesFor(c,[{text:entry.title}],size,()=>width);
      if(lines.length*(size*1.25)<slot-43||size<=18)break;
      size-=.5;
    }while(true);
    const step=Math.min(slot/(tall?8:5),(slot-40)/lines.length);
    number(c,entry.number,margin*.56,y-7,tall?18:20);
    writeLines(c,lines,size,left,y,step,blue,[]);
    const metaY=y+step*lines.length;
    c.save();c.font=font(entry.meta,tall?23:22);c.fillStyle=rust;
    c.fillText(entry.meta,left+1,metaY,width-35);c.restore();
    const end=left+Math.min(width-32,lines.at(-1).length)+11;
    c.strokeStyle=link;c.lineWidth=2;c.beginPath();
    const n=y+step*(lines.length-1);
    c.moveTo(end,n-1);c.lineTo(end+15,n-16);c.lineTo(end+4,n-16);
    c.moveTo(end+15,n-16);c.lineTo(end+15,n-5);c.stroke();
    hits.push({run:entry,x:left-4,y:y-size,w:width+12,h:metaY-y+size+9});
  });
}

export function drawNotes(c,d,tall){
  const W=tall?600:1000,H=tall?862:696,margin=tall?62:91,left=margin+(tall?22:31);
  const hits=[],m={W,H,tall,margin,left};
  c.save();
  if(tall){c.translate(0,c.canvas.height);c.rotate(-Math.PI/2);}
  c.scale((tall?c.canvas.height:c.canvas.width)/W,(tall?c.canvas.width:c.canvas.height)/H);
  c.lineCap='round';c.lineJoin='round';c.textAlign='left';c.textBaseline='alphabetic';
  const rule=d.entries?(tall?39.75:33):(tall?42:43);
  paintPaper(c,W,H,tall,rule,d.entries?(tall?115.5:104):(tall?133:134),margin);
  if(d.entries)papers(c,d,m,hits);
  else {
    const brand=d.zh?'研究札记':'Research notes';
    c.font=font(brand,tall?30:33,true);c.fillStyle=rust;c.fillText(brand,left+1,tall?71:66);
    research(c,d,m,hits);
  }
  c.fillStyle=pen;c.font=font('1',tall?27:26,true);
  const page=(d.index+1)+' / '+d.count;
  c.fillText(page,W-c.measureText(page).width-W*.054,H-27);
  c.restore();
  return hits.map(({x,y,w,h,...rest})=>({...rest,x:x/W,y:y/H,w:w/W,h:h/H}));
}
