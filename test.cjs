const assert=require("node:assert");
global.window={};
global.HTMLElement=class{attachShadow(){this.shadowRoot={querySelectorAll:()=>[]}}};
let Card;
global.customElements={define:(n,c)=>Card=c};
require("./dist/hvac-insights-card.js");
const c=new Card();
c.setConfig({entity:"monitor"});
c.hass={states:{monitor:{attributes:{day:"x",days:{x:{heating:25}},trace:[[0,70,35,15]],rooms:{bad:5},missing:[],alerts:[],issues:["<script>"],cycles:[],predictions:{},table:{"heating 35":{n:8,rate:1,spread:.1}},t:0}}}};
for(let i=0;i<10;i++){c.page=i;c.render();const s=c.shadowRoot.innerHTML;assert(!s.includes("<script>"));assert(!s.includes("NaN"));if(i<3)assert(s.includes("<svg"))}
console.log("Ten views passed mock rendering");
c.s.attributes.health={coverage:{30:[90,0,10,6,0,1],40:[0,20,30,0,1,2]},events:[["2026-01-01","<script>"]],curves:{}};
c.page=7;c.render();assert(c.shadowRoot.innerHTML.includes("1.5h"));assert(c.shadowRoot.innerHTML.includes("35°F"));
c.cycles=true;c.render();assert(c.shadowRoot.innerHTML.includes("6 cycles"));
c.page=8;c.render();assert(c.shadowRoot.innerHTML.includes("&lt;script&gt;"));

c.s.attributes.environment={bins:{"Wet 30":[3,0,0]},lag:[[1,30,40,20,15,null]],grid:{30:[0,1,0,0,0]},curves:{"heating Wet":{30:14}},models:{"heating split":{n:40,days:8,held:7,base:1,weather:2,points:[["day",1,2]],weights:{Sun:.1}}}};
c.page=9;c.render();assert(c.shadowRoot.innerHTML.includes("No improvement"));
c.page=7;c.filterTag="Wet";c.render();assert(c.shadowRoot.innerHTML.includes("3 cycles"));
