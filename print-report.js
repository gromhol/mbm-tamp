/* Fence Monitor v22: exact point callouts, landscape print layout and weather icons. Uses the existing calc(). */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const e = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const numeric = v => typeof v === 'number' && Number.isFinite(v);
  const f = (v, sign = false) => !numeric(v) ? '—' : Math.abs(v) < .05 ? '0,0' : (v < 0 ? '−' : sign ? '+' : '') + Math.abs(v).toFixed(1).replace('.', ',');
  const dateLabel = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('.') : d;
  const cycleLabel = c => `Цикл №${c.number} (${dateLabel(c.date)})`;
  const baselineLabel = () => `База сравнения: ${cycleLabel(cycles[0])}.`;
  const selectedCycle = () => cycles[Math.max(0,Math.min(cycles.length-1,Number(el('cycle').value)||0))];
  const comparisonLabel = () => `На плане: ${cycleLabel(selectedCycle())} относительно ${cycleLabel(cycles[0])}.`;
  const readOption = id => el(id)?.selectedOptions[0]?.textContent || '—';
  const style = document.createElement('style');
  style.textContent = `
    #fm-print { display:none; }
    .fm-weather { display:flex; align-items:center; justify-content:center; gap:3px; margin-top:3px; color:#53677b; font-weight:400; font-size:11px; line-height:1.15; }
    .fm-weather svg { width:17px!important; height:17px!important; display:inline-block!important; flex:none; }
    .fm-weather abbr { text-decoration:none; }
    @media screen {
      .fm-obsolete { display:none!important; }
      #fm-plan-comparison { padding:8px 12px; border-left:3px solid #82919f; background:#edf3f7; font-weight:600; }
      #fm-web-history, #fm-web-matrices { min-width:0; }
      #fm-web-history *, #fm-web-matrices * { box-sizing:border-box; }
      #fm-web-history .fm-history-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
      #fm-web-history .fm-point { border:1px solid #dbe3eb; border-radius:8px; padding:12px; min-width:0; }
      #fm-web-history h3, #fm-web-matrices h3 { margin:0 0 10px; font-size:16px; }
      
      #fm-web-history .fm-chart { min-width:0; }
      #fm-web-history .fm-chart-title { margin:0 0 4px; font-weight:600; }
      #fm-web-history svg { display:block; width:100%; height:auto; }
      #fm-web-history .fm-note, #fm-web-history .fm-caption, #fm-web-matrices .fm-note, #fm-web-matrices .fm-caption { color:#53677b; font-size:13px; }
      #fm-web-matrices .fm-scroll { overflow-x:auto; margin:0 0 22px; border:1px solid #dbe3eb; border-radius:8px; }
      #fm-web-matrices .fm-matrix { border-collapse:separate; border-spacing:0; width:100%; font-variant-numeric:tabular-nums; }
      #fm-web-matrices th, #fm-web-matrices td { white-space:nowrap; min-width:96px; padding:9px 10px; border-bottom:1px solid #e2e8f0; }
      #fm-web-matrices th { background:#edf3f7; text-align:center; }
      #fm-web-matrices .fm-matrix td { text-align:center; }
      #fm-web-matrices th:first-child, #fm-web-matrices td:first-child { position:sticky; left:0; z-index:1; text-align:left; background:#fff; border-right:1px solid #dbe3eb; min-width:70px; }
      #fm-web-matrices .fm-matrix td:first-child { text-align:left; }
      #fm-web-matrices th:first-child { background:#edf3f7; }
      #fm-web-matrices .fm-date { display:block; font-size:11px; font-weight:400; margin-top:3px; color:#53677b; }
      #fm-web-matrices .fm-na { color:#7a8793; }
      @media (max-width:640px) {
        main { padding:12px; }
        #fm-web-history .fm-history-grid { grid-template-columns:minmax(0,1fr); }
        #fm-web-history .fm-chart { padding:8px; }
      }
    }
    @media print {
      @page { size:A4 landscape; margin:10mm 12mm 10mm; }
      html,body { background:#fff!important; color:#17283b!important; margin:0!important; padding:0!important; }
      main { max-width:none!important; width:auto!important; margin:0!important; padding:0!important; }
      main > :not(#fm-print) { display:none!important; }
      #fm-print { display:block!important; font:10pt/1.35 system-ui,sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      #fm-print * { box-sizing:border-box; }
      #fm-print .fm-sheet { margin:0; padding:0; border:0; border-radius:0; break-after:page; page-break-after:always; break-inside:avoid; min-height:184mm; display:flex; flex-direction:column; }
      #fm-print .fm-sheet:last-child { break-after:auto; page-break-after:auto; }
      #fm-print .fm-kicker { font-size:9pt; font-weight:600; color:#53677b; margin:0 0 2mm; }
      #fm-print h1 { font-size:20pt; line-height:1.15; margin:0 0 3mm; }
      #fm-print h2 { font-size:16pt; line-height:1.2; margin:0 0 2mm; }
      #fm-print h3 { font-size:11pt; margin:0 0 1.5mm; }
      #fm-print p { margin:0 0 2mm; line-height:1.35; }
      #fm-print .fm-note { color:#53677b; font-size:9pt; }
      #fm-print .fm-rule { border-top:1px solid #d5dfe8; margin:3mm 0; }
      #fm-print .fm-footer { color:#53677b; border-top:1px solid #d5dfe8; padding-top:2mm; margin-top:auto; font-size:8pt; display:flex; justify-content:space-between; }
      #fm-print svg { display:block; width:100%; height:auto; overflow:visible; }
      #fm-print .fm-plan-layout { display:grid; grid-template-columns:minmax(0,3.3fr) minmax(0,1fr); align-items:start; gap:5mm; margin:1mm 0 3mm; }
      #fm-print .fm-plan { min-width:0; }
      #fm-print .fm-plan svg { max-height:139mm; }
      #fm-print .fm-plan-aside { padding:3mm; border-left:1px solid #d5dfe8; }
      #fm-print .fm-plan-aside .fm-legend { display:flex; flex-direction:column; gap:2mm; margin:0 0 4mm; }
      #fm-print .fm-plan-aside .fm-legend span { white-space:normal; margin:0; }
      #fm-print .fm-plan-aside .fm-note { margin:0 0 3mm; }
      #fm-print .fm-matrix-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6mm; align-items:start; margin:2mm 0 4mm; }
      #fm-print .fm-matrix-grid > div { min-width:0; }
      #fm-print .fm-vertical svg { max-height:66mm; }
      #fm-print .fm-history-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4mm; margin:2mm 0 4mm; }
      #fm-print .fm-point { break-inside:avoid; border:1px solid #d5dfe8; border-radius:2mm; padding:3mm; min-width:0; }
      #fm-print .fm-chart-title { font-weight:600; font-size:9pt; margin:0 0 1mm; }
      #fm-print .fm-chart { min-width:0; }
      #fm-print table { width:100%; border-collapse:collapse; table-layout:fixed; font-variant-numeric:tabular-nums; }
      #fm-print th,#fm-print td { border-bottom:1px solid #dbe3eb; padding:1.05mm 1mm; text-align:right; font-size:9pt; line-height:1.2; vertical-align:middle; white-space:nowrap; }
      #fm-print th { background:#edf3f7; font-weight:600; }
      #fm-print td:first-child,#fm-print th:first-child { text-align:left; width:17mm; }
      #fm-print .fm-matrix { margin:0 0 1.8mm; }
      #fm-print .fm-matrix th,#fm-print .fm-matrix td { padding:1.55mm .6mm; font-size:9pt; }
      #fm-print .fm-matrix th, #fm-print .fm-matrix td { text-align:center; }
      #fm-print .fm-matrix td:first-child,#fm-print .fm-matrix th:first-child { text-align:left; width:14mm; }
      #fm-print .fm-date { display:block; font-size:6.8pt; font-weight:400; margin-top:.5mm; color:#53677b; }
      #fm-print .fm-weather { font-size:7pt; gap:1mm; margin-top:.5mm; }
      #fm-print .fm-weather svg { width:4mm!important; height:4mm!important; }
      #fm-print .fm-na { color:#7a8793; }
      #fm-print .fm-legend { margin:1mm 0; font-size:9pt; }
      #fm-print .fm-legend span { margin-right:3mm; white-space:nowrap; }
      #fm-print .fm-caption { font-size:9pt; color:#53677b; margin-bottom:2mm; }
    }`;
  document.head.append(style);
  const printRoot = document.createElement('div');
  printRoot.id = 'fm-print';
  document.querySelector('main').append(printRoot);

  // Common vertical ranges per metric let readers compare different points.
  const nice = x => { const p = 10 ** Math.floor(Math.log10(Math.max(1, x))); return [1,2,5,10].find(v => v*p >= x)*p; };
  function range(history, key, nonnegative = false, indices = ids.map((_,i)=>i)) {
    let max = 1;
    for (const d of history) for (const i of indices) if(numeric(d[i][key])) max = Math.max(max, Math.abs(d[i][key]));
    const bound = nice(max * 1.06);
    return nonnegative ? [0,bound] : [-bound,bound];
  }
  function chart(values, bounds, color) {
    const W=340,H=142,L=39,R=329,T=9,B=107;
    const [lo,hi]=bounds, x=j=>values.length===1?(L+R)/2:L+j*(R-L)/(values.length-1), y=v=>B-(v-lo)/(hi-lo)*(B-T);
    const tx=(a,b,t,anchor='middle',fill='#53677b',size=10)=>`<text x="${a}" y="${b}" text-anchor="${anchor}" fill="${fill}" font-size="${size}">${e(t)}</text>`;
    let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Динамика смещения по всем циклам, мм" xmlns="http://www.w3.org/2000/svg">`;
    for(let i=0;i<=4;i++) {const v=lo+(hi-lo)*i/4, yy=y(v); s+=`<line x1="${L}" y1="${yy}" x2="${R}" y2="${yy}" stroke="${Math.abs(v)<1e-8?'#8795a3':'#e1e7ed'}" stroke-width="${Math.abs(v)<1e-8?1.3:0.8}"/>`+tx(L-4,yy+3,f(v),'end');}
    s+=`<line x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="#c6d0da"/>`;
    const stride=Math.max(1,Math.ceil((values.length-1)/5));
    for(let j=0;j<values.length;j++) {
      if(j===0 || j===values.length-1 || (j%stride===0 && values.length-1-j>=stride*.65)) s+=tx(x(j),B+15,'Ц'+cycles[j].number);
    }
    let d='', open=false;
    values.forEach((v,j)=>{if(numeric(v)){d+=(open?'L':'M')+x(j)+' '+y(v)+' ';open=true;}else open=false;});
    s+=`<path d="${d}" stroke="${color}" fill="none" stroke-width="2" stroke-linejoin="round"/>`;
    const radius=values.length>40?1.3:2.6;
    values.forEach((v,j)=>{if(numeric(v))s+=`<circle cx="${x(j)}" cy="${y(v)}" r="${radius}" fill="${color}"><title>Цикл ${e(cycles[j].number)} · ${e(dateLabel(cycles[j].date))}: ${e(f(v,true))} мм</title></circle>`;});
    s+=tx((L+R)/2,137,'Цикл наблюдений','middle','#53677b',9);
    return s+'</svg>';
  }
  // The original plan emits circle/title and a leader, rectangle, text triplet
  // for each named point. Bind by the exact point ID, never by proximity.
  function improvePlanLabels() {
    const svg=el('plan'); if(!svg) return;
    if(svg.querySelector('[data-fm-callouts]')) return;
    const ns='http://www.w3.org/2000/svg';
    const node=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
    const direct=[...svg.children], known=new Set(ids), anchors=new Map();
    for(const n of direct) if(n.localName==='circle'){
      const id=(n.querySelector('title')?.textContent||'').split(' · ')[0];
      if(known.has(id)) anchors.set(id,{x:+n.getAttribute('cx'),y:+n.getAttribute('cy')});
    }
    const labels=[];
    for(const n of direct) if(n.localName==='text'){
      const id=(n.textContent||'').split(' · ')[0];
      if(!anchors.has(id)) continue;
      const rect=n.previousElementSibling, leader=rect?.previousElementSibling;
      if(rect?.localName!=='rect'||leader?.localName!=='line') continue;
      const p=anchors.get(id);
      if(Math.hypot(+leader.getAttribute('x1')-p.x,+leader.getAttribute('y1')-p.y)>.01) continue;
      const width=+rect.getAttribute('width'),height=+rect.getAttribute('height');
      if(!(width>0&&height>0))continue;
      labels.push({id,p,rect,leader,text:n,w:width,h:height});
    }
    if(!labels.length)return;
    // Avoid every original displacement arrow, including the arrowhead.
    const segments=[];
    for(const g of direct) if(g.localName==='g'){
      const title=g.querySelector('title')?.textContent||'',id=title.split(':')[0];
      if(!anchors.has(id))continue;
      const poly=g.querySelector('polygon'), shaft=g.querySelector('line');
      if(!poly||!shaft)continue;
      const coords=(poly.getAttribute('points')||'').trim().split(/[,\s]+/).map(Number);
      if(coords.length<6||!coords.every(Number.isFinite))continue;
      segments.push({id,a:anchors.get(id),b:{x:coords[0],y:coords[1]},kind:'arrow'});
      const [x,y,u,v,r,s]=coords;
      segments.push({id,a:{x:u,y:v},b:{x:r,y:s},kind:'arrow'});
    }
    const onMain=ids.filter(id=>id!=='X8');
    for(let i=1;i<onMain.length;i++) if(anchors.has(onMain[i-1])&&anchors.has(onMain[i]))segments.push({id:'',a:anchors.get(onMain[i-1]),b:anchors.get(onMain[i]),kind:'fence'});
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const overlap=(a,b,pad=4)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y;
    const contains=(r,p,pad=0)=>p.x>=r.x-pad&&p.x<=r.x+r.w+pad&&p.y>=r.y-pad&&p.y<=r.y+r.h+pad;
    function intersects(a,b,c,d){
      const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
      if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))return false;
      return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
    }
    function segmentBox(a,b,r,pad=0){
      const q={x:r.x-pad,y:r.y-pad,w:r.w+2*pad,h:r.h+2*pad};
      if(contains(q,a)||contains(q,b))return true;
      const c=[{x:q.x,y:q.y},{x:q.x+q.w,y:q.y},{x:q.x+q.w,y:q.y+q.h},{x:q.x,y:q.y+q.h}];
      return c.some((p,i)=>intersects(a,b,p,c[(i+1)%4]));
    }
    const edge=(q,p)=>({x:Math.max(q.x,Math.min(q.x+q.w,p.x)),y:Math.max(q.y,Math.min(q.y+q.h,p.y))});
    const used=[], placed=[];
    // Leave room for the original map attribution in the lower right.
    if(el('basemap')?.value==='osm') used.push({x:616,y:508,w:197,h:25});
    // Dense clusters get first choice. Stable tie-break preserves point identity.
    labels.sort((a,b)=>{
      const density=l=>[...anchors.values()].filter(p=>dist(p,l.p)<85).length;
      return density(b)-density(a)||ids.indexOf(a.id)-ids.indexOf(b.id);
    });
    for(const l of labels){
      let best=null,scoreBest=Infinity;
      for(const r of [14,22,32,44,58,76,98,125,155,190,230,280]){
        for(let k=0;k<16;k++){
          const ang=k*Math.PI/8,dx=Math.cos(ang),dy=Math.sin(ang);
          const q={x:l.p.x+dx*(r+l.w/2)-l.w/2,y:l.p.y+dy*(r+l.h/2)-l.h/2,w:l.w,h:l.h};
          if(q.x<91||q.y<65||q.x+q.w>809||q.y+q.h>528)continue;
          const end=edge(q,l.p),length=dist(l.p,end);
          if(length<11)continue;
          const start={x:l.p.x+(end.x-l.p.x)*5/length,y:l.p.y+(end.y-l.p.y)*5/length};
          let score=length;
          for(const [id,p] of anchors){if(contains(q,p,8))score+=100000;if(id!==l.id&&segmentBox(start,end,{x:p.x-4,y:p.y-4,w:8,h:8},2))score+=3500;}
          for(const b of used){if(overlap(q,b))score+=100000;if(segmentBox(start,end,b,2))score+=3500;}
          for(const seg of segments){
            if(segmentBox(seg.a,seg.b,q,4))score+=seg.kind==='arrow'?100000:4000;
            if(intersects(start,end,seg.a,seg.b))score+=seg.kind==='arrow'?5000:250;
          }
          for(const other of placed){if(segmentBox(other.start,other.end,q,3))score+=3500;if(intersects(start,end,other.start,other.end))score+=3500;}
          if(score<scoreBest){scoreBest=score;best={q,start,end};}
        }
      }
      // An unlikely exceptionally dense view may use the original placement.
      if(!best){const q={x:+l.rect.getAttribute('x'),y:+l.rect.getAttribute('y'),w:l.w,h:l.h};best={q,start:l.p,end:edge(q,l.p)};}
      used.push(best.q);placed.push({...l,...best});
    }
    const group=node('g',{'data-fm-callouts':'v22','aria-label':'Подписи контрольных точек с выносками'});
    const leaders=node('g',{}), boxes=node('g',{});group.append(leaders,boxes);
    for(const l of placed){
      l.leader.remove();l.rect.remove();l.text.remove();
      // Solid dark leader with a white halo, without an arrowhead. The base is
      // the actual zero-cycle point. Keep movement arrows visually distinct.
      const coords={x1:l.start.x,y1:l.start.y,x2:l.end.x,y2:l.end.y,'stroke-linecap':'round','data-point':l.id};
      leaders.append(node('line',{...coords,stroke:'#fff','stroke-width':4.2}),node('line',{...coords,stroke:'#475569','stroke-width':1.65}));
      l.rect.setAttribute('x',l.q.x);l.rect.setAttribute('y',l.q.y);l.rect.setAttribute('fill-opacity','1');l.rect.setAttribute('stroke','#cbd5e1');l.rect.setAttribute('stroke-width','.65');
      l.text.setAttribute('x',l.q.x+6);l.text.setAttribute('y',l.q.y+13.5);
      const g=node('g',{'data-point':l.id});g.append(l.rect,l.text);boxes.append(g);
    }
    svg.append(group);
  }
  // The main script calls plan() synchronously from render(). Upgrade the labels
  // immediately at the end of that render; no observers or recurring callbacks.
  try {
    if(typeof plan==='function'){
      const originalPlan=plan;
      plan=function(...args){const result=originalPlan.apply(this,args);try{improvePlanLabels();}catch(err){console.error('Fence callouts:',err);}return result;};
    }
    improvePlanLabels();
  }catch(err){console.error('Fence callouts:',err);}

  function cloneSvg(id) {
    const original=el(id); if(!original) return '';
    const clone=original.cloneNode(true);
    const localIds=new Map();
    for(const n of [clone,...clone.querySelectorAll('[id]')]) if(n.id){localIds.set(n.id,'fm-copy-'+n.id);n.id='fm-copy-'+n.id;}
    for(const n of [clone,...clone.querySelectorAll('*')]) for(const attr of [...n.attributes]){
      let val=attr.value;
      for(const [oldId,newId] of localIds){val=val.split('url(#'+oldId+')').join('url(#'+newId+')');if(val==='#'+oldId)val='#'+newId;}
      if(val!==attr.value)n.setAttribute(attr.name,val);
    }
    return clone.outerHTML;
  }
  // Weather symbols are inline vectors, independent of OS emoji/fonts.
  const cloudPath = '<path d="M4.2 9.5H12a2.8 2.8 0 0 0 .1-5.6 4.1 4.1 0 0 0-7.9.9 2.35 2.35 0 0 0 0 4.7Z"/>';
  const weatherIcons = {
    none: ['Без осадков', '<g transform="translate(0 2)">'+cloudPath+'</g>'],
    snow: ['Снег', '<path d="M8 1V15M2 4.5L14 11.5M2 11.5L14 4.5M5.5 2.5L8 5L10.5 2.5M5.5 13.5L8 11L10.5 13.5M2.5 7L5 6.3L4.4 3.8M11.6 12.2L11 9.7L13.5 9M2.5 9L5 9.7L4.4 12.2M11.6 3.8L11 6.3L13.5 7"/>'],
    rain: ['Дождь', cloudPath+'<path d="M5 11.5L4 14M9 11.5L8 14M13 11.5L12 14"/>'],
    mixed: ['Смешанные осадки', cloudPath+'<path d="M5.5 11V15M3.5 12L7.5 14M3.5 14L7.5 12M12 11.5L11 14.5"/>'],
    precip: ['Осадки', cloudPath+'<path d="M5 12H5.01M8 14H8.01M11 12H11.01" stroke-width="2"/>']
  };
  function weatherHeader(c) {
    const w=c.weather;
    if(!w || !numeric(w.temperature) || !weatherIcons[w.precipitation]) return '<span class="fm-weather" title="Погодные данные недоступны">—</span>';
    const [label,paths]=weatherIcons[w.precipitation];
    const preliminary=w.source!=='archive';
    const tip=`${label}. Температура воздуха, среднее за 10:00 и 11:00 МСК. ${preliminary?'Предварительные модельные данные':'Архив ERA5'}.`;
    const temp=Math.abs(w.temperature)<.05?'0':(w.temperature<0?'−':'+')+Math.abs(w.temperature).toFixed(1).replace('.',',').replace(/,0$/,'');
    return `<span class="fm-weather" title="${e(tip)}"><span>${temp}°${preliminary?'*':''}</span><svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${e(label)}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></span>`;
  }
  function weatherNote(first,last) {
    const visible=cycles.slice(first,last), used=new Set(visible.map(c=>c.weather?.precipitation).filter(Boolean));
    const legend=Object.entries(weatherIcons).filter(([key])=>used.has(key)).map(([key,[label,paths]])=>`<span style="display:inline-flex;align-items:center;gap:3px;margin-right:8px;white-space:nowrap"><svg viewBox="0 0 16 16" style="width:15px!important;height:15px!important;display:inline-block!important" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>${e(label.toLowerCase())}</span>`).join('');
    return `<p class="fm-note">Погода в 10–11 ч МСК: средняя температура по двум часовым значениям и осадки за этот час. Источник: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0; модельные данные района объекта). ${visible.some(c=>c.weather && c.weather.source!=='archive')?'* — предварительные данные; могут уточняться. ':''}${visible.some(c=>!c.weather)?'— в заголовке: погода недоступна. ':''}${legend}</p>`;
  }
  function matrix(title,key,history,first,last,signed) {
    const inds=ids.map((_,i)=>i);
    const head=cycles.slice(first,last).map(c=>`<th>Ц${e(c.number)}<span class="fm-date">${e(c.date==='Дата не указана'?'без даты':dateLabel(c.date))}</span>${weatherHeader(c)}</th>`).join('');
    const rows=inds.map(i=>`<tr><td>${e(ids[i])}</td>${history.slice(first,last).map(d=>{const v=d[i][key];return `<td${numeric(v)?'':' class="fm-na"'}>${f(v,signed)}</td>`;}).join('')}</tr>`).join('');
    return `<h3>${title}, мм</h3><table class="fm-matrix"><thead><tr><th>Точка</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  const matrixCaption = 'Все смещения рассчитаны относительно нулевого цикла (Ц0). Столбец Ц0 не приводится, поскольку он является базой отсчёта; — означает, что показатель не определяется.';
  const noRepeatCaption = 'Повторные циклы пока не опубликованы.';
  const x8Note = 'X8: в циклах 1 и 2 использованы подставленные исходные координаты, а не фактические измерения.';
  function pointBlock(id,i,history,boundsCross,boundsFull,latest) {
    const key=axes[i]?'cross':'s';
    const values=history.map(d=>d[i][key]);
    const label=key==='cross'?'Поперечное смещение, мм':'Полное горизонтальное, мм';
    const bounds=key==='cross'?boundsCross:boundsFull;
    return `<div class="fm-point"><h3>Точка ${e(id)}${key==='s'?' · дополнительная':''}</h3><div class="fm-chart"><p class="fm-chart-title">${label}</p>${chart(values,bounds,key==='cross'?'#1769ad':'#ac7615')}</div><p class="fm-note">Последний цикл №${e(latest.number)}: ${f(values.at(-1),key==='cross')} мм.</p></div>`;
  }
  const historyCaption='Все опубликованные циклы относительно нулевого. Единая шкала поперечных смещений; для дополнительной точки X8 — полное горизонтальное смещение с отдельной шкалой. Вертикальные смещения приведены в сводной таблице. Ось времени показывает порядок циклов; даты — в таблицах.';
  function installWebHistory() {
    const main=document.querySelector('main');
    const history=cycles.map(c=>calc(c.p)), latest=cycles.at(-1);
    const boundsCross=range(history,'cross');
    const boundsFull=range(history,'s',true,ids.map((_,i)=>i).filter(i=>!axes[i]));
    const period=`Циклы №${cycles[0].number}–${latest.number} · ${cycles.length} циклов · ${ids.length} точек`;
    const historySection=document.createElement('section');
    historySection.id='fm-web-history';
    historySection.innerHTML=`<h2>2. Динамика по контрольным точкам</h2><p class="fm-note">${e(period)}. ${e(baselineLabel())}</p><p class="fm-caption">${historyCaption}</p><div class="fm-history-grid">${ids.map((id,i)=>pointBlock(id,i,history,boundsCross,boundsFull,latest)).join('')}</div>`;
    const matrixSection=document.createElement('section');
    matrixSection.id='fm-web-matrices';
    matrixSection.innerHTML=`<h2>3. Сводные таблицы динамики</h2><p class="fm-caption">${e(period)}. ${e(baselineLabel())} ${e(matrixCaption)} При необходимости прокрутите таблицу вправо.</p>${cycles.length===1?`<p class="fm-note">${e(noRepeatCaption)}</p>`:['cross','dh'].map((key,i)=>matrix(i?'Вертикальное смещение':'Поперечное смещение',key,history,1,cycles.length,true).replace('<table','<div class="fm-scroll" tabindex="0" role="region" aria-label="'+(i?'Вертикальные':'Поперечные')+' смещения по всем циклам"><table').replace('</table>','</table></div>')).join('')}<p class="fm-note">Поперечное: + вправо, − влево. Вертикальное: + подъём, − осадка.</p>${cycles.length>1?weatherNote(1,cycles.length):''}${cycles.length>1?`<p class="fm-note">${e(x8Note)}</p>`:''}`;
    // Keep the original SVGs, selects and table nodes alive for render(), but hide the redundant sections.
    for (const id of ['trend','vertical','rows']) {
      const section=el(id)?.closest('section');
      if(section){ section.hidden=true; section.classList.add('fm-obsolete'); }
    }
    const planSection=el('plan')?.closest('section');
    if(planSection){
      const comparison=document.createElement('p');
      comparison.id='fm-plan-comparison';
      comparison.textContent=comparisonLabel();
      const heading=planSection.querySelector('h2');
      if(heading) heading.after(comparison); else planSection.prepend(comparison);
    }
    // Remove visible coordinate-reference labels, without changing projection constants or math.
    const osmOption=el('basemap')?.querySelector('option[value="osm"]');
    if(osmOption) osmOption.textContent='OpenStreetMap';
    const notice=el('mapNotice');
    if(notice){
      const link=notice.querySelector('a');
      notice.textContent='Подложка используется только для ориентирования; точность привязки не подтверждена контрольными измерениями. Расчёты смещений выполняются в исходной системе координат. ';
      if(link) notice.append(link);
    }
    const intro=main.querySelector('h1 + p');
    if(intro && intro.textContent.includes('Онлайн-версия')) intro.textContent='Онлайн-версия · динамика по всем циклам · север сверху';
    main.insertBefore(historySection,printRoot);
    main.insertBefore(matrixSection,printRoot);
  }
  function prepare() {
    const latest=cycles[cycles.length-1];
    const history=cycles.map(c=>calc(c.p));
    const boundsCross=range(history,'cross');
    const boundsFull=range(history,'s',true,ids.map((_,i)=>i).filter(i=>!axes[i]));
    const period=`Циклы №${cycles[0].number}–${latest.number} · ${cycles.length} циклов · ${ids.length} точек`;
    const sheets=[];
    const sheet=(title,body,kicker='Геодезический мониторинг забора')=>sheets.push(`<section class="fm-sheet"><p class="fm-kicker">${e(kicker)}</p><h2>${title}</h2><p class="fm-note">${e(period)}. ${e(baselineLabel())}</p>${body}</section>`);
    sheet('1. План забора',`<p><b>${e(comparisonLabel())}</b></p><p class="fm-note">${e(readOption('area'))} · ${e(readOption('mode'))} · ${e(/openstreetmap|osm/i.test(readOption('basemap'))?'OpenStreetMap':'Без подложки')}</p><div class="fm-plan-layout"><div class="fm-plan">${cloneSvg('plan')}</div><aside class="fm-plan-aside"><h3>Условные обозначения</h3><div class="fm-legend">${el('legend').innerHTML}</div><p class="fm-note">${e(el('planNote').textContent)}</p><p class="fm-note">Север сетки сверху. Поперечные смещения: + вправо, − влево по ходу X1 → S1. X8 — отдельная точка, для неё показывается полный горизонтальный вектор. Подложка, если включена, используется только для ориентирования.</p></aside></div>`);
    for(let first=0;first<ids.length;first+=6){
      const points=ids.slice(first,first+6).map((id,j)=>pointBlock(id,first+j,history,boundsCross,boundsFull,latest)).join('');
      sheet('2. Динамика по контрольным точкам',`<p class="fm-caption">${historyCaption}</p><div class="fm-history-grid">${points}</div>`);
    }
    if(cycles.length===1) sheet('3. Сводные таблицы динамики',`<p class="fm-caption">${e(matrixCaption)}</p><p class="fm-note">${e(noRepeatCaption)}</p>`);
    for(let first=1;first<cycles.length;first+=8){
      const last=Math.min(first+8,cycles.length);
      sheet('3. Сводные таблицы динамики',`<p class="fm-caption">Циклы №${e(cycles[first].number)}–${e(cycles[last-1].number)}. ${e(matrixCaption)}</p><div class="fm-matrix-grid"><div>${matrix('Поперечное смещение','cross',history,first,last,true)}</div><div>${matrix('Вертикальное смещение','dh',history,first,last,true)}</div></div><p class="fm-note">Поперечное: + вправо, − влево. Вертикальное: + подъём, − осадка.</p>${weatherNote(first,last)}${first===1?`<p class="fm-note">${e(x8Note)}</p>`:''}`);
    }
    printRoot.innerHTML=sheets.map((html,i)=>html.replace('</section>',`<div class="fm-footer"><span>Мониторинг · смещения в мм</span><span>${i+1} / ${sheets.length}</span></div></section>`)).join('');
  }
  // Generate at load/change so that the printable map has time to use cached tiles.
  // beforeprint refreshes the report for the current view, including Ctrl+P.
  // Errors fall back to the original print layout rather than an empty document.
  function removeCrsLabels() {
    const walker=document.createTreeWalker(printRoot,NodeFilter.SHOW_TEXT);
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    for(const node of nodes){
      if(node.parentElement?.closest('style,script')) continue;
      node.nodeValue=node.nodeValue.replace(/\s*\([^)]*(?:МГГТ|MGGT|ЕФТ|EFT)[^)]*\)/giu,'').replace(/(?:МГГТ|MGGT)\s*[/·–—-]\s*(?:ЕФТ|EFT)|(?:ЕФТ|EFT)\s*[/·–—-]\s*(?:МГГТ|MGGT)/giu,'').replace(/МГГТ|MGGT|ЕФТ|EFT/giu,'');
    }
  }
  function refresh() {
    try { const comparison=el('fm-plan-comparison'); if(comparison) comparison.textContent=comparisonLabel(); prepare(); removeCrsLabels(); style.disabled=false; }
    catch (err) { style.disabled=true; printRoot.innerHTML=''; printRoot.style.display='none'; console.error('Fence print report:',err); }
  }
  for(const id of ['cycle','scale','mode','area','basemap','mapOpacity']){
    const n=el(id); if(n)n.addEventListener(id==='mapOpacity'?'input':'change',refresh);
  }
  window.addEventListener('beforeprint',refresh);
  try { installWebHistory(); } catch(err) { console.error('Fence web history:',err); }
  refresh();
})();
