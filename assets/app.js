/* =========================================================
   KIBERNET · dzinējs
   Režīmi (window.KN_MODE): "player" | "instr" | "lib"
   URL parametri dalībniekam:
     ?slot=X   — atsevišķa krātuve (testēšanai vairākas lomas vienā pārlūkā)
     ?test=1&name=..&team=..&role=..  — testa režīms ar automātisku pievienošanos
   Dati glabājas tikai ierīcē (localStorage).
   ========================================================= */
"use strict";
const MODE = window.KN_MODE || "player";
const QS = new URLSearchParams(location.search);
const SLOT = (QS.get("slot")||"").replace(/[^a-z0-9_-]/gi,"");
const TEST = QS.has("test");
const KEY = "kibernet.v1" + (SLOT ? "."+SLOT : "");
const IKEY = "kibernet.instr.v1";

// ---------- UTILS ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s||"").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Z]/g,"");
function store(k,v){ try{ if(v===undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k,JSON.stringify(v)); }catch(e){ return null; } }
function hash(str){ let h=0x811c9dc5; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } h^=h>>>16; h=Math.imul(h,0x85ebca6b)>>>0; h^=h>>>13; h=Math.imul(h,0xc2b2ae35)>>>0; h^=h>>>16; return h>>>0; }
function today(){ const d=new Date(); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function codeFor(id,day){ return String(1000 + hash(CFG.salt+"|"+(day||today())+"|"+id)%9000); }
function teamOf(id){ return TEAMS.find(t=>t.id===id)||TEAMS[0]; }
function roleOf(id){ return ROLES.find(r=>r.id===id)||ROLES[0]; }
function stepMax(st){
  switch(st.type){
    case "mc": return st.pts;
    case "jig": return st.qs.reduce((a,q)=>a+q.pts,0);
    case "news": return 17;
    case "osint": return st.qs.length*st.pts;
    case "toggles": return st.items.length*st.pts;
    case "bots": return st.accs.length*st.pts;
    case "comments": return st.items.length*st.pts;
    case "build": return st.need*st.pts;
    case "code": case "final": case "runner": return st.pts;
    default: return 0;
  }
}
function missionMax(m){ return m.steps.filter(s=>!s.only).reduce((a,s)=>a+stepMax(s),0); }
function missionMaxR(m,rs){ return m.steps.filter(s=>!s.only||rs.includes(s.only)).reduce((a,s)=>a+stepMax(s),0); }
// maksimālais iespējamais XP: visas misijas šīm lomām + notikušās trauksmes
function xpMax(){ if(!S||!S.player) return 0; const rs=myRoles(); return MISSIONS.reduce((a,m)=>a+missionMaxR(m,rs),0) + Object.values(S.sigOn||{}).reduce((a,o)=>a+sigBase(ALARMS[o.t]||ALARMS[0]),0); }
function xpMaxOf(p){ if(p.xm) return p.xm; const rs=[p.r,...(p.e||[])]; const sb=ALARMS.reduce((a,g)=>a+sigBase(g),0)/ALARMS.length; return MISSIONS.reduce((a,m)=>a+missionMaxR(m,rs),0)+Math.round(((p.s&&p.s[1])||0)*sb); }
// v2: nepildīta misija = null (negatīvs rezultāts ir iespējams); v1: -1
function mOk(p,v){ return v!=null && !((p.v||1)<2 && v===-1); }
function keyBadges(p){ return (p.pn?`<div class="small" style="color:var(--red);margin-top:4px">${ic("key")} atslēga no instruktora: ${(p.rk||[]).map(r=>roleOf(r).n).join(", ")} (−${p.pn} XP)</div>`:"")+((p.rt||[]).length?`<div class="small mut" style="margin-top:2px">${ic("refresh")} atkārtoja: ${(p.rt||[]).map(r=>roleOf(r).n).join(", ")}</div>`:""); }
function pctOf(x,mx){ return mx>0?Math.max(0,Math.round(x/mx*100)):0; }
function teamAgg(ps){ const sum=ps.reduce((a,p)=>a+p.x,0), msum=ps.reduce((a,p)=>a+xpMaxOf(p),0), n=ps.length||1; return {sum, msum, avg:ps.length?Math.round(sum/n):0, mavg:ps.length?Math.round(msum/n):0, pct:pctOf(sum,msum)}; }
function myRoles(){ return S&&S.player ? [S.player.role, ...(S.player.extra||[])] : []; }
function hasRole(id){ return myRoles().includes(id); }
function misMinutes(m){ if(S&&S.cur&&S.cur.retry&&S.cur.mid===m.id) return m.perRole||6; return m.min + (m.perRole ? Math.max(0,myRoles().length-1)*m.perRole : 0); }
function specialRoles(){ return myRoles().map(roleOf).sort((a,b)=>a.no-b.no); }
function stepsAll(m){ const rs=myRoles(); return m.steps.filter(s=>!s.only||rs.includes(s.only)); }
function stepsFor(m){ const all=stepsAll(m); return (S&&S.cur&&S.cur.retry&&S.cur.mid===m.id) ? all.filter(s=>s.only===S.cur.retry) : all; }
function toast(t){ document.querySelectorAll(".toast").forEach(x=>x.remove()); const d=document.createElement("div"); d.className="toast"; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),1600); }
function vib(p){ try{ navigator.vibrate&&navigator.vibrate(p) }catch(e){} }
function ask(msg,yes,cb){
  const d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box card"><p style="font-size:17px">${msg}</p><div class="row" style="margin-top:14px"><button class="ghost sp" data-n>Atcelt</button><button class="sp ${yes.cls||""}" data-y>${yes.t||"Jā"}</button></div></div>`;
  d.querySelector("[data-n]").onclick=()=>d.remove();
  d.querySelector("[data-y]").onclick=()=>{ d.remove(); cb(); };
  document.body.appendChild(d);
}
function qrSvg(text,cell){ const q=qrcode(0,"L"); q.addData(text); q.make(); return q.createSvgTag({cellSize:cell||4,margin:2,scalable:true}); }
function credit(cls){ return `<a class="credit ${cls||""}" href="https://cadet.lv" target="_blank" rel="noopener"><span class="clogo"><img src="assets/cadet-logo.png?v=2" alt="CADET.LV"></span><span>Izstrādātājs: <b>cadet.lv</b></span></a>`; }
function logo(size){ return `<span style="font-weight:700;letter-spacing:-.01em${size?`;font-size:${size}px`:""}">KIBER<span style="color:var(--cy)">NET</span></span>`; }

// ---------- STATE ----------
let S = store(KEY) || null;
function save(){ store(KEY,S); }
function xp(){ let x=0; if(S){ for(const k in (S.done||{})) x+=S.done[k].score; for(const k in (S.sig||{})) x+=S.sig[k].got; for(const k in (S.pen||{})) x-=S.pen[k]; } return Math.max(0,x); }
function penTotal(){ return Object.values((S&&S.pen)||{}).reduce((a,b)=>a+b,0); }
// punkti par vienu jautājumu: pareizi +, kļūda −
function qScore(q,sel){
  sel=sel||[];
  if(!q.multi) return q.ok.includes(sel[0]) ? q.pts : -Math.ceil(q.pts/2);
  const per=q.pts/q.ok.length; let s=0;
  sel.forEach(i=>{ s += q.ok.includes(i) ? per : -per; });
  return Math.max(-Math.ceil(q.pts/2), Math.round(s));
}
const sgn=n=>(n>=0?"+":"−")+Math.abs(n);
function rankIdx(x){ let i=0; RANKS.forEach((r,j)=>{ if(x>=r.xp) i=j; }); return i; }

// ---------- AVATAR ----------
let AVN=0;
function avatarSVG(level, size){
  const lv = "l"+(level+1), u="v"+(AVN++);
  return `<svg class="avatar ${lv}" viewBox="0 0 200 220" ${size?`style="width:${size}px;height:${Math.round(size*1.1)}px"`:""} aria-label="Sargs">
  <defs>
    <radialGradient id="kn-aura-${u}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
    <radialGradient id="kn-body-${u}" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#3a4f80"/><stop offset=".55" stop-color="#1c2a4a"/><stop offset="1" stop-color="#0e1730"/></radialGradient>
    <linearGradient id="kn-face-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1830"/><stop offset="1" stop-color="#060c1a"/></linearGradient>
    <linearGradient id="kn-fl-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#b6ff3b"/><stop offset="1" stop-color="#b6ff3b" stop-opacity="0"/></linearGradient>
  </defs>
  <!-- L5 aura -->
  <g class="p v5"><circle class="aura" cx="100" cy="100" r="96" fill="url(#kn-aura-${u})"/></g>
  <ellipse class="shad" cx="100" cy="206" rx="38" ry="6" fill="#000"/>
  <g class="bob">
    <!-- L5 apmetnis -->
    <g class="p v5"><path class="cape" d="M62 104 C48 140 44 168 50 192 C70 184 84 196 100 188 C116 196 130 184 150 192 C156 168 152 140 138 104 Z" fill="currentColor" opacity=".32"/></g>
    <!-- dzinējs + liesma -->
    <ellipse cx="100" cy="174" rx="20" ry="7" fill="#0b1426" stroke="currentColor" stroke-width="2"/>
    <path class="flame" d="M90 177 Q100 196 110 177 Z" fill="url(#kn-fl-${u})" opacity=".8"/>
    <g class="p v5"><path class="flame" d="M84 178 Q100 214 116 178 Z" fill="url(#kn-fl-${u})"/></g>
    <!-- kreisā roka (māj) -->
    <g class="wave"><path d="M46 112 C30 104 24 88 30 80" stroke="currentColor" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M46 112 C30 104 24 88 30 80" stroke="#1c2a4a" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="29" cy="77" r="8" fill="#22335a" stroke="currentColor" stroke-width="2.5"/></g>
    <!-- labā roka -->
    <g class="hold"><path d="M154 112 C166 124 168 138 162 148" stroke="currentColor" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M154 112 C166 124 168 138 162 148" stroke="#1c2a4a" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="161" cy="151" r="8" fill="#22335a" stroke="currentColor" stroke-width="2.5"/>
      <!-- L4 vairogs rokā -->
      <g class="p v4"><path d="M162 128 L188 136 L185 164 Q175 180 162 184 Q149 180 139 164 L136 136 Z" fill="#0f1a30" stroke="#b6ff3b" stroke-width="3" stroke-linejoin="round"/><path d="M152 156 l7 7 l13 -15" stroke="#b6ff3b" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    </g>
    <!-- L3 antena -->
    <g class="p v3"><g class="ant"><path d="M128 40 C132 28 140 20 148 17" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><circle class="orb" cx="150" cy="16" r="6.5" fill="#b6ff3b"/><circle cx="150" cy="16" r="11" fill="#b6ff3b" opacity=".18" class="orb"/></g></g>
    <!-- ķermenis -->
    <path d="M100 32 C146 32 162 64 160 100 C158 136 146 170 100 174 C54 170 42 136 40 100 C38 64 54 32 100 32 Z" fill="url(#kn-body-${u})" stroke="currentColor" stroke-width="3"/>
    <path d="M70 44 C80 37 92 35 102 35" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" fill="none"/>
    <!-- L4 plecu bruņas -->
    <g class="p v4"><path d="M42 98 C42 82 52 72 64 70 C60 80 58 92 60 104 Z" fill="currentColor" opacity=".9"/><path d="M158 98 C158 82 148 72 136 70 C140 80 142 92 140 104 Z" fill="currentColor" opacity=".9"/></g>
    <!-- vēders -->
    <ellipse cx="100" cy="142" rx="30" ry="22" fill="currentColor" opacity=".1"/>
    <!-- L3 emblēma -->
    <g class="p v3"><path d="M100 128 L114 133 L113 147 Q100 157 100 157 Q100 157 87 147 L86 133 Z" fill="currentColor"/><path d="M94 142 l4 4 l8 -9" stroke="#071006" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    <!-- seja -->
    <path d="M60 74 Q100 56 140 74 Q148 100 134 116 Q100 128 66 116 Q52 100 60 74 Z" fill="url(#kn-face-${u})" stroke="currentColor" stroke-opacity=".55" stroke-width="2"/>
    <g class="pupils">
      <g class="eye"><ellipse cx="83" cy="92" rx="9" ry="12" fill="currentColor"/><circle cx="86" cy="87" r="3.4" fill="#fff"/><circle cx="80" cy="97" r="1.6" fill="#fff" opacity=".7"/></g>
      <g class="eye"><ellipse cx="117" cy="92" rx="9" ry="12" fill="currentColor"/><circle cx="120" cy="87" r="3.4" fill="#fff"/><circle cx="114" cy="97" r="1.6" fill="#fff" opacity=".7"/></g>
    </g>
    <ellipse cx="70" cy="108" rx="7" ry="4" fill="#ff6b9a" opacity=".38"/><ellipse cx="130" cy="108" rx="7" ry="4" fill="#ff6b9a" opacity=".38"/>
    <path d="M93 109 Q100 115 107 109" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- L2 vizieris -->
    <g class="p v2"><path d="M58 82 Q100 64 142 82 L139 102 Q100 90 61 102 Z" fill="#3ef0ff" fill-opacity=".22" stroke="#3ef0ff" stroke-width="2.5" stroke-linejoin="round"/><path d="M68 84 Q82 77 96 75" stroke="#fff" stroke-opacity=".85" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M110 76 Q120 77 130 81" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="141" cy="92" r="3" fill="#3ef0ff"/><circle cx="59" cy="92" r="3" fill="#3ef0ff"/></g>
    <!-- L6 kronis -->
    <g class="p v6"><path d="M78 36 L82 18 L91 28 L100 12 L109 28 L118 18 L122 36 Q100 30 78 36 Z" fill="#ffd23f" stroke="#ffb020" stroke-width="1.5" stroke-linejoin="round"/><circle cx="100" cy="24" r="3" fill="#ff4fa3"/></g>
  </g>
  <!-- L6 orbīta -->
  <g class="p v6"><g class="orbit"><circle cx="100" cy="2" r="5" fill="#b6ff3b"/><circle cx="188" cy="96" r="4" fill="currentColor"/><circle cx="12" cy="96" r="4" fill="#fff"/><circle cx="160" cy="166" r="3" fill="#b6ff3b" opacity=".7"/></g></g>
  </svg>`;
}

// ---------- ROUTER ----------
const app = $("#app");
let route = {s:"start"};
function go(s,a){ route={s,a}; render(); window.scrollTo(0,0); }
function render(){
  if(MODE==="instr") return renderInstr();
  if(!S || !S.player) return renderJoin();
  if(route.s==="mission") return renderMission();
  if(route.s==="result") return renderResult();
  if(route.s==="submit") return renderSubmit();
  if(route.s==="review") return renderReview();
  return renderHub();
}

// ---------- JOIN ----------
let J = {name:"", team:null, size:null, roles:[], step:0};
function renderJoin(){
  document.documentElement.style.setProperty("--tc", J.team?teamOf(J.team).c:"#3ef0ff");
  if(J.step===0){
    app.innerHTML = `
    <div style="text-align:center;padding-top:20px">
      <span class="tag">Jaunsardze · H.4.1 · Sakari un kibervide</span>
      <div class="avwrap" style="margin-top:14px">${avatarSVG(5,170)}</div>
      <h1 style="font-size:40px;margin-top:6px">${logo()}</h1>
      <p class="mono mut" style="letter-spacing:.2em;font-size:12px">OPERĀCIJA “SIGNĀLS”</p>
      <p style="max-width:380px;margin:14px auto" class="mut">Medijpratība, n-etiķete un komentāri internetā. Izpildi misijas, uzlabo savu Sargu un palīdzi komandai aktivizēt vairogu.</p>
    </div>
    <div class="card">
      <label>Tavs vārds (vai segvārds)</label>
      <input id="nm" maxlength="24" placeholder="piem. Anna K." value="${esc(J.name)}" autocomplete="off">
      <p class="small mut">Neraksti uzvārdu pilnībā: tas ir labs ieradums internetā.</p>
    </div>
    <div class="bottom"><div class="in"><button class="full" onclick="joinNext()">Turpināt ${ic("right")}</button></div></div>
    <div class="footer">${credit()}</div>`;
  } else if(J.step===1){
    const sizes=[[1,"1","Viens pats"],[2,"2","Divatā"],[3,"3","Trijatā"],[4,"4+","4 un vairāk"]];
    app.innerHTML = `
    <span class="tag">Solis 2/3</span><h2 style="margin:10px 0">Izvēlies savu komandu</h2>
    <p class="mut small">Instruktors pateiks, kurā komandā tu esi.</p>
    <div class="teamsel">${TEAMS.map(t=>`<button style="--c:${t.c}" class="${J.team===t.id?"sel":""}" onclick="J.team='${t.id}';render()">${teamBadge(t,44)}${t.n}</button>`).join("")}</div>
    <h3 style="margin:22px 0 4px">Cik jūs esat komandā?</h3>
    <p class="mut small">Spēlēt var arī viens vai divatā: tad katrs pilda vairākas lomas.</p>
    <div class="sizesel">${sizes.map(([n,l,d])=>`<button class="${J.size===n?"sel":""}" onclick="setSize(${n})"><b>${l}</b><span>${d}</span></button>`).join("")}</div>
    <div class="bottom"><div class="in row"><button class="ghost" onclick="J.step=0;render()">${ic("left")}</button><button class="full sp" ${J.team&&J.size?"":"disabled"} onclick="J.step=2;render()">Turpināt ${ic("right")}</button></div></div>`;
  } else {
    const need = J.size===1?4:J.size===2?2:J.size===3?[1,2]:1;
    const n = J.roles.length;
    const ok = Array.isArray(need) ? n>=need[0]&&n<=need[1] : n===need;
    const info = {
      1:`<b>Tu spēlē viens</b>, tāpēc pildi <b>visas 4 lomas</b>: saņemsi visus lomu uzdevumus un visus atslēgas vārdus, trauksmēs redzēsi visas daļas.`,
      2:`Jūs esat divi: <b>katrs izvēlas 2 lomas</b>. Sarunājieties, lai kopā būtu visas 4!`,
      3:`Jūs esat trīs: katrs izvēlas savu lomu, bet <b>vienam no jums jāpaņem 2 lomas</b>, lai kopā būtu visas 4.`,
      4:`Katrs izvēlas <b>vienu lomu</b>. Sadaliet tā, lai katra loma būtu vismaz vienam. Ja jūs esat vairāk par 4, lomas var atkārtoties.`}[J.size];
    app.innerHTML = `
    <span class="tag">Solis 3/3</span><h2 style="margin:10px 0">${J.size===1?"Tavas lomas":"Tava loma komandā"}</h2>
    <div class="card" style="margin-top:6px"><div class="row" style="gap:10px;align-items:flex-start"><span class="hdic">${ic("users")}</span><p class="small" style="margin:0">${info}</p></div></div>
    <p class="mut small">Katra loma iegūst <b>atslēgas vārdu</b> fināla operācijai un +25% XP savā speciālajā misijā.${J.size>1&&J.size<4?` Pirmā izvēlētā ir tava galvenā loma.`:""}</p>
    <div class="rolesel">${ROLES.map(r=>{ const k=J.roles.indexOf(r.id); return `<button class="${k>=0?"sel":""}" ${J.size===1?"disabled":""} onclick="pickRole('${r.id}')"><span class="e">${ic(r.i)}</span><span class="sp"><b>${r.n}</b><br><span class="small mut">${r.d}</span></span>${k>=0&&J.size>1&&J.size<4?`<span class="badge role">${k===0?"galvenā":"papildloma"}</span>`:""}</button>`; }).join("")}</div>
    <div class="bottom"><div class="in row"><button class="ghost" onclick="J.step=1;render()">${ic("left")}</button><button class="full sp li" ${ok?"":"disabled"} onclick="joinDone()">${ok?`Sākt operāciju ${ic("rocket")}`:(J.size===2?`Izvēlies 2 lomas (${n}/2)`:`Izvēlies lomu`)}</button></div></div>`;
  }
}
function setSize(n){ J.size=n; J.roles = n===1 ? ROLES.map(r=>r.id) : (J.roles||[]).slice(0, n===2?2:n===3?2:1); render(); }
function pickRole(id){
  const max = J.size===1?4:J.size===4?1:2;
  if(J.roles.includes(id)) J.roles=J.roles.filter(x=>x!==id);
  else if(max===1) J.roles=[id];
  else if(J.roles.length<max) J.roles=[...J.roles,id];
  else { toast(J.size===2?"Katrs var paņemt 2 lomas":"Var paņemt ne vairāk kā 2 lomas"); return; }
  render();
}
function joinNext(){ const v=$("#nm").value.trim(); if(v.length<2){ $("#nm").classList.add("shake"); setTimeout(()=>$("#nm").classList.remove("shake"),300); return; } J.name=v; J.step=1; render(); }
function sndBtn(){ return `<button class="ghost sndbtn" onclick="event.stopPropagation();SFX.toggle();this.innerHTML=ic(SFX.on?'volume':'volumeoff')" aria-label="Skaņa">${ic(SFX.on?"volume":"volumeoff")}</button>`; }
document.addEventListener("pointerdown",e=>{ const b=e.target.closest("button,.acc,.mis.open"); if(b && !b.classList.contains("sndbtn") && !b.closest(".sw")) SFX.tap(); },true);
function newPlayer(name,team,role,extra){ return {player:{id:Math.random().toString(36).slice(2,8), name, team, role, extra:extra||[]}, done:{}, frags:{}, codes:{}, cur:null, start:Date.now()}; }
function joinDone(){ S=newPlayer(J.name,J.team,J.roles[0],J.roles.slice(1)); S.player.size=J.size; save(); SFX.join(); go("hub"); }
function extraPicker(extra,who){
  const prim = who==="J" ? J.roles[0] : S.player.role;
  return `<div class="card" style="margin-top:14px"><div class="row" style="gap:8px"><span class="hdic">${ic("users")}</span><b>Komandā mazāk par 4 cilvēkiem?</b></div>
    <p class="small mut">Ja kādai lomai nav cilvēka, kāds paņem to kā <b>papildlomu</b>: saņem tās uzdevumus, atslēgas vārdu un trauksmju daļas.</p>
    <div class="chips">${ROLES.filter(r=>r.id!==prim).map(r=>`<button class="chip row ${extra.includes(r.id)?"sel":""}" style="gap:6px" onclick="toggleExtra('${who}','${r.id}')">${ic(extra.includes(r.id)?"checksquare":"square")} ${ic(r.i)} ${r.n}</button>`).join("")}</div></div>`;
}
function toggleExtra(who,id){
  if(who==="J"){ J.extra=J.extra||[]; J.extra = J.extra.includes(id)?J.extra.filter(x=>x!==id):[...J.extra,id]; render(); return; }
  const e=S.player.extra||[]; S.player.extra = e.includes(id)?e.filter(x=>x!==id):[...e,id];
  const m=MISSIONS.find(m=>m.special);
  if(S.player.extra.includes(id) && m && S.done[m.id]) toast("Specialitātes misija jau izpildīta: atslēgas vārdu pajautā instruktoram");
  save(); openRoles();
}
function openRoles(){
  document.querySelectorAll(".modal.roles").forEach(x=>x.remove());
  const d=document.createElement("div"); d.className="modal roles";
  d.innerHTML=`<div class="box" style="text-align:left">${extraPicker(S.player.extra||[],"S")}<button class="full li" onclick="this.closest('.modal').remove();render()">Gatavs</button></div>`;
  document.body.appendChild(d);
}

// ---------- HUB ----------
function hud(){
  const x=xp(), ri=rankIdx(x), r=RANKS[ri], nx=RANKS[ri+1];
  const pct = nx ? Math.round((x-r.xp)/(nx.xp-r.xp)*100) : 100;
  const t=teamOf(S.player.team);
  return `<div class="hud"><div class="av">${avatarSVG(ri,36)}</div>
    <div class="sp"><div class="row small" style="gap:6px"><b>${esc(S.player.name)}</b>${teamBadge(t,18)}<span class="mut">${t.n}</span><span class="sp"></span><span class="pts">${x} XP</span></div>
    <div class="xpbar" style="margin-top:5px"><i style="width:${pct}%"></i></div></div>${sndBtn()}${sigActive().map(g=>`<button class="alarmbtn" onclick="openSignal('${g.id}')" aria-label="Trauksme">${ic("siren")}</button>`).join("")}</div>`;
}
function missionState(i){
  const m=MISSIONS[i];
  if(S.done[m.id]) return "done";
  if(i===0 || S.done[MISSIONS[i-1].id]) return "open";
  return "lock";
}
function renderHub(){
  const t=teamOf(S.player.team), ro=roleOf(S.player.role);
  document.documentElement.style.setProperty("--tc", t.c);
  const x=xp(), ri=rankIdx(x), r=RANKS[ri], nx=RANKS[ri+1];
  const el = Math.floor((Date.now()-S.start)/60000);
  const allDone = MISSIONS.every(m=>S.done[m.id]);
  app.innerHTML = hud() + `
  <div class="card glow" style="text-align:center;overflow:hidden">
    <div class="row" style="gap:6px;flex-wrap:wrap">${myRoles().map((id,k)=>`<span class="badge role" ${k?'style="opacity:.75"':""}>${ic(roleOf(id).i)} ${roleOf(id).n}${k?" +":""}</span>`).join("")}<button class="ghost" style="padding:4px 8px;font-size:12px" onclick="openRoles()" aria-label="Papildlomas">${ic("users")} +</button><span class="sp"></span><span class="timer">${ic("clock")} ${el} / ${CFG.lessonMin} min</span></div>
    <div class="avwrap">${avatarSVG(ri)}</div>
    <div class="rank">${r.n}</div>
    <div class="small mut" style="margin-top:4px">${nx?`Līdz <b style="color:var(--tx)">${nx.n}</b>: ${nx.xp-x} XP · atbloķēs: ${nx.u}`:"Maksimālais līmenis sasniegts!"}</div>
  </div>
  ${finCard()}
  ${sigActive().map(g=>`<div class="card alarmcard" onclick="openSignal('${g.id}')"><div class="row"><span class="hdic red">${ic(g.i)}</span><div class="sp"><span class="tag red">${ic("siren")} Trauksme</span><div style="font-weight:700;margin-top:4px">${g.title}</div><div class="small mut">Komanda jāsapulcina! Kods jāievada <b data-sigleft="${g.id}" style="color:var(--red)">${(l=>`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`)(sigLeft(g))}</b> laikā.</div></div>${ic("right")}</div></div>`).join("")}
  ${fragHelp()}
  ${Object.keys(S.frags).length?`<div class="card"><div class="row"><span class="tag">${ic("key")} Tava atslēga</span><span class="sp"></span><span class="small mut">pastāsti komandai!</span></div>
    ${Object.entries(S.frags).map(([k,v])=>`<div class="frag" style="margin-top:10px">#${roleOf(k).no} ${v}</div>`).join("")}</div>`:""}
  <h3 style="margin:20px 0 6px">Misijas</h3>
  ${MISSIONS.map((m,i)=>{
    const st=missionState(i), d=S.done[m.id], cur=S.cur&&S.cur.mid===m.id;
    const spec = !!m.special;
    return `<div class="mis ${st} ${st==="open"?"now":""}" onclick="${st==="open"?`startMission('${m.id}')`:""}">
      <div class="ic">${ic(st==="lock"?"lock":st==="done"?"check":m.i)}</div>
      <div class="sp"><div class="t">${i+1}. ${m.n}</div><div class="s">${m.d}</div>
        <div class="row wrap" style="margin-top:6px;gap:6px">
          <span class="badge row" style="gap:4px">${ic("clock")} ${misMinutes(m)} min</span>
          ${spec?`<span class="badge role">${specialRoles().map(r=>ic(r.i)+" "+r.n).join(" + ")}</span>`:""}
          ${m.team?`<span class="badge role">${ic("users")} komandas</span>`:""}
          ${cur?`<span class="badge">turpināt…</span>`:""}
        </div></div>
      <div class="pts">${d?`${d.score}<span class="mut small">/${d.max}</span>`:""}</div>
    </div>`;}).join("")}
  <div class="bottom"><div class="in"><button class="full ${allDone?"li":"ghost"}" onclick="go('submit')">${ic("upload")} ${allDone?"Iesniegt rezultātus instruktoram":"Parādīt starprezultātu (QR)"}</button></div></div>
  ${allDone?`<div class="card" style="margin-top:14px"><div class="row"><span class="hdic">${ic("search")}</span><div class="sp"><b>Atskats: pareizās atbildes</b><div class="small mut">${reviewOpen()?"Pieejams: apskati savas kļūdas un skaidrojumus.":"Atveras nodarbības beigās vai ar instruktora PIN."}</div></div><button class="ghost" onclick="openReview()">${ic(reviewOpen()?"right":"lock")}</button></div></div>`:""}
  <div class="footer">${credit()}<br><span onclick="resetMe()" style="text-decoration:underline;cursor:pointer">sākt no jauna šajā ierīcē</span></div>`;
}
// ---------- ATSKATS (pareizās atbildes pēc spēles) ----------
function reviewOpen(){ return !!(S && (S.revOk || TEST || Date.now()-S.start >= CFG.lessonMin*60000)); }
function openReview(){
  if(!MISSIONS.every(m=>S.done[m.id])){ toast("Atskats atveras, kad visas misijas izpildītas"); return; }
  if(reviewOpen()){ go("review",{mi:0}); return; }
  const d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box card" style="max-width:340px;text-align:center"><div class="bigic">${ic("lock")}</div><h3 style="margin:12px 0 6px">Atskats vēl slēgts</h3><p class="small mut">Pareizās atbildes atveras nodarbības beigās, lai tās nevarētu pateikt komandas biedriem, kas vēl spēlē. Instruktors var atvērt agrāk ar PIN.</p>
    <input type="password" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" class="codein pinin" inputmode="numeric" maxlength="8" placeholder="····" id="rvpin2"><div class="row" style="margin-top:12px"><button class="ghost sp" data-n>Atcelt</button><button class="sp" data-y>Atvērt</button></div></div>`;
  document.body.appendChild(d);
  const inp=d.querySelector("#rvpin2"); setTimeout(()=>inp.focus(),50);
  const ok=()=>{ if(inp.value===CFG.instrPin){ S.revOk=1; save(); d.remove(); go("review",{mi:0}); } else { toast("Nepareizs PIN"); inp.value=""; inp.classList.add("shake"); setTimeout(()=>inp.classList.remove("shake"),300); } };
  d.querySelector("[data-y]").onclick=ok; inp.onkeydown=e=>{ if(e.key==="Enter") ok(); };
  d.querySelector("[data-n]").onclick=()=>d.remove();
}
function renderReview(){
  if(!reviewOpen()){ go("hub"); return; }
  const mi=(route.a&&route.a.mi)||0, m=MISSIONS[mi], d=S.done[m.id]||{}, sts=stepsFor(m), ans=d.ans||[];
  const tabs=MISSIONS.map((x,i)=>`<button class="chip ${i===mi?"sel":""}" onclick="go('review',{mi:${i}})">${i+1}</button>`).join("");
  let body=""; const keep=A; REV=true;
  try{
    sts.forEach((st,i)=>{
      if(st.type==="brief"||st.type==="code"||st.type==="final"||st.type==="runner") return;
      const a=ans[i];
      if(!a){ body+=`<div class="card"><p class="small mut">${i+1}. uzdevums: atbilde nav saglabāta (izlaists vai beidzās laiks).</p></div>`; return; }
      A=Object.assign({},a,{checked:true});
      body+=`<div class="small mut mono" style="margin:18px 0 6px">UZDEVUMS ${i+1}</div>`+renderStep(st);
    });
  } finally { REV=false; A={checked:true}; }
  if(!body) body=`<div class="card"><p class="mut">Šajā misijā nav uzdevumu ar atbilžu variantiem.</p></div>`;
  app.innerHTML = hud() + `
    <div class="row"><button class="ghost" style="padding:8px 12px" onclick="A={};go('hub')" aria-label="Atpakaļ">${ic("left")}</button><div class="sp"><div class="small mut mono">ATSKATS</div><b>${mi+1}. ${m.n}</b></div><span class="pts">${d.score!=null?`${sgn(d.score)}/${d.max}`:""}</span></div>
    <div class="chips" style="margin:10px 0">${tabs}</div>
    <div class="revwrap">${body}</div>
    <div class="bottom"><div class="in row">${mi>0?`<button class="ghost sp" onclick="go('review',{mi:${mi-1}})">${ic("left")} Iepriekšējā</button>`:""}${mi<MISSIONS.length-1?`<button class="sp" onclick="go('review',{mi:${mi+1}})">Nākamā ${ic("right")}</button>`:`<button class="sp li" onclick="A={};go('hub')">Uz karti</button>`}</div></div>`;
}
// ---------- SPĒLES BEIGAS: ierīce notīrās pēc CFG.endWipeMin ----------
function finLeft(){ return S&&S.fin ? Math.ceil((S.fin + (CFG.endWipeMin||10)*60000 - Date.now())/1000) : null; }
function mmss(l){ l=Math.max(0,l); return Math.floor(l/60)+":"+String(l%60).padStart(2,"0"); }
function finCard(){ const l=finLeft(); if(l===null) return "";
  return `<div class="card glow fincard"><div class="row"><span class="hdic">${ic("flag")}</span><div class="sp"><span class="tag">${ic("checkcircle")} Spēle pabeigta</span><div style="font-weight:700;margin-top:6px">Tava dalība ir beigusies. Paldies!</div></div></div>
    <ol class="small" style="margin:10px 0 0;padding-left:20px"><li><b>Parādi QR instruktoram</b>, lai rezultāts tiek ieskaitīts.</li><li>Pēc <b data-finleft style="color:var(--amb)">${mmss(l)}</b> šī ierīce notīrīsies, un varēs pieslēgties nākamais dalībnieks.</li></ol>
    <div class="row" style="margin-top:12px"><button class="sp li" onclick="go('submit')">${ic("upload")} Rādīt QR</button><button class="ghost" onclick="resetMe()">${ic("refresh")} Notīrīt tagad</button></div></div>`; }
function endWipe(){
  try{ localStorage.removeItem(KEY); }catch(e){}
  if(TEST){ location.reload(); return; }
  S=null; A={}; J={name:"",team:null,size:null,roles:[],step:0};
  document.querySelectorAll(".modal").forEach(x=>x.remove());
  go("start");
  const d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box card" style="max-width:360px;text-align:center"><div class="bigic">${ic("flag")}</div><h2 style="margin:12px 0 6px">Spēle beigusies</h2><p class="mut">Iepriekšējā dalībnieka spēle ir beigusies, un ierīce ir notīrīta. Lai spēlētu, <b>pieslēdzies no jauna</b>: ievadi vārdu, izvēlies komandu un lomu.</p><button class="full" style="margin-top:12px" onclick="this.closest('.modal').remove()">Pieslēgties ${ic("right")}</button></div>`;
  document.body.appendChild(d);
}
function finTick(){
  if(MODE!=="player"||!S||!S.fin) return;
  const l=finLeft();
  if(l<=0){ endWipe(); return; }
  document.querySelectorAll("[data-finleft]").forEach(e=>e.textContent=mmss(l));
}
function resetMe(){ ask("Dzēst visus šīs ierīces rezultātus un sākt no jauna?",{t:"Dzēst",cls:"red"},()=>{ try{localStorage.removeItem(KEY)}catch(e){} S=null; J={name:"",team:null,size:null,roles:[],step:0}; go("start"); }); }

// ---------- MISSION ENGINE ----------
let A = {};
function startMission(id){ if(S.cur&&S.cur.retry&&S.cur.mid!==id){ toast("Vispirms pabeidz atkārtojumu"); go("mission"); return; } if(!S.cur || S.cur.mid!==id) S.cur={mid:id, idx:0, res:[], t0:Date.now(), ext:0}; if(!S.cur.t0) S.cur.t0=Date.now(); save(); A={}; go("mission"); }
// ---------- misijas taimeris ----------
function misLeft(){ if(!S||!S.cur) return 0; const m=curM(); return Math.round((S.cur.t0 + (misMinutes(m)+(S.cur.ext||0))*60000 - Date.now())/1000); }
function misTimerHtml(){ const l=misLeft(), a=Math.abs(l); return `${ic("clock")} ${l<0?"−":""}${Math.floor(a/60)}:${String(a%60).padStart(2,"0")}`; }
function misTick(){
  if(route.s!=="mission"||!S||!S.cur) return;
  const el=$("#mt"); const l=misLeft();
  if(el){ el.innerHTML=misTimerHtml(); el.className="mtimer"+(l<=0?" over":l<=60?" warn":""); }
  if(l===60 && !S.cur.warned){ S.cur.warned=1; save(); SFX.partial(); vib(120); toast("Vēl 1 minūte šai misijai"); }
  if(l<=0 && !S.cur.toShown && !TEST){ S.cur.toShown=1; save(); timeUp(); }
}
function timeUp(){
  document.querySelectorAll(".modal.tu").forEach(x=>x.remove());
  const m=curM(); SFX.alarm(); vib([200,100,200]);
  const d=document.createElement("div"); d.className="modal tu";
  d.innerHTML=`<div class="box card" style="border-color:rgba(255,193,61,.5)"><div class="bigic" style="background:rgba(255,193,61,.1);border-color:rgba(255,193,61,.5);color:var(--amb)">${ic("clock")}</div>
    <h2 style="margin:14px 0 6px">Laiks beidzies!</h2>
    <p>Misijas <b>“${m.n}”</b> laiks ir beidzies. Lai paspētu arī pārējās misijas un komandas operāciju, pabeidz to un ej tālāk.</p>
    <p class="small mut">Nepabeigtie uzdevumi šajā misijā paliks bez punktiem.</p>
    <div class="row" style="margin-top:14px;flex-wrap:wrap">${(S.cur.ext||0)<2?`<button class="ghost sp" data-more>+2 min</button>`:""}<button class="sp li" data-fin>Pabeigt misiju ${ic("right")}</button></div></div>`;
  document.body.appendChild(d);
  const more=d.querySelector("[data-more]"); if(more) more.onclick=()=>{ S.cur.ext=(S.cur.ext||0)+2; S.cur.toShown=0; S.cur.warned=0; save(); d.remove(); misTick(); };
  d.querySelector("[data-fin]").onclick=()=>{ d.remove(); finishEarly(); };
}
function finishEarly(){
  const m=curM(), sts=stepsFor(m), mul=specMul();
  for(let i=S.cur.idx;i<sts.length;i++){ if(!S.cur.res[i]) S.cur.res[i]=[0, sts[i].type==="brief"?0:Math.round(stepMax(sts[i])*mul)]; }
  A={}; finishMission();
}
setInterval(misTick,1000);
function curM(){ return MISSIONS.find(m=>m.id===S.cur.mid); }
function renderMission(){
  const m=curM(), st=stepsFor(m)[S.cur.idx];
  const dots = stepsFor(m).map((_,i)=>`<i class="${i<S.cur.idx?"done":i===S.cur.idx?"on":""}"></i>`).join("");
  app.innerHTML = hud() + `
    <div class="row"><button class="ghost" style="padding:8px 12px" onclick="go('hub')" aria-label="Atpakaļ">${ic("left")}</button><span class="hdic">${ic(m.i)}</span><div class="sp"><div class="small mut mono">${S.cur.retry?`ATKĀRTOJUMS · ${roleOf(S.cur.retry).n.toUpperCase()}`:`MISIJA ${MISSIONS.indexOf(m)+1}`}</div><b>${m.n}</b></div><span id="mt" class="mtimer${misLeft()<=0?" over":misLeft()<=60?" warn":""}" onclick="if(misLeft()<=0)timeUp()">${misTimerHtml()}</span></div>
    <div class="step-dots">${dots}</div>
    <div id="step">${renderStep(st)}</div>
    <div class="bottom"><div class="in" id="bbar">${bottomBtn(st)}</div></div>`;
}
function bottomBtn(st){
  if(A.checked) return `<button class="full li" onclick="nextStep()">Tālāk ${ic("right")}</button>`;
  if(st.type==="brief") return `<button class="full" onclick="A.checked=true;A.got=0;nextStep()">Sapratu ${ic("right")}</button>`;
  if(st.type==="runner"){ const runs=(S.cur&&S.cur.runs)||A.runs||[], left=(st.tries||2)-runs.length, best=runs.length?Math.max(...runs.map(r=>r.xp)):0;
    if(left<=0) return `<button class="full li" onclick="checkStep()">${ic("check")} Ieskaitīt labāko: ${best} XP</button>`;
    return `<div class="row">${runs.length?`<button class="ghost" onclick="checkStep()">Ieskaitīt ${best} XP</button>`:""}<button class="sp li" onclick="runStart()">${ic("play")} ${runs.length?`Vēl mēģinājums (${left})`:"Sākt skrējienu"}</button></div>`; }
  if(st.type==="code") return `<div class="row"><button class="ghost" onclick="skipCode()">Izlaist (0 XP)</button><button class="sp" onclick="checkStep()">Apstiprināt kodu</button></div>`;
  return `<button class="full" onclick="checkStep()">Pārbaudīt ${ic("check")}</button>`;
}
function rer(){ const m=curM(), st=stepsFor(m)[S.cur.idx]; $("#step").innerHTML=renderStep(st); $("#bbar").innerHTML=bottomBtn(st); }
function specMul(){ return 1; }
function fb(ok, html, got, max){
  return `<div class="fb ${ok?"ok":"no"}"><div class="row"><b class="row" style="gap:6px">${ic(ok?"checkcircle":"alert")} ${ok?"Pareizi!":"Ne gluži"}</b><span class="sp"></span><span class="pts" style="${got<0?"color:var(--red)":""}">${sgn(got)}${max?` / ${max}`:""} XP</span></div><div style="margin-top:4px">${html}</div></div>`;
}
let REV=false; // pareizās atbildes rāda tikai atskatā
function rv(){ return A.checked && REV; }
function saved(){ return `<div class="fb neutral"><div class="row"><b class="row" style="gap:6px">${ic("check")} Atbilde saglabāta</b></div><div class="small" style="margin-top:4px">Pareizās atbildes un skaidrojumus redzēsi <b>atskatā spēles beigās</b>. Nestāsti savu atbildi citiem pirms viņi paši izlēmuši. Katram jādomā pašam!</div></div>`; }
function fbx(ok,html,got,max){ return A.checked ? (REV ? fb(ok,html,got,max) : saved()) : ""; }
function chatHtml(c){
  return `<div class="chat"><div class="small mut mono row" style="gap:6px">${ic("messages")} ${c.title}</div>
    ${c.msgs.map(([w,t])=>`<div class="row" style="align-items:flex-end;gap:8px">${pfp("",w,28)}<div class="bub"><b>${w}</b>${t}</div></div>`).join("")}</div>`;
}

function renderStep(st){
  switch(st.type){
  case "brief": return `<div class="card glow"><span class="tag">${ic("broadcast")} Brīfings</span><h2 style="margin:10px 0">${st.title}</h2>${st.html}</div>`;
  case "jig": {
    A.ans=A.ans||{};
    const mine=myRoles();
    let shared="";
    if(st.news){ const o=st.news; shared=`<div class="post"><div class="hd">${pfp(o.pfp,o.src)}<div><div class="nm">${esc(o.src)}</div><div class="meta">${esc(o.meta)}</div></div></div>
      <div class="head">${o.head}</div><div>${o.body}</div>${o.img?`<div class="img">${ic(o.img)}<small>attēls</small></div>`:""}<div class="stats row" style="gap:6px">${ic("repeat")} ${esc(o.stats)}</div></div>`; }
    else if(st.profile){ const p=st.profile; shared=`<div class="post"><div class="hd">${pfp("",p.n,50)}<div><div class="nm" style="font-size:18px">${p.n} <span class="mut small">${p.h}</span></div><div class="meta row" style="gap:4px">${ic("globe")} publisks profils</div><div class="small">${p.bio}</div></div></div></div>`; }
    else if(st.accounts){ shared=`<div class="acclist">${st.accounts.map((n,i)=>`<div class="accrow"><span class="mono">${"ABCDEF"[i]}</span>${pfp("",n,30)}<b>@${esc(n)}</b></div>`).join("")}</div>`; }
    const ev=ROLES.map(r=>{ const my=mine.includes(r.id);
      if(my||rv()) return `<div class="evcard ${my?"mine":"rev"}"><div class="evh">${ic(r.i)}<b>${r.ev}</b><span class="sp"></span><span class="small mut">#${r.no} ${r.n}${my?" · tava":""}</span></div><div class="evb">${st.ev[r.id]}</div></div>`;
      return `<div class="evcard lock"><div class="evh">${ic("lock")}<b>${r.ev}</b><span class="sp"></span><span class="small mut">#${r.no} ${r.n}</span></div><div class="evb small">Šo pierādījumu redz <b>${r.n}</b>. Pajautā viņam!</div></div>`; }).join("");
    const qh=st.qs.map((q,qi)=>{ const sel=A.ans[qi]||[];
      const cls=i=>{ if(!rv()) return sel.includes(i)?"sel":""; if(q.ok.includes(i)) return sel.includes(i)?"good":(q.multi?"miss":"good"); return sel.includes(i)?"bad":""; };
      let body;
      if(q.kind==="verdict") body=`<div class="grid2" style="grid-template-columns:repeat(3,minmax(0,1fr))">${q.opts.map((o,i)=>`<button class="choice ${cls(i)}" style="margin:0;padding:12px 4px;font-size:14px" onclick="pickJ(${qi},${i},false)"><span class="verd">${ic(VERDICTS[i][1])}${o}</span></button>`).join("")}</div>`;
      else if(q.kind==="chips") body=`<div class="chips">${q.opts.map((o,i)=>`<button class="chip ${cls(i)}" onclick="pickJ(${qi},${i},false)">${o}</button>`).join("")}</div>`;
      else body=q.opts.map((o,i)=>`<button class="choice row ${cls(i)}" style="gap:10px" onclick="pickJ(${qi},${i},${!!q.multi})">${q.multi?ic(sel.includes(i)?"checksquare":"square"):""}<span class="sp">${o}</span></button>`).join("");
      const g=rv()&&A.qgot?A.qgot[qi]:null;
      return `<div class="card jq"><div class="row" style="gap:8px;align-items:flex-start"><b class="sp">${q.q}</b>${g!==null?`<span class="pts" style="${g<0?"color:var(--red)":""}">${sgn(g)}</span>`:`<span class="small mut mono">${q.pts} XP</span>`}</div>${body}</div>`; }).join("");
    return `${st.title?`<div class="card glow"><span class="tag">${ic("users")} ${st.kicker||"Komandas uzdevums"}</span><h3 style="margin:10px 0 0">${st.title}</h3></div>`:""}
      ${shared}
      <div class="evgrid"><div class="small mut mono evlab">${rv()?"VISI PIERĀDĪJUMI":"PIERĀDĪJUMI · SARUNĀJIETIES KOMANDĀ"}</div>${ev}</div>
      ${qh}
      ${fbx(A.got>=A.max*0.99, st.ex||"", A.got, A.max)}`;
  }
  case "mc": {
    A.sel = A.sel || [];
    return `${st.chat?chatHtml(st.chat):""}<div class="card"><h3 style="font-weight:600">${st.q}</h3>
      ${st.opts.map((o,i)=>{
        let c = A.sel.includes(i)?"sel":"";
        if(rv()){ c = st.ok.includes(i)?(A.sel.includes(i)||!st.multi?"good":"miss"):(A.sel.includes(i)?"bad":""); }
        return `<button class="choice row ${c}" style="gap:10px" onclick="pickMc(${i},${!!st.multi})">${st.multi?ic(A.sel.includes(i)?"checksquare":"square"):""}<span class="sp">${o}</span></button>`;}).join("")}
      ${fbx(A.got>=A.max*0.99, st.ex||"", A.got, A.max)}</div>`;
  }
  case "news": {
    A.tools=A.tools||{};
    const tl={o:["search","Kas vēl ziņo?"],r:["badge","Avota reputācija"],g:["globe","Ko saka Google?"]};
    const V=[["u","checkcircle","Uzticama"],["v","xcircle","Viltus"],["j","help","Jāpārbauda"]];
    return `<div class="post">
      <div class="hd">${pfp(st.pfp,st.src)}<div><div class="nm">${esc(st.src)} ${st.verified?ic("badge","verified"):""}</div><div class="meta">${esc(st.author)} · ${st.time}</div></div></div>
      <div class="head">${esc(st.head)}</div><div>${esc(st.body)}</div>
      <div class="img">${ic(st.img)}<small>attēls</small></div>
      <div class="stats row" style="gap:6px">${ic("repeat")} ${esc(st.shares)}</div>
      <div class="tools">${Object.keys(tl).map(k=>`<button class="${A.tools[k]?"used":""}" onclick="A.tools.${k}=1;SFX.reveal();rer()">${ic(tl[k][0])} ${tl[k][1]}</button>`).join("")}</div>
      ${Object.keys(tl).filter(k=>A.tools[k]).map(k=>`<div class="reveal"><b>${tl[k][1]}</b> ${st.tools[k]}</div>`).join("")}
    </div>
    <div class="card"><label style="margin-top:0">Tavs vērtējums</label>
      <div class="grid2" style="grid-template-columns:1fr 1fr 1fr">${V.map(([k,i,n])=>{
        let c=A.v===k?"sel":""; if(rv()){c= st.v===k?"good":(A.v===k?"bad":"");}
        return `<button class="choice ${c}" style="margin:0;padding:12px 4px;font-size:14px" onclick="if(!A.checked){A.v='${k}';rer()}"><span class="verd">${ic(i)}${n}</span></button>`;}).join("")}</div>
      <label>Ziņas tips</label>
      <div class="chips">${KINDS.map((k,i)=>{ let c=A.k===i?"sel":""; if(rv()){c= st.kind===i?"good":(A.k===i?"bad":"");}
        return `<button class="chip ${c}" onclick="if(!A.checked){A.k=${i};rer()}">${k}</button>`;}).join("")}</div>
      ${fbx(A.v===st.v && A.k===st.kind, st.ex, A.got, A.max)}
    </div>`;
  }
  case "osint": {
    A.ans=A.ans||{};
    return `<div class="post"><div class="hd">${pfp("",st.prof.n,54)}<div><div class="nm" style="font-size:18px">${st.prof.n}</div><div class="meta row" style="gap:4px">${st.prof.h} · ${ic("globe")} publisks profils</div><div class="small">${st.prof.bio}</div></div></div></div>
      ${st.feed.map(p=>`<div class="post"><div class="row">${pfp(p.i)}<div class="sp">${p.t}</div></div><div class="meta" style="text-align:right">${p.m} · publisks</div></div>`).join("")}
      <h3 style="margin:18px 0 4px" class="row">${ic("radar")} Izlūka ziņojums</h3>
      ${st.qs.map((q,qi)=>`<div class="card"><b>${qi+1}. ${q.q}</b>
        ${q.opts.map((o,i)=>{ let c=A.ans[qi]===i?"sel":""; if(rv()){c=q.ok===i?"good":(A.ans[qi]===i?"bad":"");}
        return `<button class="choice ${c}" onclick="if(!A.checked){A.ans[${qi}]=${i};rer()}">${o}</button>`;}).join("")}</div>`).join("")}
      ${fbx(A.got>=A.max*0.99,"Viens ieraksts šķiet nevainīgs, bet kopā tie atklāj skolu, adresi, paroles minējumu un laiku, kad māja ir tukša. <b>Pirms publicē, padomā, ko tas pasaka svešiniekam.</b>",A.got,A.max)}`;
  }
  case "toggles": {
    if(!A.tg) A.tg = st.start.slice();
    return `<div class="card"><span class="tag">${ic("sliders")} Privātuma iestatījumi</span><h3 style="margin:10px 0 4px">${st.title}</h3><div class="small mut">${st.intro}</div>
      ${st.wishes?`<div class="wishes">${st.wishes.map((w,i)=>`<div class="wish"><span>${i+1}</span><div>${w}</div></div>`).join("")}</div><p class="small mut" style="margin:10px 0 0">Iestati katru slēdzi tā, lai izpildītos <b>visas</b> Riharda vēlmes.</p>`:""}
      ${st.items.map((it,i)=>`<div class="tog"><div class="sp"><div>${it.t}</div>${rv()?`<div class="small" style="color:${A.tg[i]===it.want?"var(--li)":"var(--amb)"}">${A.tg[i]===it.want?"Pareizi:":(it.want?"Jāieslēdz:":"Jāizslēdz:")} ${it.why}</div>`:""}</div>
        <button class="sw ${A.tg[i]?"on":""}" onclick="if(!A.checked){A.tg[${i}]=!A.tg[${i}];SFX.toggleSw(A.tg[${i}]);rer()}" aria-label="pārslēgt"></button></div>`).join("")}
      ${fbx(A.got>=A.max*0.99,st.ex||"Labi iestatījumi ir tavs pirmais vairogs.",A.got,A.max)}</div>`;
  }
  case "bots": {
    A.b=A.b||{};
    return `<div class="card"><span class="tag">${ic("bot")} Botu medības</span><h3 style="margin:10px 0 4px">${st.title}</h3><div class="small mut">${st.intro}</div>
      ${st.wishes?`<div class="wishes">${st.wishes.map((w,i)=>`<div class="wish"><span>${i+1}</span><div>${w}</div></div>`).join("")}</div><p class="small mut" style="margin:10px 0 0">Iestati katru slēdzi tā, lai izpildītos <b>visas</b> Riharda vēlmes.</p>`:""}</div>
      ${st.accs.map((a,i)=>{ let c=A.b[i]?"sel":""; if(rv()){ c+= (!!A.b[i]===a.bot)?" good":" bad"; }
        return `<div class="acc ${c}" onclick="if(!A.checked){A.b[${i}]=!A.b[${i}];rer()}">
          ${pfp(a.pfp,a.n,46)}
          <div><div class="row"><b>${a.n}</b><span class="sp"></span>${A.b[i]?`<span class="badge row" style="gap:4px;color:var(--red);border-color:var(--red)">${ic("bot")} BOTS?</span>`:""}</div>
          <div class="kv">${a.c} · ${a.p}<br>${a.f}</div><div class="small" style="margin-top:4px">${a.s}</div>
          ${rv()?`<div class="small row" style="margin-top:6px;gap:6px;align-items:flex-start;color:${a.bot?"var(--red)":"var(--li)"}">${ic(a.bot?"bot":"user")}<span>${a.bot?"Bots/viltus:":"Īsts:"} ${a.why}</span></div>`:""}</div></div>`;}).join("")}
      ${fbx(A.got>=A.max*0.99,"Botu pazīmes: jauns konts, nereāla aktivitāte, nav īstas bildes, cipari vārdā, viens un tas pats teksts, raksta svešiniekiem.",A.got,A.max)}`;
  }
  case "comments": {
    A.c=A.c||{};
    return `<div class="post"><div class="hd">${pfp(st.post.pfp,st.post.src)}<div><div class="nm">${st.post.src}</div><div class="meta">ziņa</div></div></div><div class="head">${st.post.head}</div></div>
      <p class="mut small">Tu esi moderators. Katram komentāram izvēlies, ko darīt.</p>
      ${st.items.map((it,i)=>`<div class="card" style="padding:12px">
        <div class="row" style="align-items:flex-start">${pfp("",it.who)}<div class="sp"><b class="small">${it.who}</b><div>${esc(it.t)}</div></div></div>
        <div class="acts">${ACTS.map(a=>{ let c=A.c[i]===a.id?"sel":""; if(rv()){ if(it.ok.includes(a.id)) c="good"; else if(A.c[i]===a.id) c="bad"; }
          return `<button class="${c}" onclick="if(!A.checked){A.c[${i}]='${a.id}';rer()}">${ic(a.i)}${a.n}</button>`;}).join("")}</div>
        ${rv()?`<div class="small" style="margin-top:6px;color:${it.ok.includes(A.c[i])?"var(--li)":"var(--amb)"}">${it.ex}</div>`:""}
      </div>`).join("")}
      ${fbx(A.got>=A.max*0.99,"Moderatora likums: pozitīvo atstāj, uz jautājumiem atbildi, krāpniecību un aizvainojumus ziņo, provokācijās neiesaisties.",A.got,A.max)}`;
  }
  case "build": {
    A.ch=A.ch||[];
    const txt = A.ch.map(i=>st.chips[i].t).join(" ");
    return `<div class="card"><span class="tag">${ic("pen")} Komentārs</span><h3 style="margin:10px 0 4px">${st.title}</h3><div class="small mut">${st.intro}</div>
      ${st.wishes?`<div class="wishes">${st.wishes.map((w,i)=>`<div class="wish"><span>${i+1}</span><div>${w}</div></div>`).join("")}</div><p class="small mut" style="margin:10px 0 0">Iestati katru slēdzi tā, lai izpildītos <b>visas</b> Riharda vēlmes.</p>`:""}
      <div class="post" style="min-height:70px"><div class="row">${pfp("",S.player.name)}<div class="sp"><b class="small">${esc(S.player.name)}</b><div>${txt?esc(txt):'<span class="mut">tavs komentārs parādīsies šeit…</span>'}</div></div></div></div>
      <div class="chips">${st.chips.map((c,i)=>{ let k=A.ch.includes(i)?"sel":""; if(rv()){ k = c.g?(A.ch.includes(i)?"good":""):(A.ch.includes(i)?"bad":""); }
        return `<button class="chip ${k}" onclick="pickChip(${i},${st.need})">${c.t}</button>`;}).join("")}</div>
      ${fbx(A.got>=A.max*0.99,"Labs komentārs ir pieklājīgs, konkrēts un neaizskar citus. Neatzīmē cilvēkus, lai par viņiem ņirgātos!",A.got,A.max)}</div>`;
  }
  case "runner": {
    if(S.cur && !REV) A.runs = S.cur.runs || A.runs || [];
    A.runs = A.runs || [];
    const tries=st.tries||2, best=A.runs.length?Math.max(...A.runs.map(r=>r.xp)):null;
    const L=[["#ff4d6d","Spams","pārlec"],["#ff8a3d","Troļļa komentārs","pārlec"],["#a78bfa","Vīruss","pārlec"],["#ffc13d","Pikšķerēšanas āķis","pietupies"],["#3ef0ff","Vairogs","savāc, +2 XP"],["#b6ff3b","Pārbaudīts avots","savāc, +2 XP"]];
    const bestRun=A.runs.find(r=>r.xp===best);
    return `<div class="card glow runcard" style="text-align:center"><span class="tag">${ic("zap")} Kiberskrējiens</span><h2 style="margin:10px 0 2px">Nogādā savu Sargu līdz datu centram</h2>
      <div class="avwrap" style="height:150px">${avatarSVG(rankIdx(xp()),130)}</div>
      <p class="small" style="margin:0"><b style="color:var(--cy)">${ic("phone")} Pagriez telefonu horizontāli</b>: spēle atvērsies pilnekrānā.</p></div>
    <div class="card runcard"><b>Ceļā sastapsi</b>
      <div class="rlegend">${L.map(([c,n,d])=>`<div><span style="background:${c}"></span><div><b style="font-size:14px">${n}</b><div class="small mut">${d}</div></div></div>`).join("")}</div>
      <p class="small" style="margin:0 0 6px"><b>Vadība:</b> pieskaries labajā pusē, lai lēktu (turi ilgāk, lai lēktu augstāk), turi kreisajā pusē, lai pietuptos. Var arī vilkt ↑ / ↓ vai lietot atstarpi un ↓.</p>
      <p class="small mut" style="margin:0">XP: ceļš līdz 20, katrs vairogs +2, katra dzīvība finišā +4 (maks. ${st.pts}). <b>${tries} mēģinājumi</b>, ieskaita labāko. Trauksmes laikā skrējiens apstājas un netiek skaitīts.</p>
      ${A.runs.length?`<div class="runtries">${A.runs.map((r,i)=>`<div class="${r.xp===best?"best":""}"><span class="small mut">${i+1}. mēģinājums</span><b>${r.xp} XP</b><span class="small mut">${r.win?"finišs":"ceļš "+r.dist+"%"} · vairogi ${r.coins}</span></div>`).join("")}${Array.from({length:Math.max(0,tries-A.runs.length)},(_,i)=>`<div><span class="small mut">${A.runs.length+i+1}. mēģinājums</span><b class="mut">·</b><span class="small mut">vēl nav</span></div>`).join("")}</div>`:""}
      ${A.checked&&bestRun?fb(true, runSummary(bestRun), A.got, A.max):""}
    </div>`;
  }
  case "code": {
    return `<div class="card glow"><span class="tag">${ic("broadcast")} Ziņojums pieaugušajam</span><h2 style="margin:10px 0">${st.title}</h2>
      <ol>${st.todo.map(t=>`<li style="margin:6px 0">${t}</li>`).join("")}</ol>
      <label>Instruktora kods</label>
      <input id="code" class="codein" inputmode="numeric" maxlength="4" placeholder="····" ${A.checked?"disabled":""} value="${esc(A.code||"")}">
      ${TEST&&!A.checked?`<div class="testhint">TESTS: šodienas kods ${st.id} = ${codeFor(st.id)}</div>`:""}
      ${A.checked?fb(A.got>0, A.got>0?"Kods pieņemts. Ziņot pieaugušajam ir spēks, ne vājums!":"Izlaists.", A.got, A.max):""}
    </div>`;
  }
  case "final": {
    A.w = A.w || ["","","",""];
    const mine = myRoles().map(roleOf);
    return `<div class="card glow" style="text-align:center"><span class="tag">${ic("users")} Komandas operācija</span>
      <div class="bigic" style="margin-top:12px">${ic("shieldcheck")}</div>
      <h2 style="margin:10px 0">Aktivizējiet VAIROGU</h2>
      <p class="mut">Katra loma savā speciālajā misijā ieguva <b>atslēgas vārdu</b>. Sanāciet kopā un salieciet visus 4 vārdus pareizā secībā (#1 → #4).</p>
      ${mine.map(r=>S.frags[r.id]?`<div class="frag" style="margin-top:8px">#${r.no} ${S.frags[r.id]}</div>`:`<p class="small" style="color:var(--amb)">Tev nav atslēgas #${r.no} (${r.n}). Atkārto lomas uzdevumus vai saņem to no instruktora (−${CFG.keyPenalty} XP): skat. zemāk.</p>`).join("")}
      <p class="small mut">Tavas atslēgas: nosauc tās komandai!</p>
      ${missingKeys().length?`<div style="text-align:left">${fragHelp()}</div>`:""}
    </div>
    <div class="card">${ROLES.map((ro,i)=>`<label class="row" style="gap:6px">#${ro.no} · ${ic(ro.i)} ${ro.n}</label><input class="mono" style="letter-spacing:.1em;text-transform:uppercase" ${A.checked?"disabled":""} value="${esc(A.w[i])}" oninput="A.w[${i}]=this.value" placeholder="atslēgas vārds">`).join("")}
      ${A.checked?fb(A.got>0, A.got>0?"VAIROGS AKTIVIZĒTS! Devīze: <b>PĀRBAUDI · SARGĀ · ATMASKO · CIENI</b>":"Vārdi nesakrīt. Pārbaudiet secību un rakstību!", A.got, A.max):""}
    </div>`;
  }
  }
  return "";
}
function pickJ(qi,i,multi){ if(A.checked||REV) return; const s=A.ans[qi]||[]; A.ans[qi] = multi ? (s.includes(i)?s.filter(x=>x!==i):[...s,i]) : [i]; rer(); }
function pickMc(i,multi){ if(A.checked||REV) return; A.sel=A.sel||[]; if(multi){ A.sel = A.sel.includes(i)?A.sel.filter(x=>x!==i):[...A.sel,i]; } else A.sel=[i]; rer(); }
function pickChip(i,need){ if(A.checked||REV) return; A.ch=A.ch||[]; if(A.ch.includes(i)) A.ch=A.ch.filter(x=>x!==i); else if(A.ch.length<need) A.ch=[...A.ch,i]; else { toast("Var izvēlēties tikai "+need); } rer(); }

function checkStep(){
  const m=curM(), st=stepsFor(m)[S.cur.idx], mul=specMul();
  let got=0, max=stepMax(st);
  switch(st.type){
    case "mc": {
      if(!A.sel||!A.sel.length){ toast("Izvēlies atbildi"); return false; }
      got = qScore(st, A.sel);
      break; }
    case "jig": {
      const miss=st.qs.findIndex((q,qi)=>!(A.ans[qi]||[]).length);
      if(miss>=0){ toast("Atbildi uz visiem jautājumiem ("+(miss+1)+".)"); return false; }
      A.qgot=st.qs.map((q,qi)=>qScore(q,A.ans[qi]));
      got=A.qgot.reduce((a,b)=>a+b,0);
      break; }
    case "news": {
      if(!A.v||A.k===undefined){ toast("Izvēlies vērtējumu un tipu"); return false; }
      got = (A.v===st.v?10:0)+(A.k===st.kind?5:0)+(Object.keys(A.tools||{}).length?2:0);
      break; }
    case "osint": {
      if(Object.keys(A.ans).length<st.qs.length){ toast("Atbildi uz visiem jautājumiem"); return false; }
      st.qs.forEach((q,i)=>{ if(A.ans[i]===q.ok) got+=st.pts; }); break; }
    case "toggles": st.items.forEach((it,i)=>{ got += A.tg[i]===it.want ? st.pts : -Math.ceil(st.pts/2); }); break;
    case "bots": st.accs.forEach((a,i)=>{ if(!!A.b[i]===a.bot) got+=st.pts; }); break;
    case "comments": {
      if(Object.keys(A.c).length<st.items.length){ toast("Izlem par visiem komentāriem"); return false; }
      st.items.forEach((it,i)=>{ got += it.ok.includes(A.c[i]) ? st.pts : -Math.ceil(st.pts/2); }); break; }
    case "build": {
      if((A.ch||[]).length<st.need){ toast("Izvēlies "+st.need+" frāzes"); return false; }
      let g=0; A.ch.forEach(i=>{ g+= st.chips[i].g?1:-1; }); got=Math.max(0,g)*st.pts; break; }
    case "runner": {
      const runs=(S.cur&&S.cur.runs)||A.runs||[];
      if(!runs.length){ toast("Vispirms izskrien vismaz vienu reizi"); return false; }
      A.runs=runs; got=Math.max(...runs.map(r=>r.xp)); break; }
    case "code": {
      const v=(($("#code")||{}).value||A.code||"").trim(); A.code=v;
      if(v!==codeFor(st.id)){ const el=$("#code"); if(el){ el.classList.add("shake"); setTimeout(()=>el.classList.remove("shake"),300); } vib([60,40,60]); SFX.wrong(); toast("Nepareizs kods"); return false; }
      got=max; S.codes=S.codes||{}; S.codes[st.id]=1; vib(80); break; }
    case "final": {
      const target = ROLES.map(r=>norm(r.frag)).join("|");
      const entered = A.w.map(norm).join("|");
      if(entered!==target){ toast("Atslēgas nesakrīt"); vib([60,40,60]); SFX.wrong(); document.querySelectorAll("#step input").forEach(e=>{e.classList.add("shake");setTimeout(()=>e.classList.remove("shake"),300)}); return false; }
      got=max; vib([80,50,160]); break; }
  }
  got = Math.round(got*mul); max=Math.round(max*mul);
  A.checked=true; A.got=got; A.max=max;
  S.cur.res[S.cur.idx]=[got,max];
  S.cur.ans=S.cur.ans||[]; try{ S.cur.ans[S.cur.idx]=JSON.parse(JSON.stringify(A)); }catch(e){}
  save();
  const gate = st.type==="code"||st.type==="final"||st.type==="runner";
  if(st.type==="code") SFX.code(); else if(st.type==="final") SFX.shield(); else SFX.select();
  rer();
  if(gate && got!==0) toast(sgn(got)+" XP"); else if(!gate) toast("Atbilde saglabāta");
  return true;
}
function runSummary(r){ if(!r) return "";
  const N=Runner.NAMES, j=Object.entries(r.jumped||{}).filter(([k,v])=>v).map(([k,v])=>`${v} ${N[k]}`), h=Object.entries(r.hits||{}).filter(([k,v])=>v).map(([k,v])=>`${N[k]} (${v})`);
  return `${r.win?"Sargs sasniedza datu centru!":"Sargs nonāca "+r.dist+"% ceļa."} ${j.length?"Izvairījies no: "+j.join(", ")+".":""} ${h.length?`<br><b style="color:var(--amb)">Uzķēries uz:</b> ${h.join(", ")}. Reālajā dzīvē tas varētu maksāt kontu vai datus!`:"<br>Ne reizi neuzķērās. Lieliski!"}`; }
function runStart(){
  const m=curM(), st=stepsFor(m)[S.cur.idx];
  if(!window.Runner){ toast("Spēle nav ielādēta. Pārlādē lapu"); return; }
  const runs=S.cur.runs||[]; if(runs.length>=(st.tries||2)){ toast("Mēģinājumi izmantoti"); return; }
  const sig0=sigActive().map(g=>g.id).join(",");
  window._run = Runner.open({ avatar:avatarSVG(rankIdx(xp())), color:teamOf(S.player.team).c, len:st.len||3200, triesLeft:(st.tries||2)-runs.length,
    interrupt:()=>{ const a=sigActive(); return a.length>0 && a.map(g=>g.id).join(",")!==sig0; },
    onDone:r=>{ S.cur.runs=[...(S.cur.runs||[]), r]; A.runs=S.cur.runs; save(); rer(); window.scrollTo(0,0); if(S.cur.runs.length>=(st.tries||2)) checkStep(); },
    onAbort:why=>{ rer(); toast(why==="alarm"?"Trauksme! Skrējiens apturēts, mēģinājums netiek skaitīts":"Mēģinājums netiek skaitīts");
      if(why==="alarm") setTimeout(()=>{ const g=sigActive()[0]; if(g && !document.querySelector(".modal.alarm")) openSignal(g.id); }, 300); } });
}
function skipCode(){ ask("Izlaist? Tu nesaņemsi XP par šo uzdevumu.",{t:"Izlaist"},doSkip); }
function doSkip(){ const m=curM(), st=stepsFor(m)[S.cur.idx]; A.checked=true; A.got=0; A.max=Math.round(stepMax(st)*specMul()); S.cur.res[S.cur.idx]=[0,A.max]; save(); rer(); }
function nextStep(){
  const m=curM();
  if(stepsFor(m)[S.cur.idx].type==="brief") S.cur.res[S.cur.idx]=[0,0];
  S.cur.idx++; A={};
  if(S.cur.idx>=stepsFor(m).length){ finishMission(); return; }
  save(); renderMission(); window.scrollTo(0,0);
}
function finishMission(){
  if(S.cur&&S.cur.retry) return finishRetry();
  const m=curM(); const before=rankIdx(xp());
  const score=S.cur.res.reduce((a,r)=>a+(r?r[0]:0),0), max=S.cur.res.reduce((a,r)=>a+(r?r[1]:0),0);
  S.done[m.id]={score,max,steps:S.cur.res.map(r=>r?r[0]:0),ans:S.cur.ans||[]};
  let newFrags=[], missFrags=[];
  if(m.special){
    const sts=stepsFor(m);
    specialRoles().forEach(r=>{ let g=0,mx=0; sts.forEach((s,i)=>{ if(s.only===r.id && S.cur.res[i]){ g+=S.cur.res[i][0]; mx+=S.cur.res[i][1]; } });
      if(mx>0 && g>=mx*0.5){ S.frags[r.id]=r.frag; newFrags.push(r); } else missFrags.push(r); });
  }
  const newFrag=newFrags.length?newFrags:null;
  S.cur=null; if(!S.fin && MISSIONS.every(x=>S.done[x.id])) S.fin=Date.now(); save();
  const after=rankIdx(xp());
  SFX.mission(); if(newFrag) setTimeout(()=>SFX.key(),650);
  go("result",{m, score, max, newFrag, missFrags, lvUp: after>before ? after : null});
}
// ---------- ATSLĒGAS VĀRDS: atkārtot lomas uzdevumus vai saņemt no instruktora (−XP) ----------
function specM(){ return MISSIONS.find(m=>m.special); }
function missingKeys(){ const m=specM(); if(!S||!m||!S.done[m.id]) return []; return specialRoles().filter(r=>!S.frags[r.id]); }
function retriesLeft(rid){ return Math.max(0,(CFG.keyRetries||1)-((S.retry||{})[rid]||0)); }
function fragHelp(){
  if(S.cur&&S.cur.retry) return `<div class="card glow"><div class="row"><span class="tag">${ic("refresh")} Atkārtojums</span><span class="sp"></span></div><p style="margin:8px 0">Tu atkārto <b>${roleOf(S.cur.retry).n}</b> uzdevumus.</p><button class="full" onclick="go('mission')">Turpināt ${ic("right")}</button></div>`;
  const miss=missingKeys(); if(!miss.length) return "";
  return `<div class="card keyhelp"><span class="tag" style="color:var(--amb);border-color:var(--amb)">${ic("key")} Nav atslēgas vārda</span>
    <p class="small" style="margin:8px 0 4px">Atslēgai vajag vismaz <b>50%</b> savas lomas uzdevumos specialitātes misijā. Bez tās komanda nevar aktivizēt vairogu. Izvēlies:</p>
    ${miss.map(r=>`<div class="khrow"><div class="row" style="gap:6px"><b>#${r.no} ${ic(r.i)} ${r.n}</b></div>
      <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">
        ${retriesLeft(r.id)?`<button class="sp" onclick="startRetry('${r.id}')">${ic("refresh")} Atkārtot uzdevumus</button>`:`<span class="small mut sp">Atkārtojums jau izmantots.</span>`}
        <button class="ghost sp" onclick="keyFromInstr('${r.id}')">${ic("user")} No instruktora <b style="color:var(--red)">−${CFG.keyPenalty} XP</b></button></div></div>`).join("")}
    <p class="small mut" style="margin:8px 0 0">Atkārtojot: jaunais rezultāts aizstāj iepriekšējo šīs lomas daļu (var uzlabot vai pasliktināt XP). Instruktors vārdu ievada ar PIN tavā telefonā, un tev tiek −${CFG.keyPenalty} XP. Abi tiek ieskaitīti reitingā.</p></div>`;
}
function startRetry(rid){
  const m=specM(); if(!retriesLeft(rid)){ toast("Atkārtojums jau izmantots"); return; }
  ask(`Atkārtot <b>${roleOf(rid).n}</b> uzdevumus? Jaunais rezultāts aizstās iepriekšējo. Ja sasniegsi 50%, saņemsi atslēgu.`,{t:"Atkārtot"},()=>{
    if(S.cur && !S.cur.retry) S.paused=S.cur;
    S.retry=S.retry||{}; S.retry[rid]=(S.retry[rid]||0)+1;
    S.cur={mid:m.id, retry:rid, idx:0, res:[], ans:[], t0:Date.now(), ext:0}; save(); A={}; go("mission");
  });
}
function finishRetry(){
  const m=curM(), rid=S.cur.retry, r=roleOf(rid), before=rankIdx(xp());
  const full=stepsAll(m), idx=full.map((s,i)=>s.only===rid?i:-1).filter(i=>i>=0);
  const d=S.done[m.id]; d.steps=d.steps||[]; d.ans=d.ans||[];
  let g=0,mx=0;
  idx.forEach((fi,k)=>{ const rr=S.cur.res[k]||[0,Math.round(stepMax(full[fi])*specMul())]; d.steps[fi]=rr[0]; g+=rr[0]; mx+=rr[1]; if(S.cur.ans&&S.cur.ans[k]) d.ans[fi]=S.cur.ans[k]; else delete d.ans[fi]; });
  d.score=d.steps.reduce((a,b)=>a+(b||0),0);
  const ok = mx>0 && g>=mx*0.5; if(ok) S.frags[rid]=r.frag;
  S.cur=S.paused||null; delete S.paused; save();
  const after=rankIdx(xp());
  SFX.mission(); if(ok) setTimeout(()=>SFX.key(),650);
  go("result",{m, score:g, max:mx, retry:r, newFrag:ok?[r]:null, missFrags:ok?[]:[r], lvUp: after>before?after:null});
}
function keyFromInstr(rid){
  const r=roleOf(rid), d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box card" style="max-width:360px;text-align:center"><div class="bigic">${ic("key")}</div><h3 style="margin:12px 0 6px">Atslēga no instruktora</h3><p class="small mut">Iedod telefonu instruktoram. Pēc PIN ievades parādīsies <b>#${r.no} ${r.n}</b> vārds, un tev tiks <b style="color:var(--red)">−${CFG.keyPenalty} XP</b>.</p>
    <input type="password" autocomplete="off" class="codein pinin" inputmode="numeric" maxlength="8" placeholder="····" id="kpin"><div class="row" style="margin-top:12px"><button class="ghost sp" data-n>Atcelt</button><button class="sp red" data-y>Apstiprināt</button></div></div>`;
  document.body.appendChild(d);
  const inp=d.querySelector("#kpin"); setTimeout(()=>inp.focus(),50);
  const ok=()=>{ if(inp.value===CFG.instrPin){ S.pen=S.pen||{}; S.pen[rid]=CFG.keyPenalty; S.frags[rid]=r.frag; save(); d.remove(); SFX.key(); vib(80); toast("Atslēga saņemta · −"+CFG.keyPenalty+" XP"); render(); } else { toast("Nepareizs PIN"); inp.value=""; inp.classList.add("shake"); setTimeout(()=>inp.classList.remove("shake"),300); } };
  d.querySelector("[data-y]").onclick=ok; inp.onkeydown=e=>{ if(e.key==="Enter") ok(); };
  d.querySelector("[data-n]").onclick=()=>d.remove();
}
function renderResult(){
  const {m,score,max,newFrag,lvUp}=route.a; const pct=max?Math.max(0,Math.round(score/max*100)):0;
  app.innerHTML = hud() + `
    <div style="text-align:center;padding-top:10px">
      <span class="tag">${ic("check")} ${route.a.retry?"Atkārtojums: "+route.a.retry.n:"Misija izpildīta"}</span>
      <h1 style="margin:12px 0 4px">${m.n}</h1>
      <div class="bigcode" style="font-size:56px;${score<0?"color:var(--red)":""}">${sgn(score)}</div><div class="mut mono">XP · ${pct}%</div>
      <div class="avwrap">${avatarSVG(rankIdx(xp()))}</div>
    </div>
    ${newFrag?newFrag.map(r=>`<div class="card glow"><span class="tag">${ic("key")} Atslēga iegūta</span><p>Kā <b>${r.n}</b> tu ieguvi komandas atslēgas vārdu <b>#${r.no}</b>:</p><div class="frag">${r.frag}</div><p class="small mut">Atceries to! Fināla operācijā komandai vajadzēs visus 4 vārdus.</p></div>`).join(""):""}
    ${S.fin?`<div class="card glow"><span class="tag">${ic("flag")} Visas misijas izpildītas</span><p style="margin:8px 0 0">Spēle pabeigta! <b>Parādi QR instruktoram</b>. Ierīce notīrīsies pēc <b data-finleft style="color:var(--amb)">${mmss(finLeft())}</b>.</p><button class="full li" style="margin-top:10px" onclick="go('submit')">${ic("upload")} Rādīt QR</button></div>`:""}
    ${route.a.retry?`<p class="small mut" style="text-align:center">Lomas daļas rezultāts: ${sgn(route.a.score)} / ${route.a.max} XP (aizstāj iepriekšējo).</p>`:""}
    ${fragHelp()}
    <div class="bottom"><div class="in"><button class="full li" onclick="go('hub')">Uz misiju karti ${ic("right")}</button></div></div>`;
  if(lvUp!==null) setTimeout(()=>levelUp(lvUp),500);
}
function levelUp(i){
  const r=RANKS[i]; vib([60,40,60,40,200]); SFX.levelUp();
  const d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box"><div style="position:relative;display:inline-block"><div class="burst"></div>${avatarSVG(i,200)}</div>
    <div class="tag" style="margin-top:10px">${ic("sparkles")} Jauns līmenis</div><h1 style="margin:10px 0;font-size:34px">${r.n}</h1>
    <p class="mut">Atbloķēts: <b style="color:var(--tx)">${r.u}</b></p><button class="full li" style="margin-top:14px" onclick="this.closest('.modal').remove()">Turpināt ${ic("rocket")}</button></div>`;
  document.body.appendChild(d);
  if(TEST) setTimeout(()=>d.remove(),1400);
}

// ---------- SUBMIT (QR) ----------
function payload(){
  const p=S.player;
  const o={v:2,i:p.id,n:p.name,t:p.team,r:p.role,e:p.extra||[],x:xp(),m:MISSIONS.map(m=>S.done[m.id]?S.done[m.id].score:null),
    k:CODES.map(c=>S.codes&&S.codes[c.id]?1:0), q:(S.done.m8?S.done.m8.steps:[]), s:(s=>[s.solved,s.total,s.xp])(sigSummary()), xm:xpMax(), pn:penTotal(), rk:Object.keys(S.pen||{}), rt:Object.keys(S.retry||{}), ts:Date.now(), te:TEST?1:0};
  return "KN1:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
function copyCode(btn){
  const t=$("#plcode"); const v=t.value;
  const ok=()=>{ btn.innerHTML=ic("check")+" Nokopēts! Tagad nosūti instruktoram"; SFX.correct(); };
  try{ navigator.clipboard.writeText(v).then(ok,()=>{ t.select(); document.execCommand("copy"); ok(); }); }catch(e){ t.select(); try{ document.execCommand("copy"); ok(); }catch(_){ toast("Iezīmē tekstu un nokopē"); } }
}
function renderSubmit(){
  const pl=payload(); const x=xp(); const t=teamOf(S.player.team);
  const done=MISSIONS.filter(m=>S.done[m.id]).length;
  app.innerHTML = hud()+`
    <div style="text-align:center">
      <span class="tag">${ic("upload")} ${done===MISSIONS.length?"Gala rezultāts":"Starprezultāts"}</span>
      <h2 style="margin:12px 0">Parādi šo QR instruktoram</h2>
      <div class="qr">${qrSvg(pl,4)}</div>
    </div>
    <div class="card rescard">
      <div class="small mut mono" style="letter-spacing:.1em">TAVS REZULTĀTS</div>
      <div class="resgrid">
        <div><span>Vārds</span><b>${esc(S.player.name)}</b></div>
        <div><span>Komanda</span><b class="row" style="gap:6px">${teamBadge(t,20)}${t.n}</b></div>
        <div><span>Loma</span><b>${myRoles().map(r=>roleOf(r).n).join(" + ")}</b></div>
        <div><span>XP</span><b class="pts" style="font-size:26px">${x}<span class="small mut" style="font-size:15px"> / ${xpMax()} · ${pctOf(x,xpMax())}%</span></b></div>
      </div>
      <div class="small mut">${done}/${MISSIONS.length} misijas izpildītas</div>
      ${S.fin?`<p class="small" style="color:var(--amb);margin:8px 0 0">${ic("clock")} Ierīce notīrīsies pēc <b data-finleft>${mmss(finLeft())}</b>. Parādi QR instruktoram, pirms laiks beidzas!</p>`:""}
    </div>
    <div class="card">
      <b class="row" style="gap:8px">${ic("help")} QR neskenējas?</b>
      <ol class="small" style="margin:8px 0 0;padding-left:20px">
        <li style="margin:4px 0"><b>Parādi šo ekrānu instruktoram</b>: viņš pārrakstīs vārdu, komandu, lomu un XP.</li>
        <li style="margin:4px 0">Vai nospied <b>“Kopēt kodu”</b> un nosūti to instruktoram (piem. WhatsApp vai e-pastā).</li>
      </ol>
      <button class="full ghost" style="margin-top:10px" onclick="copyCode(this)">${ic("copy")} Kopēt kodu</button>
      <textarea id="plcode" readonly rows="2" class="mono small" style="margin-top:8px;font-size:11px" onclick="this.select()">${pl}</textarea>
    </div>
    <div class="bottom"><div class="in"><button class="full ghost" onclick="go('hub')">${ic("left")} Atpakaļ</button></div></div>`;
}

// ---------- PĒKŠŅĀS TRAUKSMES (pēc pasaules pulksteņa) ----------
// Trauksme notiek ik CFG.alarmEvery minūtes pēc absolūtā laika (Date.now),
// tāpēc visi telefoni to saņem vienā brīdī neatkarīgi no pievienošanās laika.
const SIG_FULL=CFG.alarmFull, SIG_MAX=CFG.alarmMax, AL_MS=CFG.alarmEvery*60000;
function alarmIdx(t){ return Math.floor((t||Date.now())/AL_MS); }
function alarmTypeIdx(n){ return ((n%ALARMS.length)+ALARMS.length)%ALARMS.length; }
function nextAlarm(t){ const n=alarmIdx(t)+1; return {n, id:"A"+n, at:n*AL_MS, g:ALARMS[alarmTypeIdx(n)]}; }
function curAlarm(t){ const n=alarmIdx(t); return {n, id:"A"+n, at:n*AL_MS, g:ALARMS[alarmTypeIdx(n)]}; }
function sigCode(id,team){ return String(hash(CFG.salt+"|SIG|"+team+"|"+id)%10000).padStart(4,"0"); }
function sigWords(id,team){ const out=[]; let h=hash(CFG.salt+"|W|"+team+"|"+id); while(out.length<4){ const w=ALARM_WORDS[h%ALARM_WORDS.length]; if(!out.includes(w)) out.push(w); h=hash(String(h)+w); } return out; }
function sigObj(id){ const o=S.sigOn[id]; return {...ALARMS[o.t], id, at:o.at, t:o.t}; }
function sigActive(){ if(!S||!S.player) return []; S.sigOn=S.sigOn||{}; S.sig=S.sig||{}; return Object.keys(S.sigOn).filter(id=>!S.sig[id]).map(sigObj); }
function sigEl(g){ return Math.floor((Date.now()-g.at)/1000); }
function sigLeft(g){ return Math.max(0, SIG_MAX - sigEl(g)); }
const AL_N=Math.max(1,Math.round(CFG.lessonMin/CFG.alarmEvery)); // trauksmju skaits nodarbībā
const AL_MUL=Math.min(1,5/AL_N); // biežākām trauksmēm mazāk punktu katrai, lai kopsumma līdzīga
function sigBase(g){ return Math.max(3,Math.round(g.pts*AL_MUL)); }
function sigPts(g){ const e=sigEl(g), p=sigBase(g); if(e<=SIG_FULL) return p; if(e>SIG_MAX) return 0; return Math.round(p*(1-0.7*(e-SIG_FULL)/(SIG_MAX-SIG_FULL))); }
function sigTimerHtml(g){
  const e=Math.max(0,sigEl(g)), l=Math.max(0,SIG_MAX-e), mm=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`, pct=Math.max(0,l/SIG_MAX*100);
  const txt = e<=SIG_FULL ? `Pilni punkti vēl <b>0:${String(SIG_FULL-e).padStart(2,"0")}</b>, kods jāievada <b>${mm}</b> laikā`
            : `Punkti samazinās! Kods jāievada vēl <b>${mm}</b> laikā`;
  return `<div class="sigbar"><i style="width:${pct}%" class="${e>SIG_FULL?"late":""}"></i><span style="left:${(SIG_MAX-SIG_FULL)/SIG_MAX*100}%"></span></div><div style="text-align:center;line-height:1.5;${e>SIG_FULL?"color:var(--red)":""}">${ic("clock")} ${txt}<br><span style="color:var(--li)">Tagad: <b>+${sigPts(g)} XP</b></span></div>`;
}
function sigSummary(){ const ids=Object.keys((S&&S.sigOn)||{}); const sig=(S&&S.sig)||{}; return {total:ids.length, solved:ids.filter(id=>sig[id]&&sig[id].got>0).length, xp:ids.reduce((a,id)=>a+((sig[id]&&sig[id].got)||0),0)}; }
function sigExpire(){
  if(!S||!S.player) return;
  sigActive().forEach(g=>{ if(sigEl(g)>SIG_MAX){
    S.sig[g.id]={got:0,exp:1}; save();
    if(SG.id===g.id) document.querySelectorAll(".modal.alarm").forEach(x=>x.remove());
    SFX.wrong(); vib([200,100,200]); toast("Trauksmes laiks beidzies: uzbrukums izdevās");
    refreshHud(); } });
  document.querySelectorAll("[data-sigleft]").forEach(el=>{ const id=el.dataset.sigleft; if(S.sigOn&&S.sigOn[id]){ const l=sigLeft(sigObj(id)); el.textContent=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`; } });
}
function fireSignal(id,at,t){
  if(!S||!S.player) return;
  S.sigOn=S.sigOn||{}; S.sig=S.sig||{};
  if(S.sig[id]) return;
  if(!S.sigOn[id]) S.sigOn[id]={at:at||Date.now(), t:t||0};
  save(); vib([300,120,300,120,300]); SFX.alarm(); openSignal(id); refreshHud();
}
function checkSignals(){
  if(TEST||!S||!S.player) return;
  S.sigOn=S.sigOn||{}; S.sig=S.sig||{};
  const now=Date.now(), c=curAlarm(now);
  // nokavētās trauksmes (telefons bija aizvērts) tiek atzīmētas kā nokavētas
  for(let n=Math.ceil(S.start/AL_MS); n<c.n; n++){ const id="A"+n; if(!S.sigOn[id]){ S.sigOn[id]={at:n*AL_MS,t:alarmTypeIdx(n)}; S.sig[id]={got:0,exp:1,miss:1}; save(); } }
  if(c.at>=S.start && !S.sigOn[c.id]){
    if(now-c.at<=SIG_MAX*1000) fireSignal(c.id,c.at,alarmTypeIdx(c.n));
    else { S.sigOn[c.id]={at:c.at,t:alarmTypeIdx(c.n)}; S.sig[c.id]={got:0,exp:1,miss:1}; save(); }
  }
  sigExpire();
}
setInterval(()=>{ if(MODE==="player") checkSignals(); },1000);
function refreshHud(){ const h=document.querySelector(".hud"); if(h&&S&&S.player){ const t=document.createElement("div"); t.innerHTML=hud(); h.replaceWith(t.firstElementChild); } if(route.s==="hub") renderHub(); }
let SG={};
function openSignal(id){
  if(!S.sigOn||!S.sigOn[id]) return;
  const g=sigObj(id);
  document.querySelectorAll(".modal.alarm").forEach(x=>x.remove());
  SG={id, sel:null, wrong:(SG.id===id?SG.wrong:0)};
  const rs=myRoles().map(roleOf).sort((a,b)=>a.no-b.no), t=teamOf(S.player.team);
  const d=document.createElement("div"); d.className="modal alarm";
  let mine, body;
  if(g.k==="digits"){
    const code=sigCode(id,S.player.team);
    mine=`<div class="row" style="justify-content:center;gap:24px">${rs.map(r=>`<div><div class="small mut">#${r.no} ${r.n}</div><div class="sigdig">${code[r.no-1]}</div></div>`).join("")}</div>`;
    body=`<label>Komandas kods · #1 #2 #3 #4</label><input id="sigin" class="codein" inputmode="numeric" maxlength="4" placeholder="····">
      <p class="small mut">Sakārtojiet ciparus pēc lomu numuriem: #1 Analītiķis, #2 Izlūks, #3 Botu mednieks, #4 Moderators.</p>`;
  } else if(g.k==="words"){
    const ws=sigWords(id,S.player.team);
    mine=`<div class="row" style="justify-content:center;gap:18px;flex-wrap:wrap">${rs.map(r=>`<div><div class="small mut">#${r.no} ${r.n}</div><div class="sigdig" style="font-size:30px">${ws[r.no-1]}</div></div>`).join("")}</div>`;
    body=`<label>Ziņojums · #1 → #4</label><div class="mform">${ROLES.map(r=>`<input class="mono sigw" placeholder="#${r.no} ${r.n}" style="text-transform:uppercase">`).join("")}</div>`;
  } else {
    mine=rs.map(r=>`<div class="small mut">Tava norāde · #${r.no} ${r.n}</div><div class="sigclue">${g.clues[r.no-1]}</div>`).join(`<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">`);
    body=`<label>${g.q}</label>${g.opts.map((o,i)=>`<button class="choice" data-o="${i}">${o}</button>`).join("")}
      <p class="small mut">Viena norāde nepietiek. Pajautājiet komandas biedriem viņu norādes!</p>`;
  }
  d.innerHTML=`<div class="box card alarmbox">
    <div class="row"><span class="tag red">${ic("siren")} Trauksme</span><span class="sp"></span>${teamBadge(t,22)}<span class="small mut">${t.n}</span></div>
    <div class="row" style="gap:12px;margin:12px 0 4px;text-align:left"><span class="bigic red">${ic(g.i)}</span><h2 style="margin:0">${g.title}</h2></div>
    <p style="text-align:left">${g.story}</p>
    <div class="mine">${mine}</div>
    <div class="sigtimer" id="sigt"></div>
    <div style="text-align:left">${body}</div>
    <div class="row" style="margin-top:12px"><button class="ghost sp" data-later>Vēlāk</button><button class="sp red" data-ok>Apstiprināt</button></div>
  </div>`;
  document.body.appendChild(d);
  d.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{ SG.sel=+b.dataset.o; d.querySelectorAll("[data-o]").forEach(x=>x.classList.toggle("sel",x===b)); });
  d.querySelector("[data-later]").onclick=()=>{ d.remove(); };
  d.querySelector("[data-ok]").onclick=()=>submitSignal(g,d);
  const tick=()=>{ const el=d.querySelector("#sigt"); if(!el||!document.body.contains(d)) return clearInterval(iv); el.innerHTML=sigTimerHtml(g); };
  const iv=setInterval(tick,1000); tick();
}
function submitSignal(g,d,force){
  if(sigEl(g)>SIG_MAX){ sigExpire(); return false; }
  let ok;
  if(g.k==="digits"){ const v=force!==undefined?force:((d&&d.querySelector("#sigin").value)||"").trim(); ok = v===sigCode(g.id,S.player.team); }
  else if(g.k==="words"){ const v=force!==undefined?force:[...((d&&d.querySelectorAll(".sigw"))||[])].map(x=>x.value); ok = (Array.isArray(v)?v:[]).map(norm).join("|")===sigWords(g.id,S.player.team).map(norm).join("|"); }
  else { const v=force!==undefined?force:SG.sel; if(v===null||v===undefined){ toast("Izvēlies atbildi"); return false; } ok = v===g.ok; }
  if(!ok){ SG.wrong=(SG.wrong||0)+1; vib([60,40,60]); SFX.wrong(); toast("Nepareizi. Sarunājieties vēlreiz!"); if(d){ const b=d.querySelector(".box"); b.classList.add("shake"); setTimeout(()=>b.classList.remove("shake"),300); } return false; }
  let got = Math.max(5, sigPts(g) - 5*(SG.wrong||0));
  const before=rankIdx(xp());
  S.sig[g.id]={got}; save(); SG={};
  if(d) d.remove();
  vib([80,50,160]); SFX.shield(); toast("Trauksme novērsta! +"+got+" XP");
  refreshHud();
  const after=rankIdx(xp()); if(after>before) setTimeout(()=>levelUp(after),400);
  return true;
}

// ---------- INSTRUCTOR ----------
let I = {tab:"codes", ok:false, stream:null};
function iData(){ const d=store(IKEY)||{players:{}}; Object.values(d.players||{}).forEach(normM); return d; }
function iSave(d){ store(IKEY,d); }
function normM(o){ if(o && Array.isArray(o.m) && o.m.length===MISSIONS.length-1){ const i=MISSIONS.findIndex(m=>m.id==="mr"); if(i>=0) o.m.splice(i,0,null); } return o; }
function addResult(str){
  str=String(str).trim();
  if(!str.startsWith("KN1:")) throw new Error("Nav KIBERNET kods");
  const o=normM(JSON.parse(decodeURIComponent(escape(atob(str.slice(4))))));
  const d=iData(); const prev=d.players[o.i];
  const sig=x=>JSON.stringify([x.n,x.t,x.r,x.e,x.x,x.m,x.k,x.q,x.s]);
  if(!prev){ o._st="new"; }
  else if(sig(prev)===sig(o)){ o._st="dup"; return o; }
  else if(prev.ts>o.ts){ o._st="old"; return o; }
  else { o._st="update"; o._dx=o.x-prev.x; }
  d.players[o.i]=o; iSave(d); return o;
}
// kopīga apstrāde kamerai un manuālajai ievadei
const SCAN_PAUSE=3000; // ms starp skenēšanām
function handleScan(str){
  let o; try{ o=addResult(str); }catch(e){ SFX.wrong(); scanShow("err",{n:e.message}); return null; }
  const t=teamOf(o.t), who=`${esc(o.n)} · ${t.n}`;
  if(o._st==="new"){ vib(120); SFX.beep(); scanShow("new",o); toast("Noskenēts: "+o.n+" · "+o.x+" / "+xpMaxOf(o)+" XP"); }
  else if(o._st==="update"){ vib(120); SFX.beep(); scanShow("update",o); toast("Atjaunots: "+o.n+" · "+o.x+" XP"); }
  else if(o._st==="dup"){ vib([40,40,40]); scanShow("dup",o); toast("Jau noskenēts: "+o.n); }
  else { scanShow("old",o); toast("Vecāks rezultāts, ignorēts"); }
  const ls=$("#lastscans");
  if(ls){ const lab={new:["check","var(--li)","noskenēts"],update:["refresh","var(--cy)","atjaunots"],dup:["alert","var(--amb)","jau bija"],old:["alert","var(--amb)","vecāks, ignorēts"]}[o._st];
    ls.innerHTML=`<div class="small row" style="gap:6px;color:${lab[1]}">${ic(lab[0])} <b>${who}</b> · ${o.x} XP <span class="mut">(${lab[2]})</span></div>`+ls.innerHTML; }
  const cnt=$("#scancnt"); if(cnt) cnt.textContent=Object.keys(iData().players).length;
  return o;
}
function manualAdd(){
  const n=$("#mn").value.trim(), t=$("#mt").value, r=$("#mr").value, x=parseInt($("#mx").value,10);
  if(n.length<2){ toast("Ieraksti vārdu"); $("#mn").focus(); return; }
  if(!(x>=0)){ toast("Ieraksti XP"); $("#mx").focus(); return; }
  const id="man-"+norm(n).toLowerCase()+"-"+t;
  const o={v:1,i:id,n,t,r,e:[],x,m:MISSIONS.map(()=>-1),k:CODES.map(()=>0),q:[],s:[0,0,0],ts:Date.now(),man:1};
  const d=iData(); const prev=d.players[id];
  d.players[id]=o; iSave(d);
  vib(120); SFX.beep(); toast((prev?"Atjaunots: ":"Saglabāts: ")+n+" · "+x+" XP");
  const ls=$("#lastscans"); if(ls) ls.innerHTML=`<div class="small row" style="gap:6px;color:var(--li)">${ic("pen")} <b>${esc(n)} · ${teamOf(t).n}</b> · ${x} XP <span class="mut">(ar roku)</span></div>`+ls.innerHTML;
  const cnt=$("#scancnt"); if(cnt) cnt.textContent=Object.keys(iData().players).length;
  $("#mn").value=""; $("#mx").value=""; $("#mn").focus();
}
function scanShow(st,o){
  const el=$("#scanok"); if(!el) return;
  const t=o.t?teamOf(o.t):null;
  const m={new:["checkcircle","ok","Noskenēts!"],update:["refresh","up","Rezultāts atjaunots"],dup:["alert","dup","Jau noskenēts"],old:["alert","dup","Vecāks rezultāts"],err:["xcircle","err","Nav KIBERNET kods"]}[st];
  el.className="scanok on "+m[1];
  el.innerHTML=`${ic(m[0])}<b>${m[2]}</b>${o.n&&st!=="err"?`<div class="row" style="gap:8px;justify-content:center">${t?teamBadge(t,26):""}<span>${esc(o.n)}</span></div><div class="mono">${o.x} / ${xpMaxOf(o)} XP · ${pctOf(o.x,xpMaxOf(o))}%${st==="update"&&o._dx?` (${o._dx>0?"+":""}${o._dx})`:""}</div>`:""}${st==="dup"?`<small>Šis QR jau ir saglabāts, otrreiz neskaita</small>`:""}
    <div class="cd"><div>Nākamo varēs skenēt pēc <b id="cdn">${Math.ceil(SCAN_PAUSE/1000)}</b> s</div><div class="cdbar"><i id="cdb"></i></div></div>`;
  const end=Date.now()+SCAN_PAUSE; I.pause=end;
  clearInterval(I.cdT); clearTimeout(I.okT);
  I.cdT=setInterval(()=>{ const left=end-Date.now(); const n=$("#cdn"), b=$("#cdb");
    if(left<=0){ clearInterval(I.cdT);
      el.className="scanok on ready"; el.innerHTML=`${ic("scan")}<b>Gatavs!</b><small>Rādi nākamo QR</small>`;
      I.okT=setTimeout(()=>{ el.className="scanok"; },900); return; }
    if(n) n.textContent=Math.ceil(left/1000); if(b) b.style.width=(left/SCAN_PAUSE*100)+"%"; },100);
}
function playerUrl(){ return location.href.split("#")[0].split("?")[0].replace(/[^/]*$/,""); }
const REVEAL_S=20;
I.rev=I.rev||{};
function secret(key,val,cls){
  const open=I.rev[key]&&I.rev[key]>Date.now();
  return open ? `<span class="secret open ${cls||""}">${esc(val)}</span>`
              : `<button class="secret ${cls||""}" onclick="reveal('${key}')" title="Atklāt ar PIN">${ic("lock")}<span>••••</span><small>Rādīt</small></button>`;
}
function reveal(key){
  const d=document.createElement("div"); d.className="modal";
  d.innerHTML=`<div class="box card" style="max-width:340px;text-align:center"><div class="bigic">${ic("lock")}</div><h3 style="margin:12px 0 6px">Ievadi PIN, lai redzētu kodu</h3><p class="small mut">Kods būs redzams ${REVEAL_S} sekundes.</p>
    <input type="password" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" class="codein pinin" inputmode="numeric" maxlength="8" placeholder="····" id="rvpin"><div class="row" style="margin-top:12px"><button class="ghost sp" data-n>Atcelt</button><button class="sp" data-y>Rādīt</button></div></div>`;
  document.body.appendChild(d);
  const inp=d.querySelector("#rvpin"); setTimeout(()=>inp.focus(),50);
  const ok=()=>{ if(inp.value===CFG.instrPin){ I.rev[key]=Date.now()+REVEAL_S*1000; d.remove(); render(); setTimeout(()=>{ if(I.tab==="codes"&&!document.querySelector(".modal")) render(); }, REVEAL_S*1000+100); } else { toast("Nepareizs PIN"); inp.value=""; inp.classList.add("shake"); setTimeout(()=>inp.classList.remove("shake"),300); } };
  d.querySelector("[data-y]").onclick=ok; inp.onkeydown=e=>{ if(e.key==="Enter") ok(); };
  d.querySelector("[data-n]").onclick=()=>d.remove();
}
setInterval(()=>{ if(MODE!=="instr"||I.tab!=="codes") return; const el=document.getElementById("nextal"); if(!el) return;
  const nx=nextAlarm(), l=Math.max(0,Math.round((nx.at-Date.now())/1000));
  el.textContent=new Date(nx.at).toLocaleTimeString("lv-LV",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+" · pēc "+Math.floor(l/60)+":"+String(l%60).padStart(2,"0");
  if(l===0) setTimeout(render,1200);
  document.querySelectorAll(".secret.open").length && Object.keys(I.rev).forEach(k=>{ if(I.rev[k]<=Date.now()){ delete I.rev[k]; if(!document.querySelector(".modal")) render(); } });
},1000);
function qrBig(){
  const url=playerUrl(), d=document.createElement("div"); d.className="modal qrmodal";
  d.innerHTML=`<div class="box card"><div class="row"><span class="tag">${ic("link")} Pievienojies KIBERNET</span><span class="sp"></span><button class="ghost" style="padding:8px 12px" data-x aria-label="Aizvērt">✕</button></div>
    <div class="qrbig">${qrSvg(url,8)}</div><p class="mono" style="text-align:center;word-break:break-all;margin:10px 0 0;font-size:18px">${esc(url)}</p></div>`;
  document.body.appendChild(d);
  const close=()=>{ d.remove(); document.removeEventListener("keydown",esc_); };
  const esc_=e=>{ if(e.key==="Escape") close(); };
  d.onclick=e=>{ if(e.target===d||e.target.closest("[data-x]")) close(); };
  document.addEventListener("keydown",esc_);
}
function renderInstr(){
  app.classList.add("wide");
  if(!I.ok){
    app.innerHTML=`<div style="max-width:360px;margin:60px auto;text-align:center"><div class="bigic">${ic("shieldcheck")}</div><h1 style="margin:14px 0 4px">${logo()}</h1><span class="tag">Instruktora panelis</span><h2 style="margin:18px 0 10px">Ievadi PIN</h2>
      <input type="password" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" id="pin" class="codein pinin" inputmode="numeric" maxlength="4" placeholder="····" onkeydown="if(event.key==='Enter')pinGo()"><button class="full" style="margin-top:12px" onclick="pinGo()">Ieiet</button><div class="footer">${credit()}</div></div>`; return;
  }
  const tabs=[["codes","key","Kodi"],["scan","scan","Skenēt"],["board","trophy","Komandas"],["table","table","Rezultāti"],["plan","calendar","Plāns"]];
  let body="";
  if(I.tab==="codes"){
    const url=playerUrl();
    const nx=nextAlarm(), cu=curAlarm(), live=Date.now()-cu.at<=SIG_MAX*1000;
    const show=[...(live?[cu]:[]), nx];
    const hm=t=>new Date(t).toLocaleTimeString("lv-LV",{hour:"2-digit",minute:"2-digit"});
    const upcoming=[0,1,2,3,4].map(k=>{ const n=nx.n+k; return `<span class="tchip">${ic(ALARMS[alarmTypeIdx(n)].i)} ${hm(n*AL_MS)}</span>`; }).join("");
    const alVal=(a,t)=> a.g.k==="digits" ? sigCode(a.id,t.id) : a.g.k==="words" ? sigWords(a.id,t.id).join(" ") : a.g.opts[a.g.ok].split(":")[0];
    body=`<div class="ins-grid"><div>
      <div class="card"><div class="row" style="gap:8px"><span class="tag">${ic("lock")} Kodi ir aizklāti</span></div><p class="small mut" style="margin:8px 0 0">Katru kodu atklāj ar PIN uz ${REVEAL_S} sekundēm, tad tas atkal paslēpjas. Tā neviens to nenolasīs, garām ejot pie datora.</p></div>
      <div class="kgrid">${CODES.map(c=>{ const mi=MISSIONS.findIndex(m=>m.steps.some(s=>s.id===c.id)); return `<div class="card kcard"><div class="kh"><span class="tag">${c.id}</span>${mi>=0?`<span class="kwhen">${mi+1}. misija</span>`:""}</div><b class="kt">${c.n}</b><div class="kcode">${secret(c.id, codeFor(c.id))}</div><p class="kd">${c.d}</p></div>`; }).join("")}</div>
      <div class="card"><span class="tag">${ic("key")} Atslēgas vārdi (fināla operācija)</span>
        ${ROLES.map(r=>`<div class="row" style="margin-top:10px;gap:8px"><span class="hdic">${ic(r.i)}</span><span>#${r.no} ${r.n}</span><span class="sp"></span>${secret("W"+r.no, r.frag,"mono")}</div>`).join("")}
        <p class="small mut" style="margin-top:10px">Ja dalībnieks nav ieguvis atslēgu, viņa telefonā ir divas izvēles: <b>atkārtot lomas uzdevumus</b> (${CFG.keyRetries} reizi) vai <b>“No instruktora”</b>, kur tu ievadi PIN viņa telefonā un viņam tiek <b style="color:var(--red)">−${CFG.keyPenalty} XP</b>. Dod vārdu caur telefonu, lai sods tiek ieskaitīts. Šie vārdi te ir tikai ārkārtas gadījumam (piem., telefons izlādējies).</p></div>
      </div><div><div class="card" style="text-align:center"><span class="tag">${ic("link")} Pievienošanās saite</span><div class="joinrow"><button class="qrmini" onclick="qrBig()" title="Atvērt lielu QR">${qrSvg(url,5)}<span class="qrzoom">${ic("search")}</span></button><div class="joininfo"><p class="small mut" style="margin:0 0 6px">Jaunsargi noskenē QR vai atver saiti:</p><p class="mono small" style="word-break:break-all;margin:0 0 10px">${esc(url)}</p><button class="ghost" onclick="qrBig()">${ic("search")} Rādīt lielu QR</button></div></div></div>      <div class="card"><span class="tag">${ic("siren")} Trauksmes pēc pulksteņa</span>
        <p style="margin:10px 0 4px">Nākamā: <b id="nextal" class="mono" style="color:var(--amb)"></b> · ${ic(nx.g.i)} <b>${nx.g.title}</b></p>
        <p class="small mut" style="margin:0 0 8px">Ik ${CFG.alarmEvery} min visiem telefoniem vienlaikus (${Math.round(CFG.lessonMin/CFG.alarmEvery)} reizes ${CFG.lessonMin} min). Pilni punkti ${SIG_FULL} s, atvairīt var ${SIG_MAX} s.</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">${upcoming}</div>
        ${show.map(a=>`<div style="margin-top:14px"><div class="small"><b>${a===cu?"TAGAD aktīvā":"Nākamā"}:</b> ${a.g.title} <span class="mut mono">(${hm(a.at)})</span></div>
          <table class="sigt"><tr><th>Komanda</th><th>${a.g.k==="clues"?"Atbilde":a.g.k==="words"?"Vārdi #1→#4":"Kods #1→#4"}</th></tr>
          ${TEAMS.map(t=>`<tr><td><span class="row" style="gap:6px">${teamBadge(t,20)}${t.n}</span></td><td>${secret(a.id+":"+t.id, alVal(a,t),"mono")}</td></tr>`).join("")}</table></div>`).join("")}
        <p class="small mut" style="margin-top:10px">Atklāj tikai tad, ja komandā trūkst lomas vai kāds nevar redzēt savu daļu.</p>
      </div>
</div></div>`;
  } else if(I.tab==="scan"){
    body=`<div class="ins-grid"><div class="card"><span class="tag">${ic("camera")} Kamera</span><div class="vwrap" style="max-width:420px;margin-left:auto;margin-right:auto"><video id="vid" playsinline muted style="aspect-ratio:1/1;object-fit:cover"></video><div id="scanok" class="scanok"></div></div><canvas id="cv" hidden></canvas>
      <div class="row" style="margin-top:10px"><button class="sp" onclick="startScan()">${ic("play")} Sākt skenēt</button><button class="ghost" onclick="stopScan()">${ic("stop")} Apturēt</button></div>
      <p id="scanmsg" class="small mut">Skenē jaunsargu QR kodus pēc kārtas. Katrs QR tiek pieskaitīts tikai vienreiz; ja jaunsargs pēc tam turpina spēlēt, jauns QR atjauno rezultātu.</p><p class="small">Saglabāti dalībnieki: <b id="scancnt" class="pts">${Object.keys(iData().players).length}</b></p><div id="lastscans" style="margin-top:6px"></div></div>
      <div class="card"><span class="tag">${ic("help")} Ja QR neskenējas</span>
        <h3 style="margin:14px 0 4px;gap:8px" class="row"><span class="hdic" style="width:26px;height:26px;font:700 13px var(--m)">1</span> Ievadi ar roku <span class="badge role">vienkāršāk</span></h3>
        <p class="small mut" style="margin:0 0 10px">Jaunsargs atver <b>“Iesniegt rezultātus”</b> un parāda telefonu. Zem QR ir bloks <b>“Tavs rezultāts”</b>, piemēram:</p>
        <div class="resgrid sample"><div><span>Vārds</span><b>Anna K.</b></div><div><span>Komanda</span><b>Lūši</b></div><div><span>Loma</span><b>Analītiķis</b></div><div><span>XP</span><b class="pts">352</b></div></div>
        <p class="small mut" style="margin:10px 0 6px">Pārraksti tos šeit:</p>
        <div class="mform">
          <input id="mn" placeholder="Vārds, piem. Anna K." maxlength="24">
          <select id="mt">${TEAMS.map(t=>`<option value="${t.id}">${t.n}</option>`).join("")}</select>
          <select id="mr">${ROLES.map(r=>`<option value="${r.id}">${r.n}</option>`).join("")}</select>
          <input id="mx" type="number" inputmode="numeric" min="0" max="2000" placeholder="XP, piem. 352">
        </div>
        <button class="full" style="margin-top:8px" onclick="manualAdd()">${ic("check")} Saglabāt rezultātu</button>
        <h3 style="margin:22px 0 4px;gap:8px" class="row"><span class="hdic" style="width:26px;height:26px;font:700 13px var(--m)">2</span> Ielīmē teksta kodu</h3>
        <ol class="small" style="margin:0 0 8px;padding-left:20px"><li>Jaunsargs “Iesniegt rezultātus” ekrānā spiež <b>“Kopēt kodu”</b>.</li><li>Nosūta to tev (WhatsApp, e-pasts…).</li><li>Tu ielīmē to zemāk un spied <b>Pievienot</b>.</li></ol>
        <p class="small mut" style="margin:0 0 6px">Kods vienmēr sākas ar <b class="mono" style="color:var(--cy)">KN1:</b> un ir gara burtu virkne, piem.:<br><code class="mono" style="font-size:12px;color:var(--mut);word-break:break-all">KN1:eyJ2IjoxLCJpIjoiazd4MnBxIiwibiI6IkFubmEgSy4iLC…</code></p>
        <textarea id="manual" rows="3" placeholder="Ielīmē šeit: KN1:..." class="mono small"></textarea><button class="full" style="margin-top:8px" onclick="if(handleScan($('#manual').value))$('#manual').value=''">${ic("upload")} Pievienot</button>
      </div></div>`;
  } else if(I.tab==="board"){
    const P=Object.values(iData().players);
    const T=TEAMS.map(t=>{ const ps=P.filter(p=>p.t===t.id); return {t,ps,...teamAgg(ps), shield:ps.some(p=>p.k[2])}; }).filter(x=>x.ps.length);
    T.sort((a,b)=>b.avg-a.avg);
    body=`<div class="card" style="text-align:center"><span class="tag">${ic("trophy")} Komandu reitings</span><h1 style="margin:10px 0">Vairoga līderi</h1><p class="small mut">Sakārtots pēc vidējā XP uz dalībnieku. Procenti: cik no iespējamā XP iegūts (misijas + notikušās trauksmes). Atjaunojas, skenējot QR.</p></div>
      <div class="lb">${T.length?T.map((x,i)=>`<div class="lbrow" style="--c:${x.t.c}"><div>${medal(i)}</div>
        <div><div class="row" style="gap:10px">${teamBadge(x.t,30)}<b style="font-size:20px">${x.t.n}</b>${x.shield?`<span class="badge role" title="vairogs aktīvs">${ic("shieldcheck")}<span class="lbl"> vairogs aktīvs</span></span>`:""}</div>
        <div class="bar"><i style="width:${x.pct}%"></i></div><div class="small mut">${x.ps.length} dalībn. · kopā ${x.sum} no ${x.msum} XP</div></div>
        <div class="lbnum" style="text-align:right"><div class="bigcode" style="color:${x.t.c}">${x.pct}%</div><div class="small mut mono">${x.avg} / ${x.mavg} XP</div></div></div>`).join(""):`<p class="mut" style="text-align:center">Vēl nav noskenēts neviens rezultāts.</p>`}</div>`;
  } else if(I.tab==="table"){
    const P=Object.values(iData().players).sort((a,b)=>b.x-a.x);
    const avg = MISSIONS.map((m,i)=>{ const v=P.filter(p=>mOk(p,p.m[i])); if(!v.length) return null; const mx=missionMax(m); return Math.round(v.reduce((a,p)=>a+Math.min(1,p.m[i]/mx),0)/v.length*100); });
    body=`<div class="card"><span class="tag">${ic("activity")} Vājās vietas · vidēji % pa misijām</span>
      ${MISSIONS.map((m,i)=>`<div class="wrow"><span class="small row wl" style="gap:6px">${ic(m.i)} ${m.n}</span><div class="pctbar"><i style="width:${avg[i]||0}%;${avg[i]!==null&&avg[i]<60?"background:var(--amb)":""}"></i></div><b class="mono">${avg[i]===null?"–":avg[i]+"%"}</b></div>`).join("")}
      <p class="small mut" style="margin-top:10px">Kontroles J1/J2/J3 pareizi: ${[0,1,2].map(j=>{const v=P.filter(p=>p.q&&p.q.length>j);return v.length?Math.round(v.filter(p=>p.q[j]>=10).length/v.length*100)+"%":"–"}).join(" / ")}</p></div>
      <div class="pcards only-m">${P.length?P.map(p=>`<div class="pcard">
        <div class="row" style="gap:8px">${teamBadge(teamOf(p.t),26)}<b class="sp" style="font-size:17px">${esc(p.n)}${p.te?' <span class="badge">TESTS</span>':""}${p.man?' <span class="badge">AR ROKU</span>':""}</b><span class="pts" style="font-size:20px">${p.x}<span class="small mut"> / ${xpMaxOf(p)} XP · ${pctOf(p.x,xpMaxOf(p))}%</span></span></div>${keyBadges(p)}
        <div class="small mut row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${[p.r,...(p.e||[])].map(r=>`<span class="row" style="gap:4px">${ic(roleOf(r).i)} ${roleOf(r).n}</span>`).join(" + ")}</div>
        <div class="mchips">${p.m.map((v,i)=>`<span class="${!mOk(p,v)?"":v<0?"x":"d"}"><i>M${i+1}</i>${!mOk(p,v)?"·":v}<small class="mut">/${missionMaxR(MISSIONS[i],[p.r,...(p.e||[])])}</small></span>`).join("")}<span class="${p.s&&p.s[1]?(p.s[0]===p.s[1]?"s":"x"):""}"><i>Trauksmes</i>${p.s&&p.s[1]?p.s[0]+"/"+p.s[1]:"·"}</span>${CODES.map((c,i)=>`<span class="${p.k[i]?"d":""}"><i>${c.id}</i>${p.k[i]?"✓":"·"}</span>`).join("")}</div>
      </div>`).join(""):`<div class="card"><p class="mut" style="margin:0">Vēl nav noskenēts neviens rezultāts.</p></div>`}</div>
      <div class="card only-d" style="overflow:auto"><table><tr><th>Vārds</th><th>Komanda</th><th>Loma</th><th>XP</th>${MISSIONS.map((m,i)=>`<th>M${i+1}</th>`).join("")}<th>Trauksmes</th><th>Kodi</th></tr>
      ${P.map(p=>`<tr><td><b>${esc(p.n)}</b>${p.te?' <span class="badge">TESTS</span>':""}${p.man?' <span class="badge">AR ROKU</span>':""}</td><td><span class="row" style="gap:6px">${teamBadge(teamOf(p.t),20)}${teamOf(p.t).n}</span></td><td><span class="row" style="gap:6px">${ic(roleOf(p.r).i)} ${roleOf(p.r).n}${(p.e||[]).map(e=>` + ${ic(roleOf(e).i)}`).join("")}</span></td><td class="pts">${p.x}<span class="small mut"> / ${xpMaxOf(p)} · ${pctOf(p.x,xpMaxOf(p))}%</span>${keyBadges(p)}</td>${p.m.map((v,i)=>`<td class="mono">${!mOk(p,v)?"·":v}<span class="mut">/${missionMaxR(MISSIONS[i],[p.r,...(p.e||[])])}</span></td>`).join("")}<td class="mono">${p.s&&p.s[1]?p.s[0]+"/"+p.s[1]+` <span class="mut">(${p.s[2]} XP)</span>`:"·"}</td><td class="mono">${p.k.map(k=>k?"✓":"·").join("")}</td></tr>`).join("")}</table></div>
      <div class="row" style="margin:12px 0"><button class="ghost" onclick="exportCsv()">${ic("download")} CSV</button><span class="sp"></span><button class="red" onclick="ask('Dzēst visus noskenētos rezultātus?',{t:'Dzēst',cls:'red'},()=>{iSave({players:{}});render()})">${ic("trash")} Notīrīt</button></div>`;
  } else if(I.tab==="plan"){
    const notesById={m1:"Uzrauga, palīdz",m2:"Pieņem K1 ziņojumus. Pārbauda, vai komanda runā!",m3:"Uzrauga, vai komanda apmainās ar pierādījumiem",m4:"Var apvienot ar pārtraukumu",mr:"Katrs izspēlē skrējienu (pilnekrāns, telefons horizontāli). 2 mēģinājumi, ieskaita labāko",m5:"Katrs pilda savas lomas uzdevumu; divlomu dalībnieks abus",m6:"Pieņem K2 ziņojumus individuāli",m7:"Pieņem komandu K3 ziņojumus",m8:"Kontrole, atļauts lietot pierakstus"}, notes=MISSIONS.map(m=>notesById[m.id]||"");
    body=`<div class="card"><span class="tag">${ic("calendar")} 80 min plāns · H.4.1</span><p class="small mut" style="margin-top:8px">Misijas jaunsargi pilda savā tempā. Minūtes pie misijām ir telefona taimeris katrai misijai.</p>
      <table class="plan" style="margin-top:10px"><tr><th>Laiks</th><th>Posms</th><th>Instruktors</th></tr>
      <tr><td class="mono">0–5</td><td>Ievads, pievienošanās (QR uz projektora), komandas un lomas</td><td class="small">Sadala komandas pa 4–5, pārliecinās, ka katrā ir visas lomas</td></tr>
      ${MISSIONS.map((m,i)=>`<tr><td class="mono">${ic("clock")} ${m.min}${m.perRole?`+${m.perRole}`:""} min</td><td><span class="row" style="gap:8px">${ic(m.i)}<b>${m.n}</b></span><span class="small mut">${m.d}</span></td><td class="small">${notes[i]}</td></tr>`).join("")}
      <tr><td class="mono">ik ${CFG.alarmEvery} min</td><td><span class="row" style="gap:8px;color:var(--red)">${ic("siren")}<b>Pēkšņās trauksmes (${Math.round(CFG.lessonMin/CFG.alarmEvery)} reizes)</b></span><span class="small mut">Pēc pulksteņa visiem telefoniem vienlaikus: ${ALARMS.map(a=>a.title).join(", ")}</span></td><td class="small">Nākamās laiki un kodi cilnē “Kodi” (aizklāti ar PIN)</td></tr>
      <tr><td class="mono">78–80</td><td>QR skenēšana, komandu reitings uz projektora, kļūdu apskats</td><td class="small">Cilnes “Komandas” un “Rezultāti”</td></tr></table></div>`;
  }
  app.innerHTML=`<div class="ihead"><div class="ititle"><span class="tag">Instruktora panelis</span><h2>${logo()} · štābs</h2></div>
    <div class="iacts"><a class="ibtn" href="instrukcija.html" target="_blank" aria-label="Instrukcija">${ic("book")}<span class="lbl">Instrukcija</span></a><a class="ibtn pri" href="prezentacija.html" target="_blank" aria-label="Prezentācija">${ic("broadcast")}<span class="lbl">Prezentācija</span></a>${sndBtn()}<button class="ibtn" onclick="stopScan();I.ok=false;try{sessionStorage.removeItem('kn.instr')}catch(e){};render()" aria-label="Iziet">${ic("logout")}<span class="lbl">Iziet</span></button></div></div>
    <nav class="ins-tabs">${tabs.map(([k,i,n])=>`<button class="${I.tab===k?"sel":""}" onclick="stopScan();I.tab='${k}';render();window.scrollTo(0,0)">${ic(i)}<span>${n}</span></button>`).join("")}</nav>${body}<div class="footer">${credit()}</div>`;
}
function pinGo(){ if($("#pin").value===CFG.instrPin){ I.ok=true; try{sessionStorage.setItem("kn.instr","1")}catch(e){} render(); } else { toast("Nepareizs PIN"); } }
function exportCsv(){
  const P=Object.values(iData().players);
  const rows=[["Vārds","Komanda","Lomas","XP","Maks. XP","%","Sods par atslēgu","Atslēga no instruktora","Atkārtoja lomu",...MISSIONS.map((m,i)=>"M"+(i+1)),"Trauksmes atvairītas","Trauksmes kopā","Trauksmju XP","K1","K2","K3"]];
  P.forEach(p=>rows.push([p.n,teamOf(p.t).n,[p.r,...(p.e||[])].map(r=>roleOf(r).n).join(" + "),p.x,xpMaxOf(p),pctOf(p.x,xpMaxOf(p)),p.pn?-p.pn:"",(p.rk||[]).map(r=>roleOf(r).n).join(" + "),(p.rt||[]).map(r=>roleOf(r).n).join(" + "),...p.m.map(v=>!mOk(p,v)?"":v),...((p.s&&p.s.length===3)?p.s:["","",""]),...p.k]));
  const csv="﻿"+rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(";")).join("\n");
  try{ const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download="kibernet_"+today()+".csv"; a.click(); }catch(e){}
  const d=document.createElement("div"); d.className="modal"; d.innerHTML=`<div class="box card" style="max-width:640px;text-align:left"><b>CSV rezultāti</b><p class="small mut">Ja lejupielāde nesākās, nokopē un ielīmē Excel/Sheets.</p><textarea rows="10" class="mono small">${esc(csv.slice(1))}</textarea><div class="row" style="margin-top:10px"><button class="ghost sp" onclick="this.closest('.modal').remove()">Aizvērt</button><button class="sp" onclick="navigator.clipboard.writeText(this.closest('.box').querySelector('textarea').value).then(()=>toast('Nokopēts'),()=>{this.closest('.box').querySelector('textarea').select()})">${ic("copy")} Kopēt</button></div></div>`; document.body.appendChild(d);
}
async function startScan(){
  if(I.stream||I.starting) return;
  const v=$("#vid"), c=$("#cv"), msg=$("#scanmsg");
  I.starting=true;
  try{ I.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}); }
  catch(e){ I.starting=false; msg.textContent="Kamera nav pieejama ("+e.name+"). Izmanto manuālo ievadi."; return; }
  I.starting=false;

  v.srcObject=I.stream; await v.play(); const ctx=c.getContext("2d",{willReadFrequently:true}); let last="";
  const tick=()=>{ if(!I.stream) return;
    if(v.readyState===v.HAVE_ENOUGH_DATA){ c.width=v.videoWidth; c.height=v.videoHeight; ctx.drawImage(v,0,0); const img=ctx.getImageData(0,0,c.width,c.height);
      const r=jsQR(img.data,img.width,img.height,{inversionAttempts:"dontInvert"});
      if(!r && Date.now()>(I.pause||0)+1500) last="";
      if(r && r.data && r.data!==last && Date.now()>(I.pause||0)){ last=r.data; I.pause=Date.now()+SCAN_PAUSE; handleScan(r.data); } }
    requestAnimationFrame(tick); };
  tick(); msg.textContent="Skenē…";
}
function stopScan(){ if(I.stream){ I.stream.getTracks().forEach(t=>t.stop()); I.stream=null; } }

// ---------- TESTA API (izmanto tests.html) ----------
const KN = {
  state(){
    if(!S||!S.player) return null;
    const m=S.cur?curM():null;
    return {name:S.player.name, team:S.player.team, role:S.player.role, extra:S.player.extra||[], xp:xp(), rank:RANKS[rankIdx(xp())].n,
      cur: m?{id:m.id, n:m.n, idx:S.cur.idx, len:stepsFor(m).length, type:stepsFor(m)[S.cur.idx].type}:null,
      sig:(s=>({...s, active:sigActive().length}))(sigSummary()), done:MISSIONS.map(m=>S.done[m.id]?S.done[m.id].score:null), frags:Object.values(S.frags), codes:Object.keys(S.codes||{})};
  },
  _fill(correct){
    const m=curM(), st=stepsFor(m)[S.cur.idx]; const wrong=!correct;
    const other=(n,ok)=>{ for(let i=0;i<n;i++) if(!ok.includes(i)) return i; return 0; };
    switch(st.type){
      case "mc": A.sel = wrong ? [other(st.opts.length,st.ok)] : [...st.ok]; break;
      case "jig": A.ans={}; st.qs.forEach((q,qi)=>A.ans[qi]= wrong ? [other(q.opts.length,q.ok)] : [...q.ok]); break;
      case "news": A.v = wrong ? (st.v==="u"?"v":"u") : st.v; A.k = wrong ? (st.kind+1)%KINDS.length : st.kind; A.tools={o:1}; break;
      case "osint": A.ans={}; st.qs.forEach((q,i)=>A.ans[i]= wrong ? (q.ok+1)%q.opts.length : q.ok); break;
      case "toggles": A.tg=st.items.map(i=> wrong ? !i.want : i.want); break;
      case "bots": A.b={}; st.accs.forEach((a,i)=>A.b[i]= wrong ? !a.bot : a.bot); break;
      case "comments": A.c={}; st.items.forEach((it,i)=>A.c[i]= wrong ? ACTS.find(a=>!it.ok.includes(a.id)).id : it.ok[0]); break;
      case "build": A.ch=st.chips.map((c,i)=>(c.g!==wrong)?i:-1).filter(i=>i>=0).slice(0,st.need); break;
      case "code": A.code = wrong ? "0000" : codeFor(st.id); break;
      case "runner": A.runs=[{xp:correct?50:12,win:!!correct,coins:correct?11:2,lives:correct?3:0,dist:correct?100:40,hits:{spam:0,troll:correct?0:1,virus:0,hook:correct?0:2},jumped:{spam:6,troll:5,virus:4,hook:correct?3:1}}]; S.cur.runs=A.runs; break;
      case "final": A.w = ROLES.map(r=>r.frag.toLowerCase()); break;
    }
    if(st.type!=="code") rer(); else { const el=$("#code"); if(el) el.value=A.code; }
  },
  step(correct=true){
    if(!S||!S.player) return "nav dalībnieka";
    if(route.s==="result"||!S.cur){ const i=MISSIONS.findIndex((m,i)=>missionState(i)==="open"); if(i<0) { go("hub"); return "viss izpildīts"; } startMission(MISSIONS[i].id); return "sākta "+MISSIONS[i].id; }
    if(route.s!=="mission"){ go("mission"); }
    const st=stepsFor(curM())[S.cur.idx];
    if(A.checked){ nextStep(); return "tālāk"; }
    if(st.type==="brief"){ A.checked=true; nextStep(); return "brīfings"; }
    this._fill(correct);
    if(!checkStep()){ if(st.type==="code"){ doSkip(); } else if(st.type==="final"){ A.w=ROLES.map(r=>r.frag); checkStep(); } }
    return st.type+" "+A.got+"/"+A.max;
  },
  mission(correct=true){
    if(!S||!S.player) return;
    if(!S.cur){ const i=MISSIONS.findIndex((m,i)=>missionState(i)==="open"); if(i<0) return "viss izpildīts"; startMission(MISSIONS[i].id); }
    const id=S.cur.mid; let guard=0;
    const mix = correct==="mix";
    while(S.cur && S.cur.mid===id && guard++<40){ this.step(mix ? Math.random()>.35 : correct); }
    return id;
  },
  finIn(sec){ if(!S) return; S.fin=Date.now()-((CFG.endWipeMin||10)*60-sec)*1000; save(); return finLeft(); },
  jumpTo(n){ // atzīmē misijas pirms n kā izpildītas ar pilnu rezultātu
    if(!S||!S.player) return;
    S.cur=null;
    MISSIONS.forEach((m,i)=>{
      if(i<n){ const mul=1; const sts=stepsFor(m); const mx=sts.reduce((a,s)=>a+Math.round(stepMax(s)*mul),0);
        S.done[m.id]={score:mx,max:mx,steps:sts.map(s=>Math.round(stepMax(s)*mul))};
        if(m.special){ specialRoles().forEach(r=>{ S.frags[r.id]=r.frag; }); }
        m.steps.forEach(s=>{ if(s.type==="code") S.codes[s.id]=1; });
      } else { delete S.done[m.id]; if(m.special) S.frags={}; m.steps.forEach(s=>{ if(s.type==="code") delete S.codes[s.id]; }); }
    });
    save(); A={}; go("hub");
  },
  reset(){ try{localStorage.removeItem(KEY)}catch(e){} S=null; J={name:"",team:null,size:null,roles:[],step:0}; autoJoin(); render(); },
  payload(){ return S&&S.player ? payload() : null; },
  signal(t,id){ id=id||("T"+Date.now()); fireSignal(id,Date.now(),t||0); return "trauksme "+id; },
  solveSignal(id,correct=true){
    if(!S||!S.player) return; const act=sigActive(); const g=id?act.find(x=>x.id===id):act[0]; if(!g) return "nav aktīvas trauksmes";
    const d=document.querySelector(".modal.alarm"); SG.id=g.id;
    const v = g.k==="digits" ? (correct?sigCode(g.id,S.player.team):"0000") : g.k==="words" ? (correct?sigWords(g.id,S.player.team):["X","X","X","X"]) : (correct?g.ok:(g.ok+1)%g.opts.length);
    const r=submitSignal(g,d,v); return g.id+(r?" atrisināta":" nepareizi");
  }
};
window.KN = KN;
function autoJoin(){
  if(TEST && (!S||!S.player)){
    const role = ROLES.find(r=>r.id===QS.get("role")) ? QS.get("role") : ROLES[0].id;
    const team = TEAMS.find(t=>t.id===QS.get("team")) ? QS.get("team") : TEAMS[0].id;
    const extra=(QS.get("extra")||"").split(",").filter(x=>ROLES.find(r=>r.id===x)&&x!==role);
    S = newPlayer(QS.get("name")||("Tests "+roleOf(role).n), team, role, extra); save();
  }
}

// ---------- BOOT ----------
if(MODE==="instr"){ try{ I.ok = sessionStorage.getItem("kn.instr")==="1"; }catch(e){} render(); }
else if(MODE==="player"){
  if(S && S.fin && finLeft()<=0){ try{localStorage.removeItem(KEY)}catch(e){} S=null; setTimeout(()=>{ if(!TEST){ const d=document.createElement('div'); d.className='modal'; d.innerHTML=`<div class="box card" style="max-width:360px;text-align:center"><div class="bigic">${ic('flag')}</div><h2 style="margin:12px 0 6px">Spēle beigusies</h2><p class="mut">Iepriekšējā spēle ir beigusies, ierīce notīrīta. Pieslēdzies no jauna!</p><button class="full" style="margin-top:12px" onclick="this.closest('.modal').remove()">Pieslēgties</button></div>`; document.body.appendChild(d);} },300); }
  autoJoin();
  setInterval(finTick,1000);
  if(S && S.player) route={s:"hub"};
  if(TEST && S && S.player && QS.get("go")){ const gi=MISSIONS.findIndex(m=>m.id===QS.get("go")); if(gi>=0 && !S.done[MISSIONS[gi].id]){ KN.jumpTo(gi); setTimeout(()=>startMission(MISSIONS[gi].id),50); } }
  render();
  setTimeout(checkSignals,800);
  setInterval(()=>{ if(route.s==="hub"){ const t=document.querySelector(".timer"); if(t&&S) t.innerHTML=ic("clock")+" "+Math.floor((Date.now()-S.start)/60000)+" / "+CFG.lessonMin+" min"; } },30000);
}
