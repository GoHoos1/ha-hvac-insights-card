const esc = x => String(x ?? "—").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num = x=>typeof x==="number"?Math.round(x*100)/100:"—";
const stamp = t=>new Date(t*1000).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
function graph(title,points,color="#20b6aa"){
  const ys=points.map(p=>p[1]).filter(Number.isFinite);
  if(!ys.length)return "<h3>"+esc(title)+"</h3>Waiting for data";
  const lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo||1;
  let pen=false,path="",dots="";
  points.forEach(([label,v],i)=>{
    if(!Number.isFinite(v)){pen=false;return}
    const x=40+i*304/Math.max(points.length-1,1),y=98-(v-lo)*79/span;
    path+=(pen?"L":"M")+x+" "+y;pen=true;
    dots+='<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+color+'"><title>'+esc(label)+" · "+num(v)+'</title></circle>';
  });
  return '<h3>'+esc(title)+'</h3><svg role="img" aria-label="'+esc(title)+'" viewBox="0 0 356 124"><path stroke="currentColor" opacity=".16" d="M40 19H344 M40 58H344 M40 98H344"/><text x="0" y="102">'+num(lo)+'</text><text x="0" y="22">'+(hi===lo?"":num(hi))+'</text><path stroke="'+color+'" stroke-width="2" fill="none" d="'+path+'"/>'+dots+'<text x="40" y="119">'+esc(points[0][0])+'</text><text text-anchor="end" x="344" y="119">'+esc(points.at(-1)[0])+'</text></svg>';
}
function heatmap(h,cycles){
  if(!h?.coverage)return "Waiting for HVAC Insights 0.2.0";
  const all=Object.keys(h.coverage), buckets=all.filter(b=>b!=="any").map(Number).sort((a,b)=>a-b);
  if(!all.length)return "Waiting for the first complete minute.";
  const keys=[];
  for(let i=buckets[0];i<=buckets.at(-1)&&keys.length<100;i+=5)keys.push(String(i));
  if(all.includes("any"))keys.push("any");
  const rows=keys.map(k=>(h.coverage[k]||[0,0,0,0,0,0]).slice(cycles?3:0,cycles?6:3));
  const max=Math.max(1,...rows.flat());
  let s='<div class="matrix"><small>Outside</small><small>Heat</small><small>Cool</small><small>Idle</small>';
  rows.forEach((r,i)=>{
    const k=keys[i];
    s+='<b>'+(k==="any"?"Unknown":esc(k)+"°F")+'</b>';
    r.forEach((v,j)=>{
      const rgb=["229,130,42","51,147,224","35,167,148"][j];
      const value=cycles?v:v>=60?num(v/60)+"h":num(v)+"m";
      s+='<div title="'+v+(cycles?" cycles":" minutes")+'" style="background:rgba('+rgb+','+(v ? .12+.50*Math.sqrt(v/max):.035)+')">'+(v?value:"0")+'</div>';
    });
  });
  return s+'</div><p>Nearest 5°F · darker cells mean more data. '+(cycles?"Complete qualifying intervals, grouped by median outdoor temperature.":"Observed time by operating mode, including short runs.")+'</p>'+esc(h.imported);
}
function health(h,row){
  if(!h)return "Waiting for HVAC Insights 0.2.0";
  let s=row("Reference",h.anchor?new Date(h.anchor*1000).toLocaleDateString():"Provisional · first six pairs");
  if(h.balance)s+=row("Balance point °F · reference → recent",h.balance.map(num).join(" → "));
  if(!Object.keys(h.curves).length)s+="<p>Learning · each outdoor band needs six cycles with paired duct readings.</p>";
  for(const [key,v] of Object.entries(h.curves)){
    s+='<details '+(v.alert?"open":"")+'><summary>'+esc(key)+'°F · '+(v.change==null?"Learning":num(v.change)+"%")+'</summary>'+
     row("Reference period",stamp(v.start)+" – "+stamp(v.end))+
     row("Reference / rolling / recent °F",[v.reference,v.long,v.recent].map(num).join(" / "))+
     row("Comparable cycles",v.n+" over "+v.days+" days")+
     row("Indoor °F/h · reference → recent",v.rate.map(num).join(" → "))+
     row("Idle drift °F/h",v.off?.map(num).join(" → "))+
     row("Estimated duty %",v.duty?.map(num).join(" → "))+
     row("Run min · reference → recent",v.duration.map(num).join(" → "))+
     graph("Delivered ΔT magnitude · °F",v.history.map(([t,y])=>[stamp(t),y]),"#ed9649")+"</details>";
  }
  s+="<p>Changes compare matched cycles. Low coverage, duct losses, airflow and weather can affect results. This cannot diagnose a refrigerant leak.</p><h3>Maintenance</h3>";
  for(const [day,n,v] of h.comparisons||[])s+=row(day+" · "+n+" matched cycles",v==null?"Learning":num(v)+"% split change");
  return s+(h.events.map(([day,note])=>row(day,note)).join("")||"Record a date and work performed in integration options.");
}
function filters(e,tag){
  if(!e)return "";
  return '<div>'+["","Bright","Dim","Dark","Wet","Dry","Day","Night","Frost risk"].map(t=>'<button data-tag="'+t+'" aria-pressed="'+((tag||"")===t)+'">'+(t||"All")+'</button>').join("")+'</div>';
}
function filtered(a,tag){
  if(!tag||!a.environment)return a.health;
  const coverage={};
  for(const [k,v] of Object.entries(a.environment.bins))if(k.startsWith(tag+" "))coverage[k.split(" ")[1]]=[0,0,0,...v];
  return {coverage,imported:tag+" · qualifying intervals only"};
}
function environment(e,row){
  if(!e)return "Waiting for weather observations";
  let s='<h3>Outdoor °F × solar W/m²</h3><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:3px;text-align:center;font-size:12px">'+
    ["°F","0","1–99","100+","300+","600+"].map(k=>"<small>"+k+"</small>").join("");
  const max=Math.max(1,...Object.values(e.grid).flat());
  for(const [k,values] of Object.entries(e.grid).sort((a,b)=>+a[0]-b[0])){
    s+="<b>"+esc(k)+"</b>"+values.map(v=>'<div style="padding:6px 0;border-radius:4px;background:rgba(220,146,23,'+(.04+.55*Math.sqrt(v/max))+')">'+num(v)+'</div>').join("");
  }
  s+='</div><p>Qualifying intervals across all modes. Solar columns show lower bounds.</p><h3>Held-out error · lower is better</h3><p>Temperature alone → weather model. Both use completed cycles. Experimental results do not affect alerts.</p>';
  for(const [k,v] of Object.entries(e.models)){
    const unit=k.endsWith("rate")?"°F/h":k.endsWith("split")?"°F":"min";
    s+='<details><summary>'+esc(k)+" · "+(v.held?num(v.base)+" → "+num(v.weather)+" "+unit:"Learning")+'</summary>'+row("Intervals / days",v.n+" / "+v.days);
    if(v.held){
      s+=row("Held out",v.held)+row("Weather model",v.weather<v.base?"Lower error":"No improvement");
      for(const [i,label] of [[1,"Observed"],[2,"Weather estimate"]])s+=graph(label+" · "+unit,v.points.map(p=>[p[0],p[i]]),i===1?"#20b6aa":"#ed9649");
      s+="<p>Model weights per standard deviation. Associations only.</p>"+Object.entries(v.weights).map(([n,w])=>row(n,w)).join("");
    }
    s+="</details>";
  }
  s+='<details><summary>Solar exposure · W/m²</summary>';
  ["Cycle median","Prior 30 min","Prior hour","Prior 3 hours","Prior 6 hours"].forEach((n,i)=>s+=graph(n,e.lag.map(p=>[stamp(p[0]),p[i+1]]),"#ed9649"));
  s+='</details><details><summary>Median split by outdoor °F</summary>';
  for(const [k,b] of Object.entries(e.curves))s+=graph(k,Object.entries(b).sort((a,b)=>+a[0]-b[0]));
  return s+"</details>";
}

class Insights extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.page=0}
  setConfig(c){if(!c.entity)throw Error("Select the HVAC Insights Monitor entity");this.cfg=c}
  static getStubConfig(hass){return {entity:Object.keys(hass.states).find(k=>hass.states[k].attributes.table&&hass.states[k].attributes.trace)||""}}
  set hass(h){this.h=h;const s=h.states[this.cfg.entity];if(this.s===s&&s)return;this.s=s;this.render()}
  render(){
    const a=this.s?.attributes, root=this.shadowRoot;
    if(!a?.trace){root.innerHTML="<ha-card style='padding:20px'>Waiting for HVAC Insights Monitor</ha-card>";return}
    const row=(k,v)=>'<div class="row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
    const rows=o=>Object.entries(o||{}).map(([k,v])=>row(k,v)).join("");
    const series=(name,j,c)=>graph(name,a.trace.map(r=>[stamp(r[0]),r[j]]),c);
    const days=Object.entries(a.days).sort(), today=a.days[a.day]||{};
    const tabs=["Live","Models","History","Cycles","Outlook","Rooms","Alerts","Coverage","Health","Environment"];
    let body="";
    switch(this.page){
      case 9: body=environment(a.environment,row);break;
      case 7: body='<h3>Outdoor temperature coverage</h3><button data-scale="time" aria-pressed="'+(!this.cycles&&!this.filterTag)+'">Time</button><button data-scale="cycles" aria-pressed="'+!!this.cycles+'">Qualifying cycles</button>'+filters(a.environment,this.filterTag)+heatmap(filtered(a,this.filterTag),this.cycles||!!this.filterTag);break;
      case 8: body=health(a.health,row);break;
      case 0:
        body=series("Indoor · °F",1)+series("Supply − return · °F",3,"#ed9649")+series("Outdoor · °F",2,"#799cef")+
          rows({"Target °F":a.target,"Supply °F":a.supply,"Return °F":a.return,"Expected split magnitude °F":a.expected,"Relative split %":a.index,"Thermostat action":a.mode,"Source":a.detail?.startsWith("possible")?"Inferred · low confidence":"Reported","Current action minutes":a.minutes,"Power kW":a.kw,"Humidity":a.humidity,"Wind":a.wind,"Solar":a.solar});break;
      case 1:
        body=rows({"Outdoor band °F":a.band,"Comparable cycles":a.samples,"Current coverage":a.samples<6?"Learning":a.samples<20?"Developing":"Established"});
        for(const m of ["heating","cooling","idle"]){
          const items=Object.entries(a.table).filter(([k])=>k.startsWith(m+" ")).map(([k,v])=>[k.split(" ")[1],v]).sort((x,y)=>+x[0]-y[0]);
          if(!items.length)continue;
          body+=graph(m+" · °F/h by outdoor °F",items.map(([k,v])=>[k,v.rate]))+items.map(([k,v])=>row(k+" °F · "+v.n+" cycles",v.rate+" ± "+v.spread+" °F/h")).join("");
        }
        body+="<p>Spread is median absolute deviation. Coverage measures sample count. Relative split is not energy efficiency.</p>";break;
      case 2:
        for(const k of ["heating","cooling","possible auxiliary","confirmed auxiliary","kWh"])
          if(days.some(([,d])=>d[k]!=null))body+=graph(k+(k==="kWh"?"":" · min"),days.map(([date,d])=>[date.slice(5),d[k]??(k==="kWh"?null:0)]));
        body+=days.reverse().map(([date,d])=>"<details><summary>"+esc(date)+"</summary>"+rows(d)+"</details>").join("");break;
      case 3: body=[...a.cycles].reverse().map(c=>row(stamp(c.start)+" · "+c.mode+(c.partial?" (partial)":""),c.minutes+" min · "+num(c.split)+" °F")).join("")||"Waiting for a completed cycle";break;
      case 4: body=(rows(a.predictions)||"Learning from comparable cycles.")+"<p>Steady load assumes constant weather. Cost needs running watts and tariff.</p>";break;
      case 5: body=Object.entries(a.rooms).map(([id,v])=>row(this.h.states[id]?.attributes.friendly_name||id,num(v)+" °F")).join("")||"No room sensors selected";break;
      case 6: body=row("Missing inputs",a.missing.join(", ")||"None")+a.alerts.map(v=>row(stamp(v.t),v.message)).join("");break;
    }
    root.innerHTML=`<style>
    .matrix{display:grid;grid-template-columns:1.2fr repeat(3,1fr);gap:4px;text-align:center;margin:12px 0}
    .matrix>*{padding:6px 1px;border-radius:5px;font-variant-numeric:tabular-nums}
    .matrix b{text-align:left}nav{flex-wrap:wrap}
    ha-card{display:block;padding:20px;color:var(--primary-text-color);font:14px/1.5 system-ui;font-variant-numeric:tabular-nums}
    header,.row,section,nav{display:flex;justify-content:space-between;align-items:center;gap:10px}
    header{font-weight:650;font-size:17px}small,p,span{color:var(--secondary-text-color)}strong{display:block;font-size:clamp(20px,5vw,32px);letter-spacing:-1px}
    section{margin:18px 0;padding:15px;background:rgba(24,173,160,.1);border-radius:14px;flex-wrap:wrap}
    nav{overflow:auto;justify-content:start;gap:3px}button{background:none;color:inherit;border:0;padding:9px;cursor:pointer;border-radius:9px}button[aria-pressed=true]{background:#126b64;color:white}
    .row,summary{padding:9px 0;border-bottom:1px solid var(--divider-color,#8883)}b{text-align:right}h3{font-size:14px;margin:18px 0 4px}svg{width:100%;max-height:195px;fill:currentColor;font-size:10px}aside{border-left:3px solid #ed9649;padding:8px}summary{cursor:pointer}
    </style><ha-card><header>HVAC Insights <small>${esc(a.equipment)}</small></header>
    <small>${esc(a.detail)} · ${stamp(a.t)}</small>
    <section><div>Indoor<strong>${num(a.inside)}°F</strong></div><div>Outside<strong>${num(a.outside)}°F</strong></div><div>ΔT<strong>${num(a.delta)}°F</strong></div></section>
    ${a.issues.map(i=>"<aside>"+esc(i)+"</aside>").join("")}
    <nav>${tabs.map((n,i)=>'<button aria-pressed="'+(i===this.page)+'">'+n+'</button>').join("")}</nav>${body}</ha-card>`;
    root.querySelectorAll("[data-tag]").forEach(el=>el.onclick=()=>{this.filterTag=el.dataset.tag;this.cycles=true;this.render()});
    root.querySelectorAll("[data-scale]").forEach(el=>el.onclick=()=>{this.filterTag="";this.cycles=el.dataset.scale==="cycles";this.render()});
    root.querySelectorAll("nav button").forEach((el,i)=>el.onclick=()=>{this.page=i;this.render()});
  }
}
customElements.define("hvac-insights-card",Insights);
window.customCards=window.customCards||[];
window.customCards.push({type:"hvac-insights-card",name:"HVAC Insights",description:"Local equipment and home performance"});
