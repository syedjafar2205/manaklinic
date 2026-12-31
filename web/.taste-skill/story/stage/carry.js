// Move the same picture between two slots. Keep essential information outside it.
(() => {
'use strict';
function sweep(from,to,aspect,width,boxes) {
  const valid=p=>[p.x,p.y,p.w].every(Number.isFinite)&&p.w>0&&p.x>=p.w/2-.01&&p.x+p.w/2<=width+.01;
  if(!valid(from)||!valid(to)||!Number.isFinite(width)||!Number.isFinite(aspect)||aspect<=0||
    to.y-from.y<24||boxes.length>12)return null;
  const half=aspect/2, travel=to.y-from.y;
  const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t});
  const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.w-b.w)*Math.max(1.8,aspect));

  // The box is hit only when all four edges overlap at the same time.
  function clear(a,b) {
    for(const z of walls){
      let lo=0,hi=1;
      function overlaps(p,q){
        if(p<=0&&q<=0)return false;
        if(p<=0)lo=Math.max(lo,p/(p-q));
        if(q<=0)hi=Math.min(hi,p/(p-q));
        return lo<hi;
      }
      if(overlaps(a.y+a.w*half-z.t,b.y+b.w*half-z.t)&&
        overlaps(z.b-a.y+a.w*half,z.b-b.y+b.w*half)&&
        overlaps(a.x+a.w/2-z.l,b.x+b.w/2-z.l)&&
        overlaps(z.r-a.x+a.w/2,z.r-b.x+b.w/2))return false;
    }
    return true;
  }
  let walls=boxes;
  if(!clear(from,from)||!clear(to,to))return null;

  function find(){
    if(clear(from,to))return [from,to];
    const heights=new Set([1]);
    for(let i=1;i<12;i++)heights.add(i/12);
    for(const z of walls){
      for(const size of [1,.56])for(const sign of [-1,1]){
        const edge=p=>p.y+sign*p.w*size*half;
        const t=((sign===1?z.t-1:z.b+1)-edge(from))/(edge(to)-edge(from));
        if(t>0&&t<1)heights.add(t);
      }
    }
    let starts=[{...from,cost:0}];
    for(const t of [...heights].sort((a,b)=>a-b)){
      const aim=lerp(from,to,t),y=aim.y;
      const next=[];
      for(const scale of t===1?[1]:[1,.86,.72,.56]){
        const w=aim.w*scale;
        if(scale<1&&w<64)continue;
        const xs=new Set([aim.x]);
        if(t!==1)for(const z of walls){
          if(y+w*half+width*.6<z.t||y-w*half-width*.6>z.b)continue;
          xs.add(z.l-w/2-1);xs.add(z.r+w/2+1);
        }
        for(const x of xs){
          const p={x,y,w,cost:Infinity};
          if(!valid(p)||!clear(p,p))continue;
          for(const a of starts){
            const cost=a.cost+length(a,p)+(y-a.y)*((1-scale)*.59+.14*Math.abs(x-aim.x)/width);
            if(cost<p.cost&&clear(a,p)){p.cost=cost;p.prev=a}
          }
          if(p.prev)next.push(p);
        }
      }
      if(!next.length)return null;
      starts=next;
    }
    const route=[];
    for(let p=starts[0];p;p=p.prev)route.unshift({x:p.x,y:p.y,w:p.w});
    return route;
  }

  let path;
  if(clear(from,to))path=[from,to];
  else{
    // Leave room to round bends without cutting across a label.
    const extra=Math.min(width*.05,travel*.033);
    const room=(p,z)=>Math.max(0,z.t-p.y-p.w*half,p.y-p.w*half-z.b,z.l-p.x-p.w/2,p.x-p.w/2-z.r);
    walls=boxes.map(z=>{
      const g=Math.min(extra,.78*room(from,z),.78*room(to,z));
      return {l:z.l-g,r:z.r+g,t:z.t-g,b:z.b+g};
    });
    path=find();
    walls=boxes;
    path??=find();
  }
  if(!path)return null;
  // Use two moving averages along the real distance travelled. Reduce
  // the radius until every new chord clears every protected rectangle.
  function parameterize(nodes){
    let d=0;
    const times=nodes.map((p,i)=>i?d+=length(nodes[i-1],p):0);
    return t=>{
      if(!(t>0))return from;
      if(t>=1)return to;
      const at=d*t;
      let i=1;
      while(i<times.length-1&&times[i]<at)i++;
      return lerp(nodes[i-1],nodes[i],(at-times[i-1])/(times[i]-times[i-1]));
    };
  }
  if(path.length>2){
    const sample=parameterize(path);
    const raw=Array.from({length:97},(_,i)=>sample(i/96));
    for(const radius of [11,9,7,5,4,3,2,1]){
      const soften=(p,i,row)=>{
        const n=Math.min(radius,i,96-i);
        for(let j=1;j<=n;j++)p=lerp(p,lerp(row[i-j],row[i+j],.5),2/(2*j+1));
        return p;
      };
      const curve=raw.map(soften).map(soften);
      if(curve.every((p,i)=>!i||clear(curve[i-1],p))){path=curve;break}
    }
  }
  // Arc length prevents a sudden sideways jump around a tall caption.
  const at=parameterize(path);
  return t=>{
    t=Math.min(1,Math.max(0,t));
    return at(t*(1+.58*(1-t)*(2*t-1)));
  };
}
function mountCarry(root,useTrigger){
  if(root.hasAttribute('data-carry-state'))return;
  const from=root.querySelector('[data-carry-from]');
  const to=root.querySelector('[data-carry-to]');
  const art=from?.firstElementChild;
  if(!art||!to||!to.firstElementChild||!window.ResizeObserver)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let stopped=false,frame=0,path,start,end,trigger,queued=0;
  let previous;
  const centre=node=>{const r=node.getBoundingClientRect();return r.top+r.height/2};
  function extent(){
    const offset=window.scrollY-innerHeight/2;
    const max=document.documentElement.scrollHeight-innerHeight;
    return [Math.max(0,offset+centre(from)),Math.min(max,offset+centre(to))];
  }
  function restore(reason){
    path=null;
    trigger?.stop();trigger=null;
    root.dataset.carryState=reason;
    art.style.removeProperty('--ts-carry');
    art.style.removeProperty('--ts-travel');
    previous=null;
  }
  function render(t){
    if(!path)return;
    const p=path(t),k=p.w/start.w;
    const x=p.x-start.x+(start.w-p.w)/2;
    const y=p.y-start.y+(1-k)*start.h/2;
    const value='translate('+x+'px,'+y+'px) scale('+k+')';
    if(value!==previous){
      art.style.setProperty('--ts-carry',value);
      art.style.setProperty('--ts-travel',String(Math.min(1,Math.max(0,t))));
    }
    previous=value;
  }
  function sync(){
    frame=0;
    if(path&&!trigger){
      const [a,b]=extent();
      if(b<=a)return request();
      render((window.scrollY-a)/(b-a));
    }
  }
  function onScroll(){
    if(!trigger&&path&&!frame)frame=requestAnimationFrame(sync);
  }
  const resize=new ResizeObserver(request),seen=new Set();
  function measure(){
    queued=0;
    if(stopped)return;
    if(still.matches)return restore('still');
    const focus='a[href],button,input,textarea,select,summary,[contenteditable],[tabindex],iframe,video[controls],audio[controls]';
    if([from,to].some(el=>el.matches(focus)||el.querySelector(focus)))return restore('controls');
    const parent=root.getBoundingClientRect();
    const nodes=[...root.querySelectorAll('[data-carry-keep]')];
    for(const node of seen)if(!nodes.includes(node)){
      resize.unobserve(node);seen.delete(node);
    }
    for(const node of nodes)if(!seen.has(node)){
      resize.observe(node);seen.add(node);
    }
    const rect=node=>{
      const r=node.getBoundingClientRect();
      return {x:r.left-parent.left+r.width/2,y:r.top-parent.top+r.height/2,w:r.width,h:r.height};
    };
    start=rect(from);end=rect(to);
    const [a,b]=extent();
    if(!start.w||!start.h||!end.w||!end.h||b-a<48||
      Math.abs(start.h/start.w*end.w-end.h)>1||
      Math.abs(art.offsetWidth-start.w)>1||Math.abs(art.offsetHeight-start.h)>1)
      return restore('slots');
    // Keep clips inside the picture. A transformed or sticky ancestor can
    // change the coordinates or cut the object off between the two markers.
    for(const node of [from,to,...nodes]){
      if(!node.getClientRects().length)continue;
      for(let el=node;el;el=el.parentElement){
        const s=getComputedStyle(el);
        if(['fixed','sticky'].includes(s.position)||s.transform!=='none'||
          s.translate!=='none'||s.scale!=='none'||s.rotate!=='none'||
          (node===from&&el!==root&&(s.overflowX!=='visible'||s.overflowY!=='visible'||s.clipPath!=='none')))
          return restore('layout');
        if(el===root)break;
      }
    }
    const boxes=[];
    const gap=Math.min(16,Math.max(8,parent.width*.012));
    for(const node of nodes){
      for(const r of node.getClientRects()){
        const t=r.top-parent.top-gap,b=r.bottom-parent.top+gap;
        if(!r.width||!r.height||b<=Math.min(start.y-start.h/2,end.y-end.h/2)||
          t>=Math.max(end.y+end.h/2,start.y+start.h/2))continue;
        boxes.push({t,b,l:r.left-parent.left-gap,r:r.right-parent.left+gap});
      }
    }
    path=sweep(start,end,start.h/start.w,parent.width,boxes);
    if(!path)return restore('blocked');
    root.dataset.carryState='moving';
    render((window.scrollY-a)/(b-a));
    if(trigger)trigger.refresh();
    else if(useTrigger)trigger=useTrigger(root,render,extent);
  }
  function request(){
    if(!stopped&&!queued)queued=requestAnimationFrame(measure);
  }
  for(const node of [root,document.body,from,to,art])resize.observe(node);
  const content=new MutationObserver(request);
  content.observe(root,{childList:true,subtree:true,characterData:true});
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',request);
  window.addEventListener('pageshow',request);
  root.addEventListener('taste:measure',request);
  still.addEventListener('change',request);
  document.fonts?.ready.then(request);
  measure();
  root.addEventListener('taste:detach',()=>{
    stopped=true;
    resize.disconnect();content.disconnect();
    cancelAnimationFrame(frame);cancelAnimationFrame(queued);
    window.removeEventListener('scroll',onScroll);
    window.removeEventListener('resize',request);
    window.removeEventListener('pageshow',request);
    root.removeEventListener('taste:measure',request);
    still.removeEventListener('change',request);
    restore('still');delete root.dataset.carryState;
  },{once:true});
}
for (const el of document.querySelectorAll("[data-taste-carry]"))
  mountCarry(el,null);
})();
