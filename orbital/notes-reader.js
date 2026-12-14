import {drawNotes} from './notes-art.js?v=5848b7e313d4dad8';

// Use the same localized paragraphs and links as plain reading. No second
// copy of the publications or project links to maintain when the CV changes.
function linkData(a){
  return {text:a.textContent.trim(),href:a.getAttribute('href'),target:a.target,
    project:a.dataset.project,open:a.dataset.open};
}
function runs(p){
  return Array.from(p.childNodes,n=>n.nodeName==='A'?linkData(n):{text:n.textContent});
}
export function pageContent(body,section,bookmark,tall,zh,year){
  if(section==='research'){
    const headings=Array.from(body.querySelectorAll('h3'));
    const index=Math.max(0,Math.min(headings.length-1,bookmark));
    const paragraphs=[[]];
    for(const run of runs(headings[index].nextElementSibling)){
      // The two search studies and the two robotics threads read as separate
      // entries. Keep WorldVLA and RynnVLA together in the same sentence.
      if(run.project&&run.project!=='rynnvla'&&paragraphs.at(-1).length){
        const prior=paragraphs.at(-1).at(-1);
        if(zh)prior.text=prior.text.replace(/，\s*$/,'。');
        paragraphs.push([]);
      }
      paragraphs.at(-1).push(run);
    }
    if(!index)paragraphs.unshift(runs(body.firstElementChild));
    if(index===headings.length-1)paragraphs.push(runs(body.querySelector('p.note')));
    return {zh,paragraphs,index,title:headings[index].textContent,count:headings.length};
  }
  const papers=Array.from(body.querySelectorAll('.publications li')).map((li,i)=>{
    if(li.hidden)return null;
    const a=li.querySelector('a');
    return {...linkData(a),title:a.textContent.trim(),meta:li.querySelector('small').textContent,number:i+1};
  }).filter(Boolean);
  const perPage=tall?2:3,count=Math.max(1,Math.ceil(papers.length/perPage));
  const index=Math.min(count-1,Math.max(0,Math.floor(bookmark/perPage)));
  const range=year||body.querySelector('.publications').dataset.years;
  return {zh,perPage,count,index,range,entries:papers.slice(index*perPage,(index+1)*perPage)};
}

export function createNotesReader(THREE,{notebook,sheet,viewport,invalidate,compact,canTurn}){
  const body=sheet.querySelector('.sheet-body'),ink=sheet.querySelector('.ink-page');
  const label=sheet.querySelector('#folio-number'),prev=sheet.querySelector('#folio-prev'),next=sheet.querySelector('#folio-next');
  const year=sheet.querySelector('#paper-year'),marks=new Map();
  const tall=()=>{const {width,height}=viewport();return height>width*1.08;};
  const active=()=>sheet.open&&sheet.dataset.object==='notebook';
  let swiped=false;
  let section='',key='',page=null,portrait=false,slot=0,lastWheel=0,touch=null;
  const maps=[];
  // Double buffer the two sides of a turn. Never draw onto a moving leaf.
  function paper(){
    slot=1-slot;
    if(!maps[slot]){
      const c=document.createElement('canvas');
      c.width=compact?1440:2048;c.height=Math.round(c.width*.46/.661);
      const map=new THREE.CanvasTexture(c);
      map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=compact?4:8;
      maps[slot]=map;
    }
    return maps[slot];
  }
  function links(hits){
    const summary=document.createElement('span');summary.className='sr-only';
    summary.textContent=page.entries?page.range:page.title+'. '+page.paragraphs.map(p=>p.map(r=>r.text).join('')).join(' ');
    ink.replaceChildren(summary);
    for(const {x,y,w,h,run} of hits){
      const a=document.createElement('a');a.href=run.href;
      if(run.target){a.target=run.target;a.rel='noopener noreferrer';}
      if(run.open)a.dataset.open=run.open;
      if(run.project)a.dataset.project=run.project;
      a.setAttribute('aria-label',run.text+(run.meta?' · '+run.meta:''));
      Object.assign(a.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
      ink.append(a);
    }
    label.textContent=(page.index+1)+' / '+page.count;
    prev.disabled=page.index===0;next.disabled=page.index>=page.count-1;
    sheet.dataset.folio=String(page.index+1);
  }
  function render(backward=null,done){
    notebook.stop();
    if(!active()||!section){done?.();return;}
    window.suiteI18n?.refresh(body);
    portrait=tall();
    const model=pageContent(body,section,marks.get(key)||0,portrait,window.suiteI18n?.language==='zh',year.value);
    const texture=paper();
    const hits=drawNotes(texture.image.getContext('2d'),model,portrait);
    texture.userData.hasPreviousLeaf=section==='papers'||model.index>0;
    texture.needsUpdate=true;
    const finish=()=>{
      page=model;delete sheet.dataset.turning;
      if(active())links(hits);
      invalidate();done?.();
    };
    if(backward!==null&&canTurn()&&page){
      sheet.dataset.turning='true';
      notebook.turn(backward,finish,texture);invalidate();
    }else{notebook.setPage(texture);finish();}
  }
  function show(id,project='',backward=null,done){
    notebook.stop();
    section=id;key=id==='papers'?id+year.value:id;
    if(id==='research'&&/^[0-3]$/.test(project))marks.set(key,Number(project));
    render(backward,done);
  }
  function go(delta){
    if(!active()||!page||notebook.turning||sheet.dataset.focusPending==='true')return;
    const n=page.index+delta;
    if(n<0||n>=page.count)return;
    marks.set(key,n*(page.perPage||1));
    const focused=document.activeElement;
    render(delta<0,()=>{
      if(active()&&focused?.disabled&&[prev,next].includes(focused))
        (focused===prev?next:prev).focus({preventScroll:true});
    });
  }
  prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
  sheet.addEventListener('keydown',e=>{
    if(!active()||e.target===year||e.ctrlKey||e.metaKey||e.altKey)return;
    const delta={ArrowRight:1,ArrowLeft:-1,PageDown:1,PageUp:-1}[e.key];
    if(delta){e.preventDefault();go(delta);}
  });
  ink.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(Math.abs(d)<(e.deltaMode?1:10))return;
    e.preventDefault();
    const time=performance.now();
    if(!lastWheel||time-lastWheel>630){lastWheel=time;go(Math.sign(d));}
  },{passive:false});
  ink.addEventListener('pointerdown',e=>{
    swiped=false;
    touch=e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  });
  ink.addEventListener('pointercancel',()=>{touch=null;});
  ink.addEventListener('pointerup',e=>{
    if(!touch||touch.id!==e.pointerId)return;
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
    if(Math.abs(dx)>42&&Math.abs(dx)>1.3*Math.abs(dy)){
      swiped=true;e.preventDefault();go(dx<0?1:-1);
    }
  });
  ink.addEventListener('click',e=>{
    // A swipe can end over a link or another page edge even if the user
    // has disabled motion, in which case the page has already changed.
    if(notebook.turning||(swiped&&e.detail)){
      swiped=false;e.preventDefault();e.stopPropagation();return;
    }
    if(e.target!==ink)return;
    const box=ink.getBoundingClientRect(),u=(e.clientX-box.left)/box.width;
    if(u<.12||u>.85)go(u<.5?-1:1);
  });
  const refresh=()=>{if(active()&&section)render();};
  window.addEventListener('suite-language-change',refresh);
  if(document.fonts?.load){
    const fonts=['400 32px "Notes Kalam"','600 64px "Notes Caveat"','400 30px "Notes Kai"'];
    Promise.allSettled(fonts.map(f=>document.fonts.load(f,'Research 研究'))).then(refresh);
  }
  return {show,resize(){if(tall()!==portrait)refresh();}};
}
