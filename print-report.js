/* Fence Monitor v19: compact weather headers and print layout. Uses the existing calc(). */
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
    .fm-weather svg { width:13px!important; height:13px!important; display:inline-block!important; flex:none; }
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
      @page { size:A4 portrait; margin:12mm 12mm 13mm; }
      html,body { background:#fff!important; color:#17283b!important; margin:0!important; padding:0!important; }
      main { max-width:none!important; width:auto!important; margin:0!important; padding:0!important; }
      main > :not(#fm-print) { display:none!important; }
      #fm-print { display:block!important; font:10pt/1.35 system-ui,sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      #fm-print * { box-sizing:border-box; }
      #fm-print .fm-sheet { margin:0; padding:0; border:0; border-radius:0; break-after:page; page-break-after:always; break-inside:avoid; }
      #fm-print .fm-sheet:last-child { break-after:auto; page-break-after:auto; }
      #fm-print .fm-kicker { font-size:9pt; font-weight:600; color:#53677b; margin:0 0 2mm; }
      #fm-print h1 { font-size:20pt; line-height:1.15; margin:0 0 3mm; }
      #fm-print h2 { font-size:16pt; line-height:1.2; margin:0 0 2mm; }
      #fm-print h3 { font-size:11pt; margin:0 0 1.5mm; }
      #fm-print p { margin:0 0 2mm; line-height:1.35; }
      #fm-print .fm-note { color:#53677b; font-size:9pt; }
      #fm-print .fm-rule { border-top:1px solid #d5dfe8; margin:3mm 0; }
      #fm-print .fm-footer { color:#53677b; border-top:1px solid #d5dfe8; padding-top:2mm; margin-top:3mm; font-size:8pt; display:flex; justify-content:space-between; }
      #fm-print svg { display:block; width:100%; height:auto; overflow:visible; }
      #fm-print .fm-plan svg { max-height:121mm; }
      #fm-print .fm-vertical svg { max-height:66mm; }
      #fm-print .fm-history-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:3mm 4mm; }
      #fm-print .fm-point { break-inside:avoid; border:1px solid #d5dfe8; border-radius:2mm; padding:2mm; min-width:0; }
      #fm-print .fm-chart-title { font-weight:600; font-size:9pt; margin:0 0 1mm; }
      #fm-print .fm-chart { min-width:0; }
      #fm-print table { width:100%; border-collapse:collapse; table-layout:fixed; font-variant-numeric:tabular-nums; }
      #fm-print th,#fm-print td { border-bottom:1px solid #dbe3eb; padding:1.05mm 1mm; text-align:right; font-size:9pt; line-height:1.2; vertical-align:middle; white-space:nowrap; }
      #fm-print th { background:#edf3f7; font-weight:600; }
      #fm-print td:first-child,#fm-print th:first-child { text-align:left; width:17mm; }
      #fm-print .fm-matrix { margin:0 0 1.8mm; }
      #fm-print .fm-matrix th,#fm-print .fm-matrix td { padding:.40mm .65mm; font-size:8pt; }
      #fm-print .fm-matrix th, #fm-print .fm-matrix td { text-align:center; }
      #fm-print .fm-matrix td:first-child,#fm-print .fm-matrix th:first-child { text-align:left; width:14mm; }
      #fm-print .fm-date { display:block; font-size:6.8pt; font-weight:400; margin-top:.5mm; color:#53677b; }
      #fm-print .fm-weather { font-size:7pt; gap:1mm; margin-top:.5mm; }
      #fm-print .fm-weather svg { width:3mm!important; height:3mm!important; }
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
  const weatherIcons = {
    none: ['Без осадков', '<circle cx="8" cy="8" r="6"/><path d="M4 12L12 4"/>'],
    snow: ['Снег', '<path d="M8 1V15M2 4.5L14 11.5M2 11.5L14 4.5M5.5 2.5L8 5L10.5 2.5M5.5 13.5L8 11L10.5 13.5"/>'],
    rain: ['Дождь', '<path d="M8 1C6 4 3.5 7 3.5 10a4.5 4.5 0 009 0C12.5 7 10 4 8 1Z"/>'],
    mixed: ['Смешанные осадки', '<path d="M4 1V9M.5 3L7.5 7M.5 7L7.5 3M11 5C9.5 7.5 8 9 8 11a3 3 0 006 0c0-2-1.5-3.5-3-6Z"/>'],
    precip: ['Осадки', '<path d="M3 3L1 7M9 3L7 7M15 3L13 7M6 9L4 13M12 9L10 13"/>']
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
    const legend=Object.entries(weatherIcons).filter(([key])=>used.has(key)).map(([key,[label,paths]])=>`<span style="display:inline-flex;align-items:center;gap:3px;margin-right:8px;white-space:nowrap"><svg viewBox="0 0 16 16" style="width:12px!important;height:12px!important;display:inline-block!important" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>${e(label.toLowerCase())}</span>`).join('');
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
    sheet('1. План забора',`<p><b>${e(comparisonLabel())}</b></p><p class="fm-note">${e(readOption('area'))} · ${e(readOption('mode'))} · ${e(/openstreetmap|osm/i.test(readOption('basemap'))?'OpenStreetMap':'Без подложки')}</p><div class="fm-plan">${cloneSvg('plan')}</div><div class="fm-legend">${el('legend').innerHTML}</div><p class="fm-note">${e(el('planNote').textContent)}</p><p class="fm-note">Север сетки сверху. Поперечные смещения: + вправо, − влево по ходу X1 → S1. X8 — отдельная точка, для неё показывается полный горизонтальный вектор. Подложка, если включена, используется только для ориентирования.</p>`);
    for(let first=0;first<ids.length;first+=6){
      const points=ids.slice(first,first+6).map((id,j)=>pointBlock(id,first+j,history,boundsCross,boundsFull,latest)).join('');
      sheet('2. Динамика по контрольным точкам',`<p class="fm-caption">${historyCaption}</p><div class="fm-history-grid">${points}</div>`);
    }
    if(cycles.length===1) sheet('3. Сводные таблицы динамики',`<p class="fm-caption">${e(matrixCaption)}</p><p class="fm-note">${e(noRepeatCaption)}</p>`);
    for(let first=1;first<cycles.length;first+=8){
      const last=Math.min(first+8,cycles.length);
      sheet('3. Сводные таблицы динамики',`<p class="fm-caption">Циклы №${e(cycles[first].number)}–${e(cycles[last-1].number)}. ${e(matrixCaption)}</p>${matrix('Поперечное смещение','cross',history,first,last,true)}${matrix('Вертикальное смещение','dh',history,first,last,true)}<p class="fm-note">Поперечное: + вправо, − влево. Вертикальное: + подъём, − осадка.</p>${weatherNote(first,last)}${first===1?`<p class="fm-note">${e(x8Note)}</p>`:''}`);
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
