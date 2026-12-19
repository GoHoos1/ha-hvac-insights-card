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
    const tabs=["Live","Models","History","Cycles","Outlook","Rooms","Alerts"];
    let body="";
    switch(this.page){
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
    root.querySelectorAll("button").forEach((el,i)=>el.onclick=()=>{this.page=i;this.render()});
  }
}
customElements.define("hvac-insights-card",Insights);
window.customCards=window.customCards||[];
window.customCards.push({type:"hvac-insights-card",name:"HVAC Insights",description:"Local equipment and home performance"});
