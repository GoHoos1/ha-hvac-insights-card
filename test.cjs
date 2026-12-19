const assert=require("node:assert");
global.window={};
global.HTMLElement=class{attachShadow(){this.shadowRoot={querySelectorAll:()=>[]}}};
let Card;
global.customElements={define:(n,c)=>Card=c};
require("./dist/hvac-insights-card.js");
const c=new Card();
c.setConfig({entity:"monitor"});
c.hass={states:{monitor:{attributes:{day:"x",days:{x:{heating:25}},trace:[[0,70,35,15]],rooms:{bad:5},missing:[],alerts:[],issues:["<script>"],cycles:[],predictions:{},table:{"heating 35":{n:8,rate:1,spread:.1}},t:0}}}};
for(let i=0;i<7;i++){c.page=i;c.render();const s=c.shadowRoot.innerHTML;assert(!s.includes("<script>"));assert(!s.includes("NaN"));if(i<3)assert(s.includes("<svg"))}
console.log("Seven views passed mock rendering");