const assert=require("node:assert");
global.window={};
global.HTMLElement=class{attachShadow(){this.shadowRoot={querySelectorAll:()=>[]}}};
let Card;
global.customElements={define:(n,c)=>Card=c};
require("./dist/hvac-insights-card.js");
const c=new Card();
c.setConfig({entity:"monitor"});
c.hass={states:{monitor:{attributes:{day:"x",days:{x:{heating:25}},trace:[[0,70,35,15]],rooms:{bad:5},missing:[],alerts:[],issues:["<script>"],cycles:[],predictions:{},table:{"heating 35":{n:8,rate:1,spread:.1}},t:0}}}};
for(let i=0;i<9;i++){c.page=i;c.render();const s=c.shadowRoot.innerHTML;assert(!s.includes("<script>"));assert(!s.includes("NaN"));if(i<3)assert(s.includes("<svg"))}
console.log("Nine views passed mock rendering");
c.s.attributes.health={coverage:{30:[90,0,10,6,0,1],40:[0,20,30,0,1,2]},events:[["2026-01-01","<script>"]],curves:{}};
c.page=7;c.render();assert(c.shadowRoot.innerHTML.includes("1.5h"));assert(c.shadowRoot.innerHTML.includes("35°F"));
c.cycles=true;c.render();assert(c.shadowRoot.innerHTML.includes("6 cycles"));
c.page=8;c.render();assert(c.shadowRoot.innerHTML.includes("&lt;script&gt;"));
