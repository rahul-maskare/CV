(()=>{"use strict";
/* Built-in key parts (must match build.js). Used when the site is NOT passphrase-locked. */
const K=["portfolio","-rm-","key"];
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const add=(p,...k)=>{k.forEach(x=>p.append(x));return p};
const safe=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:""}catch(e){return""}};
const lnk=(t,u,c)=>{const a=$("a",c,t);a.href=safe(u);a.target="_blank";a.rel="noopener noreferrer";return a};
const app=document.getElementById("app");

/* ---------- decryption (AES-256-GCM, PBKDF2) ---------- */
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function open(P,pass){
  const m=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
  const k=await crypto.subtle.deriveKey({name:"PBKDF2",salt:b64(P.s),iterations:P.n||600000,hash:"SHA-256"},m,{name:"AES-GCM",length:256},false,["decrypt"]);
  const d=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(P.i)},k,b64(P.c));
  return JSON.parse(new TextDecoder().decode(d));
}

function norm(R){const p=R.profile,L=s=>String(s||"").split("|").map(x=>x.trim()).filter(Boolean),sk=Object.create(null);
  R.skills.forEach(k=>{(sk[k.group]=sk[k.group]||[]).push(k.name)});
  return {name:p.name,tag:p.tag,summary:p.summary,location:p.location,links:{linkedin:p.linkedin},roles:L(p.roles),email:[p.email],phone:[p.phone],
    stats:R.stats.map(x=>[x.value,x.label]),focus:R.focus.map(f=>[f.title,f.text]),experience:R.experience.map(x=>({...x,points:L(x.points)})),
    skills:sk,hotSkills:R.skills.filter(k=>k.hot).map(k=>k.name),certs:R.certs,education:R.education,volunteering:R.volunteering}}
/* ---------- boot ---------- */
async function boot(){
  if(window.top!==window.self){return}   /* anti-clickjacking: never render inside a frame */
  const P=window.PF;
  if(!P||!window.crypto||!crypto.subtle){app.append($("p","","This page needs HTTPS and its data file."));return}
  if(!P.locked){try{render(norm(await open(P,K.join(""))))}catch(e){app.append($("p","","Could not load data."))}return}
  const w=$("div","lock"),c=$("div","card"),i=$("input"),er=$("div","err"),b=$("button","btn","Unlock");
  i.type="password";i.placeholder="Passphrase";i.autocomplete="off";
  const go=async()=>{try{const D=await open(P,i.value);w.remove();render(norm(D))}catch(e){er.textContent="Wrong passphrase."}};
  b.onclick=go;i.onkeydown=e=>{if(e.key==="Enter")go()};
  app.append(add(w,add(c,$("h3","","🔒 Protected portfolio"),$("p","meta","Enter the passphrase shared with you."),i,er,b)));
}

/* ---------- page builder ---------- */
function render(D){
  document.title=D.name+" | Cybersecurity Professional";
  const root=document.documentElement;
  const sections=[["about","Focus areas"],["experience","Experience"],["skills","Skills"],["certs","Certs"],["education","Education"],["volunteer","Volunteering"],["contact","Contact"]];

  /* nav */
  const nav=$("nav"),nw=$("div","wrap");nw.append($("span","brand mono","rm@portfolio:~$"));
  sections.forEach(([id,t])=>{if(id==="volunteer")return;const a=$("a","",t);a.href="#sec-"+id;nw.append(a)});
  const th=$("button","","◐");th.id="theme";th.setAttribute("aria-label","Toggle theme");
  try{const t=localStorage.getItem("theme");if(t)root.dataset.theme=t}catch(e){}
  th.onclick=()=>{const cur=root.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"),n=cur==="dark"?"light":"dark";root.dataset.theme=n;try{localStorage.setItem("theme",n)}catch(e){}};
  nw.append(th);nav.append(nw);

  /* hero */
  const hero=$("header","hero"),hw=$("div","wrap");
  const role=$("span"),rl=add($("div","role mono"),role,$("span","cursor"));
  const cta=$("div","cta"),stats=$("div","stats");
  const hi=$("a","btn","Contact me");hi.href="#sec-contact";
  const pdf=$("button","btn ghost","Save as PDF");pdf.onclick=()=>window.print();
  add(cta,hi,lnk("LinkedIn ↗",D.links.linkedin,"btn ghost"),pdf);
  D.stats.forEach(s=>stats.append(add($("div","stat"),$("b","mono",s[0]),$("span","",s[1]))));
  add(hw,$("div","tag mono",D.tag),$("h1","",D.name),rl,$("p","sum",D.summary),cta,stats);hero.append(hw);
  typing(role,D.roles);

  /* sections */
  const main=$("main","wrap");
  const sec=(id,title)=>{const s=$("section","reveal");s.id="sec-"+id;s.append($("h2","",title));main.append(s);return s};
  const grid=()=>$("div","grid");

  let s=sec("about","Focus areas"),g=grid();
  D.focus.forEach(f=>g.append(add($("div","card"),$("h3","",f[0]),$("p","meta",f[1]))));s.append(g);

  s=sec("experience","Experience");const tl=$("div","tl");
  D.experience.forEach(x=>{const c=$("div","card"),r=$("div","row"),u=$("ul","flat");
    x.points.forEach(p=>u.append($("li","",p)));
    add(r,add($("div"),$("h3","",x.role),$("div","meta",x.org+" · "+x.place)),$("span","date mono",x.date));
    tl.append(add(c,r,u))});s.append(tl);

  s=sec("skills","Skills");
  Object.entries(D.skills).forEach(([n,list])=>{const c=$("div","card"),w=$("div","chips");w.style.marginTop="12px";
    list.forEach(k=>w.append($("span","chip"+(D.hotSkills.includes(k)?" hot":""),k)));s.append(add(c,$("h3","",n),w))});

  s=sec("certs","Certifications");
  const fl=$("div","filters"),cg=grid();
  const draw=t=>{cg.textContent="";[...fl.children].forEach(b=>b.classList.toggle("on",b.textContent===t));
    D.certs.filter(c=>t==="All"||c.type===t).forEach(c=>{const d=add($("div","card"),$("h3","",c.name),$("div","meta",c.by),$("div","date mono",c.date));
      if(c.url)d.append(add($("p"),lnk("Verify credential ↗",c.url)));cg.append(d)})};
  ["All",...new Set(D.certs.map(c=>c.type))].forEach(t=>{const b=$("button","",t);b.onclick=()=>draw(t);fl.append(b)});
  add(s,fl,cg);draw("All");

  const simple=(list,box)=>list.forEach(x=>box.append(add($("div","card"),
    add($("div","row"),add($("div"),$("h3","",x.title),$("div","meta",x.org)),$("span","date mono",x.date)),$("p","meta",x.note))));
  s=sec("education","Education");simple(D.education,s);
  s=sec("volunteer","Volunteering");g=grid();simple(D.volunteering,g);s.append(g);

  /* contact: built at click time, not stored as readable text in the page */
  s=sec("contact","Contact");
  const em=D.email.join(""),ph=D.phone.join(""),cc=$("div","contact");
  const b1=$("button","btn","Reveal email");b1.onclick=()=>{const a=$("a","btn",em);a.href="mailto:"+em;b1.replaceWith(a)};
  const b2=$("button","btn ghost","Reveal phone / WhatsApp");b2.onclick=()=>{const a=$("a","btn ghost",ph);a.href="tel:"+ph.replace(/\s/g,"");b2.replaceWith(a)};
  add(cc,b1);if(ph)cc.append(b2);cc.append(lnk("LinkedIn ↗",D.links.linkedin,"btn ghost"));
  s.append(add($("div","card"),cc,$("p","secure mono","🔒 Contact details appear only when you click.")));

  const foot=$("footer"),fw=$("div","wrap mono","© "+new Date().getFullYear()+" "+D.name+" · "+D.location);
  foot.append(fw);
  app.append(nav,hero,main,foot);
}

function typing(r,roles){
  if(matchMedia("(prefers-reduced-motion:reduce)").matches){r.textContent=roles.join(" · ");return}
  let i=0,j=0,del=false;
  (function tick(){const w=roles[i];r.textContent=w.slice(0,j);
    if(!del&&j<w.length)j++;else if(!del){del=true;return setTimeout(tick,1400)}else if(j>0)j--;else{del=false;i=(i+1)%roles.length}
    setTimeout(tick,del?35:70)})();
}
boot();
})();
