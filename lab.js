(() => {
  function init() {
    const root = document.querySelector('.wdi');
    if (!root) return;
    const el = id => root.querySelector('#lab-' + id);
    const [country,compare,metric,view,stats,chart,year,current,status,retry,source,download,table] =
      'country compare indicator view stats chart year current status retry source download table'.split(' ').map(el);
    const en = root.lang === 'en', t = (es,english) => en ? english : es;
    const format = new Intl.NumberFormat(en ? 'en-US' : 'es-EC', {maximumFractionDigits:2});
    const number = n => format.format(n);
    const unit = () => metric.value === 'SI.POV.GINI' ? '' : '%';
    const value = n => n == null ? '—' : number(n) + unit();
    const label = node => node.selectedOptions[0].textContent;
    const ink = ['#006b69','#9d4a22'];
    const saved = new Map();
    // World Bank DataBank, WDI, Ecuador, NY.GDP.MKTP.KD.ZG. Rounded data for first paint and outages.
    const backup = new Map([-0.7,6.0,1.0,0.2,-9.2,9.4,5.9,1.8,-1.9,3.7].map((v,i) => [2016+i,v]));
    let request, data = [], years = [], cursor, selected, x, y;
    function html(parent, tag, content) {
      const child = document.createElement(tag);
      if (content !== undefined) child.textContent = content;
      parent.append(child);
      return child;
    }
    function svg(tag, attrs, content, parent=chart) {
      const child = document.createElementNS('http://www.w3.org/2000/svg',tag);
      for (const [key,v] of Object.entries(attrs)) child.setAttribute(key,v);
      if (content !== undefined) child.textContent = content;
      parent.append(child);
      return child;
    }
    function mark(date) {
      selected = date;
      current.textContent = year.value = String(date);
      cursor.replaceChildren();
      svg('line',{x1:x(date),x2:x(date),y1:12,y2:chart.clientHeight-29,stroke:'#83969e','stroke-dasharray':'3 4'},undefined,cursor);
      data.forEach((s,i) => {
        const v = s.points.get(date);
        s.output.textContent = value(v);
        s.legend.textContent = s.name + ' · ' + date;
        if (v != null) svg('circle',{cx:x(date),cy:y(v),r:5.5,fill:ink[i],stroke:'#fff','stroke-width':2},undefined,cursor);
      });
      year.setAttribute('aria-valuetext',[date,...data.map(s => s.name+' '+value(s.points.get(date)))].join(', '));
    }
    function draw() {
      if (!years.length) return;
      const width=chart.clientWidth, height=chart.clientHeight;
      if (!width || !height) return;
      const first=years[0], last=years.at(-1), values=data.flatMap(s => Array.from(s.points.values()));
      const bottom=height-29, top=14;
      const min=Math.min(...values), max=Math.max(...values);
      const delta=(max-min || Math.abs(max) || 1)/4;
      const pow=10 ** Math.floor(Math.log10(delta));
      const step=pow * [1,2,2.5,5,10].find(n => n*pow >= delta);
      const low=Math.floor(min/step)-(min===max ? 1 : 0), high=Math.ceil(max/step)+(min===max ? 1 : 0);
      const left=Math.max(36,12 + Math.max(number(high*step).length,number(low*step).length)*7);
      const right=width-20;
      x = date => first===last ? (left+right)/2 : left + (date-first)/(last-first)*(right-left);
      y = v => top + (high-v/step)/(high-low)*(bottom-top);
      chart.replaceChildren();
      chart.setAttribute('viewBox',[0,0,width,height].join(' '));
      chart.setAttribute('aria-label',label(metric)+' · '+data.map(s=>s.name).join(', ')+' · '+first+'–'+last);
      for (let i=low; i<=high; i++) {
        const yy = y(i*step);
        svg('line',{x1:left,x2:right,y1:yy,y2:yy,stroke:i ? '#e1e8ea' : '#81999e'});
        svg('text',{x:left-9,y:yy+4,'text-anchor':'end'},number(i*step));
      }
      const stride = Math.ceil((last-first)*59/(right-left)) || 1;
      for (const date of years) {
        if (date!==first && date!==last && ((date-first)%stride || x(last)-x(date)<51)) continue;
        svg('text',{x:x(date),y:height-5,'text-anchor':'middle'},date);
      }
      data.forEach(({points},i)=>{
        let d='';
        for (const date of years) {
          if (points.has(date)) d += (points.has(date-1) ? 'L' : 'M') + x(date) + ' ' + y(points.get(date)) + ' ';
        }
        svg('path',{d,fill:'none',stroke:ink[i],'stroke-width':2.6,'stroke-linejoin':'round','stroke-dasharray':i ? '7 4':'none'});
        for (const [date,v] of points) svg('circle',{cx:x(date),cy:y(v),r:width>560 ? 3:2.1,fill:ink[i]});
      });
      cursor=svg('g',{});
      mark(selected);
    }
    function display(series) {
      data=series;
      const dates=data.flatMap(s=>Array.from(s.points.keys()));
      years=[];
      stats.replaceChildren();
      table.replaceChildren();
      chart.replaceChildren();
      download.disabled=view.hidden=!dates.length;
      if (!dates.length) return;
      for (let d=Math.min(...dates);d<=Math.max(...dates);d++) years.push(d);
      year.min=years[0];
      year.max=selected=years.at(-1);
      year.disabled=years.length===1;
      data.forEach(s=>{
        const group = html(stats,'div');
        s.legend=html(group,'span');
        s.output=html(group,'strong');
      });
      const grid=html(table,'table');
      html(grid,'caption',label(metric));
      const tr=html(html(grid,'thead'),'tr');
      [t('Año','Year'),...data.map(s=>s.name)].forEach(n=>html(tr,'th',n).scope='col');
      const body=html(grid,'tbody');
      for (const yr of [...years].reverse()) {
        const row=html(body,'tr');
        html(row,'th',yr).scope='row';
        data.forEach(s=>html(row,'td',value(s.points.get(yr))));
      }
      draw();
    }
    async function getSeries(node,signal) {
      const code=node.value, name=label(node), key=code+'/'+metric.value;
      if (saved.has(key)) return saved.get(key);
      const end=new Date().getFullYear();
      const url='https://api.worldbank.org/v2/country/'+code+'/indicator/'+metric.value+'?format=json&date=2000:'+end+'&per_page=100';
      const response=await fetch(url,{signal});
      if (!response.ok) throw new Error('HTTP '+response.status);
      const json=await response.json();
      if (!Array.isArray(json?.[1])) throw new Error('No series');
      const points=new Map();
      for (const point of json[1]) {
        const d=Number(point.date);
        if (Number.isInteger(d) && d>=2000 && d<=end && Number.isFinite(point.value)) points.set(d,point.value);
      }
      const result={code,name,points};
      if (points.size) saved.set(key,result);
      return result;
    }
    async function load() {
      request?.abort();
      const controller=request=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),12000);
      if (country.value===compare.value) compare.value='';
      for (const opt of compare.options) opt.disabled=opt.value===country.value;
      const controls=compare.value ? [country,compare] : [country];
      source.href='https://data.worldbank.org/indicator/'+metric.value+'?locations='+controls.map(s=>s.selectedOptions[0].dataset.iso).join('-');
      const initial=country.value==='ECU' && metric.value==='NY.GDP.MKTP.KD.ZG' && !compare.value;
      const snapshot={code:'ECU',name:'Ecuador',points:backup};
      retry.hidden=true;
      display(initial ? [snapshot] : []);
      if (initial) download.disabled=true;
      status.textContent=initial ? t('Vista previa 2016–2025 · Consultando la serie completa…','Preview 2016–2025 · Retrieving the full series…') : t('Consultando al Banco Mundial…','Retrieving World Bank data…');
      const results=await Promise.allSettled(controls.map(node=>getSeries(node,controller.signal)));
      clearTimeout(timeout);
      if (request!==controller) return;
      const errors=[], empty=[];
      const series=results.map((result,i)=>{
        const node=controls[i];
        if (result.status==='fulfilled') {
          if (!result.value.points.size) empty.push(label(node));
          return result.value;
        }
        errors.push(label(node));
        return {code:node.value,name:label(node),points:new Map()};
      });
      retry.hidden=!errors.length && !empty.length;
      if (initial && !retry.hidden) {
        display([snapshot]);
        status.textContent=t('La serie completa no está disponible. Se muestra una copia de 2016 a 2025 redondeada a un decimal.','The full series is unavailable. Showing a saved copy for 2016–2025 rounded to one decimal place.');
        source.href='https://databank.worldbank.org/reports.aspx?country=ECU%2CLAC&series=NY.GDP.MKTP.KD.ZG&source=2';
        return;
      }
      display(series);
      const notes=[];
      if (errors.length) notes.push(t('No se pudo consultar la serie de ','Could not retrieve data for ')+errors.join(', ')+'.');
      if (empty.length) notes.push(t('Sin datos para ','No data for ')+empty.join(', ')+'.');
      if (years.length) notes.push(series.filter(s=>s.points.size).map(s=>s.name+' · '+Math.max(...s.points.keys())).join('  /  '));
      status.textContent=notes.length && years.length ? [...notes.slice(0,-1),t('Último dato disponible','Latest observation')+' — '+notes.at(-1)].join(' ') : notes.join(' ');
    }
    chart.addEventListener('pointermove',inspect);
    chart.addEventListener('pointerdown',inspect);
    function inspect(event) {
      if (!years.length) return;
      const px=event.clientX-chart.getBoundingClientRect().left;
      const closest=years.reduce((a,b)=>Math.abs(x(a)-px)<Math.abs(x(b)-px) ? a:b);
      if (closest!==selected) mark(closest);
    }
    year.addEventListener('input',()=>mark(Number(year.value)));
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(chart);
    else window.addEventListener('resize',draw);
    [country,compare,metric].forEach(node=>node.addEventListener('change',load));
    retry.addEventListener('click',load);
    download.addEventListener('click',()=>{
      const rows=['country,indicator,year,value'];
      for (const s of data) for (const d of years) if (s.points.has(d)) rows.push([s.code,metric.value,d,s.points.get(d)].join(','));
      const blob=new Blob([rows.join('\r\n')],{type:'text/csv;charset=utf-8'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='WDI-'+data.map(s=>s.code).join('-')+'-'+metric.value+'-'+years[0]+'-'+years.at(-1)+'.csv';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
    });
    load();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
