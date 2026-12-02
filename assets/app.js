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
    case "news": return 17;
    case "osint": return st.qs.length*st.pts;
    case "toggles": return st.items.length*st.pts;
    case "bots": return st.accs.length*st.pts;
    case "comments": return st.items.length*st.pts;
    case "build": return st.need*st.pts;
    case "code": case "final": return st.pts;
    default: return 0;
  }
}
function missionMax(m){ return m.steps.reduce((a,s)=>a+stepMax(s),0); }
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
function logo(size){ return `<span style="font-weight:700;letter-spacing:-.01em${size?`;font-size:${size}px`:""}">KIBER<span style="color:var(--cy)">NET</span></span>`; }

// ---------- STATE ----------
let S = store(KEY) || null;
function save(){ store(KEY,S); }
function xp(){ let x=0; if(S) for(const k in (S.done||{})) x+=S.done[k].score; return x; }
function rankIdx(x){ let i=0; RANKS.forEach((r,j)=>{ if(x>=r.xp) i=j; }); return i; }

// ---------- AVATAR ----------
function avatarSVG(level, size){
  const lv = "l"+(level+1);
  return `<svg class="avatar ${lv}" viewBox="0 0 200 220" ${size?`style="width:${size}px;height:${Math.round(size*1.1)}px"`:""} aria-label="Sargs">
  <defs>
    <radialGradient id="ag" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="currentColor" stop-opacity=".45"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
    <linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3b63"/><stop offset="1" stop-color="#121c33"/></linearGradient>
  </defs>
  <g class="p v5"><circle class="aura" cx="100" cy="115" r="98" fill="url(#ag)"/></g>
  <g class="p v5"><path d="M58 112 Q40 170 52 208 L148 208 Q160 170 142 112 Z" fill="currentColor" opacity=".35"/></g>
  <rect x="62" y="110" width="76" height="80" rx="22" fill="url(#bg1)" stroke="currentColor" stroke-width="2.5"/>
  <rect x="80" y="188" width="14" height="22" rx="5" fill="#1a2744" stroke="currentColor" stroke-width="2"/>
  <rect x="106" y="188" width="14" height="22" rx="5" fill="#1a2744" stroke="currentColor" stroke-width="2"/>
  <rect x="46" y="118" width="16" height="50" rx="8" fill="#1a2744" stroke="currentColor" stroke-width="2"/>
  <rect x="138" y="118" width="16" height="50" rx="8" fill="#1a2744" stroke="currentColor" stroke-width="2"/>
  <rect x="58" y="40" width="84" height="70" rx="26" fill="url(#bg1)" stroke="currentColor" stroke-width="2.5"/>
  <circle cx="84" cy="76" r="7" fill="currentColor" class="blink"/><circle cx="116" cy="76" r="7" fill="currentColor" class="blink"/>
  <path d="M88 94 Q100 101 112 94" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g class="p v2"><rect x="64" y="64" width="72" height="24" rx="12" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="2"/><rect x="70" y="70" width="22" height="4" rx="2" fill="#fff" opacity=".7"/></g>
  <g class="p v3"><line x1="100" y1="40" x2="100" y2="18" stroke="currentColor" stroke-width="3"/><circle cx="100" cy="14" r="6" fill="#b6ff3b" class="blink"/>
    <path d="M100 126 L118 132 L116 152 Q100 164 100 164 Q100 164 84 152 L82 132 Z" fill="currentColor" opacity=".9"/><path d="M93 145 l5 5 l10 -11" stroke="#071006" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>
  <g class="p v4"><path d="M44 120 Q54 104 72 110 L66 128 Z" fill="currentColor"/><path d="M156 120 Q146 104 128 110 L134 128 Z" fill="currentColor"/>
    <path d="M160 138 L186 146 L183 176 Q172 192 160 196 Q148 192 137 176 L134 146 Z" fill="#0f1a30" stroke="#b6ff3b" stroke-width="3"/><path d="M160 152 v30 M148 166 h24" stroke="#b6ff3b" stroke-width="3"/></g>
  <g class="p v6"><g class="orbit"><circle cx="100" cy="0" r="5" fill="#b6ff3b"/><circle cx="170" cy="70" r="4" fill="currentColor"/><circle cx="30" cy="70" r="4" fill="#fff"/><circle cx="100" cy="140" r="3" fill="#b6ff3b" opacity=".6"/></g>
    <path d="M76 40 L84 24 L92 36 L100 20 L108 36 L116 24 L124 40 Z" fill="#ffd23f"/></g>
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
  return renderHub();
}

// ---------- JOIN ----------
let J = {name:"", team:null, role:null, step:0};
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
    <p class="footer">CADET.LV · KIBERNET</p>`;
  } else if(J.step===1){
    app.innerHTML = `
    <span class="tag">Solis 2/3</span><h2 style="margin:10px 0">Izvēlies savu komandu</h2>
    <p class="mut small">Instruktors pateiks, kurā komandā tu esi.</p>
    <div class="teamsel">${TEAMS.map(t=>`<button style="--c:${t.c}" class="${J.team===t.id?"sel":""}" onclick="J.team='${t.id}';render()">${teamBadge(t,44)}${t.n}</button>`).join("")}</div>
    <div class="bottom"><div class="in row"><button class="ghost" onclick="J.step=0;render()">${ic("left")}</button><button class="full sp" ${J.team?"":"disabled"} onclick="J.step=2;render()">Turpināt ${ic("right")}</button></div></div>`;
  } else {
    app.innerHTML = `
    <span class="tag">Solis 3/3</span><h2 style="margin:10px 0">Tava loma komandā</h2>
    <p class="mut small">Sadaliet lomas komandā tā, lai katra būtu vismaz vienam. Katra loma iegūst <b>atslēgas vārdu</b>, kas vajadzīgs fināla operācijai, un +25% XP savā speciālajā misijā.</p>
    <div class="rolesel">${ROLES.map(r=>`<button class="${J.role===r.id?"sel":""}" onclick="J.role='${r.id}';render()"><span class="e">${ic(r.i)}</span><span><b>${r.n}</b><br><span class="small mut">${r.d}</span></span></button>`).join("")}</div>
    <div class="bottom"><div class="in row"><button class="ghost" onclick="J.step=1;render()">${ic("left")}</button><button class="full sp li" ${J.role?"":"disabled"} onclick="joinDone()">Sākt operāciju ${ic("rocket")}</button></div></div>`;
  }
}
function joinNext(){ const v=$("#nm").value.trim(); if(v.length<2){ $("#nm").classList.add("shake"); setTimeout(()=>$("#nm").classList.remove("shake"),300); return; } J.name=v; J.step=1; render(); }
function newPlayer(name,team,role){ return {player:{id:Math.random().toString(36).slice(2,8), name, team, role}, done:{}, frags:{}, codes:{}, cur:null, start:Date.now()}; }
function joinDone(){ S=newPlayer(J.name,J.team,J.role); save(); go("hub"); }

// ---------- HUB ----------
function hud(){
  const x=xp(), ri=rankIdx(x), r=RANKS[ri], nx=RANKS[ri+1];
  const pct = nx ? Math.round((x-r.xp)/(nx.xp-r.xp)*100) : 100;
  const t=teamOf(S.player.team);
  return `<div class="hud"><div class="av">${avatarSVG(ri,36)}</div>
    <div class="sp"><div class="row small" style="gap:6px"><b>${esc(S.player.name)}</b>${teamBadge(t,18)}<span class="mut">${t.n}</span><span class="sp"></span><span class="pts">${x} XP</span></div>
    <div class="xpbar" style="margin-top:5px"><i style="width:${pct}%"></i></div></div></div>`;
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
    <div class="row"><span class="badge role">${ic(ro.i)} ${ro.n}</span><span class="sp"></span><span class="timer">${ic("clock")} ${el} / ${CFG.lessonMin} min</span></div>
    <div class="avwrap">${avatarSVG(ri)}</div>
    <div class="rank">${r.n}</div>
    <div class="small mut" style="margin-top:4px">${nx?`Līdz <b style="color:var(--tx)">${nx.n}</b>: ${nx.xp-x} XP · atbloķēs: ${nx.u}`:"Maksimālais līmenis sasniegts!"}</div>
  </div>
  ${Object.keys(S.frags).length?`<div class="card"><div class="row"><span class="tag">${ic("key")} Tava atslēga</span><span class="sp"></span><span class="small mut">pastāsti komandai!</span></div>
    ${Object.entries(S.frags).map(([k,v])=>`<div class="frag" style="margin-top:10px">#${roleOf(k).no} ${v}</div>`).join("")}</div>`:""}
  <h3 style="margin:20px 0 6px">Misijas</h3>
  ${MISSIONS.map((m,i)=>{
    const st=missionState(i), d=S.done[m.id], cur=S.cur&&S.cur.mid===m.id;
    const spec = m.role===S.player.role;
    return `<div class="mis ${st} ${st==="open"?"now":""}" onclick="${st==="open"?`startMission('${m.id}')`:""}">
      <div class="ic">${ic(st==="lock"?"lock":st==="done"?"check":m.i)}</div>
      <div class="sp"><div class="t">${i+1}. ${m.n}</div><div class="s">${m.d}</div>
        <div class="row wrap" style="margin-top:6px;gap:6px">
          <span class="badge">${m.at}.–${m.at+m.min}. min</span>
          ${spec?`<span class="badge role">${ic(ro.i)} specialitāte +25%</span>`:""}
          ${m.team?`<span class="badge role">${ic("users")} komandas</span>`:""}
          ${cur?`<span class="badge">turpināt…</span>`:""}
        </div></div>
      <div class="pts">${d?`${d.score}<span class="mut small">/${d.max}</span>`:""}</div>
    </div>`;}).join("")}
  <div class="bottom"><div class="in"><button class="full ${allDone?"li":"ghost"}" onclick="go('submit')">${ic("upload")} ${allDone?"Iesniegt rezultātus instruktoram":"Parādīt starprezultātu (QR)"}</button></div></div>
  <p class="footer">CADET.LV · KIBERNET<br><span onclick="resetMe()" style="text-decoration:underline;cursor:pointer">sākt no jauna šajā ierīcē</span></p>`;
}
function resetMe(){ ask("Dzēst visus šīs ierīces rezultātus un sākt no jauna?",{t:"Dzēst",cls:"red"},()=>{ try{localStorage.removeItem(KEY)}catch(e){} S=null; J={name:"",team:null,role:null,step:0}; go("start"); }); }

// ---------- MISSION ENGINE ----------
let A = {};
function startMission(id){ if(!S.cur || S.cur.mid!==id) S.cur={mid:id, idx:0, res:[]}; save(); A={}; go("mission"); }
function curM(){ return MISSIONS.find(m=>m.id===S.cur.mid); }
function renderMission(){
  const m=curM(), st=m.steps[S.cur.idx];
  const dots = m.steps.map((_,i)=>`<i class="${i<S.cur.idx?"done":i===S.cur.idx?"on":""}"></i>`).join("");
  app.innerHTML = hud() + `
    <div class="row"><button class="ghost" style="padding:8px 12px" onclick="go('hub')" aria-label="Atpakaļ">${ic("left")}</button><span class="hdic">${ic(m.i)}</span><div class="sp"><div class="small mut mono">MISIJA ${MISSIONS.indexOf(m)+1}</div><b>${m.n}</b></div></div>
    <div class="step-dots">${dots}</div>
    <div id="step">${renderStep(st)}</div>
    <div class="bottom"><div class="in" id="bbar">${bottomBtn(st)}</div></div>`;
}
function bottomBtn(st){
  if(A.checked) return `<button class="full li" onclick="nextStep()">Tālāk ${ic("right")}</button>`;
  if(st.type==="brief") return `<button class="full" onclick="A.checked=true;A.got=0;nextStep()">Sapratu ${ic("right")}</button>`;
  if(st.type==="code") return `<div class="row"><button class="ghost" onclick="skipCode()">Izlaist (0 XP)</button><button class="sp" onclick="checkStep()">Apstiprināt kodu</button></div>`;
  return `<button class="full" onclick="checkStep()">Pārbaudīt ${ic("check")}</button>`;
}
function rer(){ const m=curM(); $("#step").innerHTML=renderStep(m.steps[S.cur.idx]); $("#bbar").innerHTML=bottomBtn(m.steps[S.cur.idx]); }
function specMul(){ const m=curM(); return m.role && m.role===S.player.role ? 1.25 : 1; }
function fb(ok, html, got, max){
  return `<div class="fb ${ok?"ok":"no"}"><div class="row"><b class="row" style="gap:6px">${ic(ok?"checkcircle":"alert")} ${ok?"Pareizi!":"Ne gluži"}</b><span class="sp"></span><span class="pts">+${got}${max?` / ${max}`:""} XP</span></div><div style="margin-top:4px">${html}</div></div>`;
}
function chatHtml(c){
  return `<div class="chat"><div class="small mut mono row" style="gap:6px">${ic("messages")} ${c.title}</div>
    ${c.msgs.map(([w,t])=>`<div class="row" style="align-items:flex-end;gap:8px">${pfp("",w,28)}<div class="bub"><b>${w}</b>${t}</div></div>`).join("")}</div>`;
}

function renderStep(st){
  switch(st.type){
  case "brief": return `<div class="card glow"><span class="tag">${ic("broadcast")} Brīfings</span><h2 style="margin:10px 0">${st.title}</h2>${st.html}</div>`;
  case "mc": {
    A.sel = A.sel || [];
    return `${st.chat?chatHtml(st.chat):""}<div class="card"><h3 style="font-weight:600">${st.q}</h3>
      ${st.opts.map((o,i)=>{
        let c = A.sel.includes(i)?"sel":"";
        if(A.checked){ c = st.ok.includes(i)?"good":(A.sel.includes(i)?"bad":""); }
        return `<button class="choice row ${c}" style="gap:10px" onclick="pickMc(${i},${!!st.multi})">${st.multi?ic(A.sel.includes(i)?"checksquare":"square"):""}<span class="sp">${o}</span></button>`;}).join("")}
      ${A.checked?fb(A.got>=A.max*0.99, st.ex||"", A.got, A.max):""}</div>`;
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
      <div class="tools">${Object.keys(tl).map(k=>`<button class="${A.tools[k]?"used":""}" onclick="A.tools.${k}=1;rer()">${ic(tl[k][0])} ${tl[k][1]}</button>`).join("")}</div>
      ${Object.keys(tl).filter(k=>A.tools[k]).map(k=>`<div class="reveal"><b>${tl[k][1]}</b> ${st.tools[k]}</div>`).join("")}
    </div>
    <div class="card"><label style="margin-top:0">Tavs vērtējums</label>
      <div class="grid2" style="grid-template-columns:1fr 1fr 1fr">${V.map(([k,i,n])=>{
        let c=A.v===k?"sel":""; if(A.checked){c= st.v===k?"good":(A.v===k?"bad":"");}
        return `<button class="choice ${c}" style="margin:0;padding:12px 4px;font-size:14px" onclick="if(!A.checked){A.v='${k}';rer()}"><span class="verd">${ic(i)}${n}</span></button>`;}).join("")}</div>
      <label>Ziņas tips</label>
      <div class="chips">${KINDS.map((k,i)=>{ let c=A.k===i?"sel":""; if(A.checked){c= st.kind===i?"good":(A.k===i?"bad":"");}
        return `<button class="chip ${c}" onclick="if(!A.checked){A.k=${i};rer()}">${k}</button>`;}).join("")}</div>
      ${A.checked?fb(A.v===st.v && A.k===st.kind, st.ex, A.got, A.max):""}
    </div>`;
  }
  case "osint": {
    A.ans=A.ans||{};
    return `<div class="post"><div class="hd">${pfp("",st.prof.n,54)}<div><div class="nm" style="font-size:18px">${st.prof.n}</div><div class="meta row" style="gap:4px">${st.prof.h} · ${ic("globe")} publisks profils</div><div class="small">${st.prof.bio}</div></div></div></div>
      ${st.feed.map(p=>`<div class="post"><div class="row">${pfp(p.i)}<div class="sp">${p.t}</div></div><div class="meta" style="text-align:right">${p.m} · publisks</div></div>`).join("")}
      <h3 style="margin:18px 0 4px" class="row">${ic("radar")} Izlūka ziņojums</h3>
      ${st.qs.map((q,qi)=>`<div class="card"><b>${qi+1}. ${q.q}</b>
        ${q.opts.map((o,i)=>{ let c=A.ans[qi]===i?"sel":""; if(A.checked){c=q.ok===i?"good":(A.ans[qi]===i?"bad":"");}
        return `<button class="choice ${c}" onclick="if(!A.checked){A.ans[${qi}]=${i};rer()}">${o}</button>`;}).join("")}</div>`).join("")}
      ${A.checked?fb(A.got>=A.max*0.99,"Viens ieraksts šķiet nevainīgs, bet kopā tie atklāj skolu, adresi, paroles minējumu un laiku, kad māja ir tukša. <b>Pirms publicē, padomā, ko tas pasaka svešiniekam.</b>",A.got,A.max):""}`;
  }
  case "toggles": {
    if(!A.tg) A.tg = st.start.slice();
    return `<div class="card"><span class="tag">${ic("sliders")} Privātuma iestatījumi</span><h3 style="margin:10px 0 4px">${st.title}</h3><p class="mut small">${st.intro}</p>
      ${st.items.map((it,i)=>`<div class="tog"><div class="sp"><div>${it.t}</div>${A.checked?`<div class="small" style="color:${A.tg[i]===it.want?"var(--li)":"var(--amb)"}">${A.tg[i]===it.want?"Pareizi:":(it.want?"Jāieslēdz:":"Jāizslēdz:")} ${it.why}</div>`:""}</div>
        <button class="sw ${A.tg[i]?"on":""}" onclick="if(!A.checked){A.tg[${i}]=!A.tg[${i}];rer()}" aria-label="pārslēgt"></button></div>`).join("")}
      ${A.checked?fb(A.got>=A.max*0.99,"Labi iestatījumi ir tavs pirmais vairogs.",A.got,A.max):""}</div>`;
  }
  case "bots": {
    A.b=A.b||{};
    return `<div class="card"><span class="tag">${ic("bot")} Botu medības</span><h3 style="margin:10px 0 4px">${st.title}</h3><p class="mut small">${st.intro}</p></div>
      ${st.accs.map((a,i)=>{ let c=A.b[i]?"sel":""; if(A.checked){ c+= (!!A.b[i]===a.bot)?" good":" bad"; }
        return `<div class="acc ${c}" onclick="if(!A.checked){A.b[${i}]=!A.b[${i}];rer()}">
          ${pfp(a.pfp,a.n,46)}
          <div><div class="row"><b>${a.n}</b><span class="sp"></span>${A.b[i]?`<span class="badge row" style="gap:4px;color:var(--red);border-color:var(--red)">${ic("bot")} BOTS?</span>`:""}</div>
          <div class="kv">${a.c} · ${a.p}<br>${a.f}</div><div class="small" style="margin-top:4px">${a.s}</div>
          ${A.checked?`<div class="small row" style="margin-top:6px;gap:6px;align-items:flex-start;color:${a.bot?"var(--red)":"var(--li)"}">${ic(a.bot?"bot":"user")}<span>${a.bot?"Bots/viltus:":"Īsts:"} ${a.why}</span></div>`:""}</div></div>`;}).join("")}
      ${A.checked?fb(A.got>=A.max*0.99,"Botu pazīmes: jauns konts, nereāla aktivitāte, nav īstas bildes, cipari vārdā, viens un tas pats teksts, raksta svešiniekiem.",A.got,A.max):""}`;
  }
  case "comments": {
    A.c=A.c||{};
    return `<div class="post"><div class="hd">${pfp(st.post.pfp,st.post.src)}<div><div class="nm">${st.post.src}</div><div class="meta">ziņa</div></div></div><div class="head">${st.post.head}</div></div>
      <p class="mut small">Tu esi moderators. Katram komentāram izvēlies, ko darīt.</p>
      ${st.items.map((it,i)=>`<div class="card" style="padding:12px">
        <div class="row" style="align-items:flex-start">${pfp("",it.who)}<div class="sp"><b class="small">${it.who}</b><div>${esc(it.t)}</div></div></div>
        <div class="acts">${ACTS.map(a=>{ let c=A.c[i]===a.id?"sel":""; if(A.checked){ if(it.ok.includes(a.id)) c="good"; else if(A.c[i]===a.id) c="bad"; }
          return `<button class="${c}" onclick="if(!A.checked){A.c[${i}]='${a.id}';rer()}">${ic(a.i)}${a.n}</button>`;}).join("")}</div>
        ${A.checked?`<div class="small" style="margin-top:6px;color:${it.ok.includes(A.c[i])?"var(--li)":"var(--amb)"}">${it.ex}</div>`:""}
      </div>`).join("")}
      ${A.checked?fb(A.got>=A.max*0.99,"Moderatora likums: pozitīvo atstāj, uz jautājumiem atbildi, krāpniecību un aizvainojumus ziņo, provokācijās neiesaisties.",A.got,A.max):""}`;
  }
  case "build": {
    A.ch=A.ch||[];
    const txt = A.ch.map(i=>st.chips[i].t).join(" ");
    return `<div class="card"><span class="tag">${ic("pen")} Komentārs</span><h3 style="margin:10px 0 4px">${st.title}</h3><p class="mut small">${st.intro}</p>
      <div class="post" style="min-height:70px"><div class="row">${pfp("",S.player.name)}<div class="sp"><b class="small">${esc(S.player.name)}</b><div>${txt?esc(txt):'<span class="mut">tavs komentārs parādīsies šeit…</span>'}</div></div></div></div>
      <div class="chips">${st.chips.map((c,i)=>{ let k=A.ch.includes(i)?"sel":""; if(A.checked){ k = c.g?(A.ch.includes(i)?"good":""):(A.ch.includes(i)?"bad":""); }
        return `<button class="chip ${k}" onclick="pickChip(${i},${st.need})">${c.t}</button>`;}).join("")}</div>
      ${A.checked?fb(A.got>=A.max*0.99,"Labs komentārs ir pieklājīgs, konkrēts un neaizskar citus. Neatzīmē cilvēkus, lai par viņiem ņirgātos!",A.got,A.max):""}</div>`;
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
    const my = S.frags[S.player.role];
    const r = roleOf(S.player.role);
    return `<div class="card glow" style="text-align:center"><span class="tag">${ic("users")} Komandas operācija</span>
      <div class="bigic" style="margin-top:12px">${ic("shieldcheck")}</div>
      <h2 style="margin:10px 0">Aktivizējiet VAIROGU</h2>
      <p class="mut">Katra loma savā speciālajā misijā ieguva <b>atslēgas vārdu</b>. Sanāciet kopā un salieciet visus 4 vārdus pareizā secībā (#1 → #4).</p>
      ${my?`<div class="frag">#${r.no} ${my}</div><p class="small mut">Tava atslēga, nosauc to komandai!</p>`:`<p class="small" style="color:var(--amb)">Tu vēl neesi ieguvis savu atslēgu (${r.n}, ${r.no}. atslēga). Pajautā komandas biedram ar to pašu lomu vai instruktoram.</p>`}
    </div>
    <div class="card">${ROLES.map((ro,i)=>`<label class="row" style="gap:6px">#${ro.no} · ${ic(ro.i)} ${ro.n}</label><input class="mono" style="letter-spacing:.1em;text-transform:uppercase" ${A.checked?"disabled":""} value="${esc(A.w[i])}" oninput="A.w[${i}]=this.value" placeholder="atslēgas vārds">`).join("")}
      ${A.checked?fb(A.got>0, A.got>0?"VAIROGS AKTIVIZĒTS! Devīze: <b>PĀRBAUDI · SARGĀ · ATMASKO · CIENI</b>":"Vārdi nesakrīt. Pārbaudiet secību un rakstību!", A.got, A.max):""}
    </div>`;
  }
  }
  return "";
}
function pickMc(i,multi){ if(A.checked) return; A.sel=A.sel||[]; if(multi){ A.sel = A.sel.includes(i)?A.sel.filter(x=>x!==i):[...A.sel,i]; } else A.sel=[i]; rer(); }
function pickChip(i,need){ if(A.checked) return; A.ch=A.ch||[]; if(A.ch.includes(i)) A.ch=A.ch.filter(x=>x!==i); else if(A.ch.length<need) A.ch=[...A.ch,i]; else { toast("Var izvēlēties tikai "+need); } rer(); }

function checkStep(){
  const m=curM(), st=m.steps[S.cur.idx], mul=specMul();
  let got=0, max=stepMax(st);
  switch(st.type){
    case "mc": {
      if(!A.sel||!A.sel.length){ toast("Izvēlies atbildi"); return false; }
      if(st.multi){ const n=st.opts.length; let right=0; for(let i=0;i<n;i++){ if(st.ok.includes(i)===A.sel.includes(i)) right++; } got=Math.round(max*Math.max(0,(right-(n-right))/n)); }
      else got = st.ok.includes(A.sel[0])?max:0;
      break; }
    case "news": {
      if(!A.v||A.k===undefined){ toast("Izvēlies vērtējumu un tipu"); return false; }
      got = (A.v===st.v?10:0)+(A.k===st.kind?5:0)+(Object.keys(A.tools||{}).length?2:0);
      break; }
    case "osint": {
      if(Object.keys(A.ans).length<st.qs.length){ toast("Atbildi uz visiem jautājumiem"); return false; }
      st.qs.forEach((q,i)=>{ if(A.ans[i]===q.ok) got+=st.pts; }); break; }
    case "toggles": st.items.forEach((it,i)=>{ if(A.tg[i]===it.want) got+=st.pts; }); break;
    case "bots": st.accs.forEach((a,i)=>{ if(!!A.b[i]===a.bot) got+=st.pts; }); break;
    case "comments": {
      if(Object.keys(A.c).length<st.items.length){ toast("Izlem par visiem komentāriem"); return false; }
      st.items.forEach((it,i)=>{ if(it.ok.includes(A.c[i])) got+=st.pts; }); break; }
    case "build": {
      if((A.ch||[]).length<st.need){ toast("Izvēlies "+st.need+" frāzes"); return false; }
      let g=0; A.ch.forEach(i=>{ g+= st.chips[i].g?1:-1; }); got=Math.max(0,g)*st.pts; break; }
    case "code": {
      const v=(($("#code")||{}).value||A.code||"").trim(); A.code=v;
      if(v!==codeFor(st.id)){ const el=$("#code"); if(el){ el.classList.add("shake"); setTimeout(()=>el.classList.remove("shake"),300); } vib([60,40,60]); toast("Nepareizs kods"); return false; }
      got=max; S.codes=S.codes||{}; S.codes[st.id]=1; vib(80); break; }
    case "final": {
      const target = ROLES.map(r=>norm(r.frag)).join("|");
      const entered = A.w.map(norm).join("|");
      if(entered!==target){ toast("Atslēgas nesakrīt"); vib([60,40,60]); document.querySelectorAll("#step input").forEach(e=>{e.classList.add("shake");setTimeout(()=>e.classList.remove("shake"),300)}); return false; }
      got=max; vib([80,50,160]); break; }
  }
  got = Math.round(got*mul); max=Math.round(max*mul);
  A.checked=true; A.got=got; A.max=max;
  S.cur.res[S.cur.idx]=[got,max]; save();
  rer();
  if(got>0) toast("+"+got+" XP"+(mul>1?" · specialitāte":""));
  return true;
}
function skipCode(){ ask("Izlaist? Tu nesaņemsi XP par šo uzdevumu.",{t:"Izlaist"},doSkip); }
function doSkip(){ const m=curM(), st=m.steps[S.cur.idx]; A.checked=true; A.got=0; A.max=Math.round(stepMax(st)*specMul()); S.cur.res[S.cur.idx]=[0,A.max]; save(); rer(); }
function nextStep(){
  const m=curM();
  if(m.steps[S.cur.idx].type==="brief") S.cur.res[S.cur.idx]=[0,0];
  S.cur.idx++; A={};
  if(S.cur.idx>=m.steps.length){ finishMission(); return; }
  save(); renderMission(); window.scrollTo(0,0);
}
function finishMission(){
  const m=curM(); const before=rankIdx(xp());
  const score=S.cur.res.reduce((a,r)=>a+(r?r[0]:0),0), max=S.cur.res.reduce((a,r)=>a+(r?r[1]:0),0);
  S.done[m.id]={score,max,steps:S.cur.res.map(r=>r?r[0]:0)};
  let newFrag=null;
  if(m.role && m.role===S.player.role && score>=max*0.5){ const r=roleOf(m.role); S.frags[r.id]=r.frag; newFrag=r; }
  S.cur=null; save();
  const after=rankIdx(xp());
  go("result",{m, score, max, newFrag, lvUp: after>before ? after : null});
}
function renderResult(){
  const {m,score,max,newFrag,lvUp}=route.a; const pct=max?Math.round(score/max*100):0;
  app.innerHTML = hud() + `
    <div style="text-align:center;padding-top:10px">
      <span class="tag">${ic("check")} Misija izpildīta</span>
      <h1 style="margin:12px 0 4px">${m.n}</h1>
      <div class="bigcode" style="font-size:56px">+${score}</div><div class="mut mono">XP · ${pct}%</div>
      <div class="avwrap">${avatarSVG(rankIdx(xp()))}</div>
    </div>
    ${newFrag?`<div class="card glow"><span class="tag">${ic("key")} Atslēga iegūta</span><p>Kā <b>${newFrag.n}</b> tu ieguvi komandas atslēgas vārdu <b>#${newFrag.no}</b>:</p><div class="frag">${newFrag.frag}</div><p class="small mut">Atceries to! Fināla operācijā komandai vajadzēs visus 4 vārdus.</p></div>`:
      (m.role===S.player.role?`<div class="card"><p class="small" style="color:var(--amb)">Lai iegūtu atslēgu, specialitātes misijā vajag vismaz 50%. Pajautā instruktoram!</p></div>`:"")}
    <div class="bottom"><div class="in"><button class="full li" onclick="go('hub')">Uz misiju karti ${ic("right")}</button></div></div>`;
  if(lvUp!==null) setTimeout(()=>levelUp(lvUp),500);
}
function levelUp(i){
  const r=RANKS[i]; vib([60,40,60,40,200]);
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
  const o={v:1,i:p.id,n:p.name,t:p.team,r:p.role,x:xp(),m:MISSIONS.map(m=>S.done[m.id]?S.done[m.id].score:-1),
    k:CODES.map(c=>S.codes&&S.codes[c.id]?1:0), q:(S.done.m8?S.done.m8.steps:[]), ts:Date.now(), te:TEST?1:0};
  return "KN1:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
function renderSubmit(){
  const pl=payload(); const x=xp(); const t=teamOf(S.player.team);
  const done=MISSIONS.filter(m=>S.done[m.id]).length;
  app.innerHTML = hud()+`
    <div style="text-align:center">
      <span class="tag">${ic("upload")} ${done===MISSIONS.length?"Gala rezultāts":"Starprezultāts"}</span>
      <h2 style="margin:12px 0">Parādi šo QR instruktoram</h2>
      <div class="qr">${qrSvg(pl,4)}</div>
      <p class="mono row" style="margin-top:12px;justify-content:center;gap:6px;flex-wrap:wrap"><b>${esc(S.player.name)}</b> · ${teamBadge(t,18)} ${t.n} · <span class="pts">${x} XP</span> · ${done}/${MISSIONS.length} misijas</p>
      <details style="text-align:left;margin-top:10px" class="card"><summary class="small mut">QR nestrādā? Teksta kods</summary><textarea readonly rows="4" class="mono small" onclick="this.select()">${pl}</textarea></details>
    </div>
    <div class="bottom"><div class="in"><button class="full ghost" onclick="go('hub')">${ic("left")} Atpakaļ</button></div></div>`;
}

// ---------- INSTRUCTOR ----------
let I = {tab:"codes", ok:false, stream:null};
function iData(){ return store(IKEY)||{players:{}}; }
function iSave(d){ store(IKEY,d); }
function addResult(str){
  str=String(str).trim();
  if(!str.startsWith("KN1:")) throw new Error("Nav KIBERNET kods");
  const o=JSON.parse(decodeURIComponent(escape(atob(str.slice(4)))));
  const d=iData(); const prev=d.players[o.i];
  if(!prev || prev.ts<=o.ts) d.players[o.i]=o; iSave(d); return o;
}
function playerUrl(){ return location.href.split("#")[0].split("?")[0].replace(/[^/]*$/,""); }
function renderInstr(){
  app.classList.add("wide");
  if(!I.ok){
    app.innerHTML=`<div style="max-width:360px;margin:60px auto;text-align:center"><div class="bigic">${ic("shieldcheck")}</div><h1 style="margin:14px 0 4px">${logo()}</h1><span class="tag">Instruktora panelis</span><h2 style="margin:18px 0 10px">Ievadi PIN</h2>
      <input id="pin" class="codein" inputmode="numeric" maxlength="4" placeholder="····" onkeydown="if(event.key==='Enter')pinGo()"><button class="full" style="margin-top:12px" onclick="pinGo()">Ieiet</button></div>`; return;
  }
  const tabs=[["codes","key","Kodi"],["scan","scan","Skenēt"],["board","trophy","Komandas"],["table","table","Rezultāti"],["plan","calendar","Plāns"]];
  let body="";
  if(I.tab==="codes"){
    const url=playerUrl();
    body=`<div class="ins-grid"><div>
      ${CODES.map(c=>`<div class="card"><div class="row"><span class="tag">${c.id}</span><b>${c.n}</b></div><div class="bigcode">${codeFor(c.id)}</div><p class="small mut">${c.d}</p></div>`).join("")}
      <div class="card"><span class="tag">${ic("key")} Atslēgas vārdi (fināla operācija)</span>
        ${ROLES.map(r=>`<div class="row" style="margin-top:10px;gap:8px"><span class="hdic">${ic(r.i)}</span><span>#${r.no} ${r.n}</span><span class="sp"></span><b class="mono" style="color:var(--li)">${r.frag}</b></div>`).join("")}
        <p class="small mut" style="margin-top:10px">Iedod, ja komandā trūkst kādas lomas. Kodi mainās katru dienu.</p></div>
      </div><div><div class="card" style="text-align:center"><span class="tag">${ic("link")} Pievienošanās saite</span><div style="margin:14px 0"><div class="qr">${qrSvg(url,5)}</div></div><p class="mono small" style="word-break:break-all">${esc(url)}</p></div></div></div>`;
  } else if(I.tab==="scan"){
    body=`<div class="ins-grid"><div class="card"><span class="tag">${ic("camera")} Kamera</span><video id="vid" playsinline muted style="margin-top:10px"></video><canvas id="cv" hidden></canvas>
      <div class="row" style="margin-top:10px"><button onclick="startScan()">${ic("play")} Sākt skenēt</button><button class="ghost" onclick="stopScan()">${ic("stop")} Apturēt</button></div>
      <p id="scanmsg" class="small mut">Skenē jaunsargu QR kodus pēc kārtas. Atkārtota skenēšana atjauno rezultātu.</p></div>
      <div class="card"><span class="tag">${ic("pen")} Manuāli</span><textarea id="manual" rows="5" placeholder="KN1:..." style="margin-top:10px"></textarea><button class="full" style="margin-top:8px" onclick="try{const o=addResult($('#manual').value);toast('Pievienots: '+o.n);$('#manual').value='';}catch(e){toast(e.message)}">Pievienot</button>
      <div id="lastscans" style="margin-top:10px"></div></div></div>`;
  } else if(I.tab==="board"){
    const P=Object.values(iData().players);
    const T=TEAMS.map(t=>{ const ps=P.filter(p=>p.t===t.id); const sum=ps.reduce((a,p)=>a+p.x,0); return {t,ps,sum,avg:ps.length?Math.round(sum/ps.length):0, shield:ps.some(p=>p.k[2])}; }).filter(x=>x.ps.length);
    T.sort((a,b)=>b.avg-a.avg); const top=Math.max(1,...T.map(x=>x.avg));
    body=`<div class="card" style="text-align:center"><span class="tag">${ic("trophy")} Komandu reitings</span><h1 style="margin:10px 0">Vairoga līderi</h1><p class="small mut">Sakārtots pēc vidējā XP uz dalībnieku (godīgi pret dažāda izmēra komandām). Atjaunojas, skenējot QR.</p></div>
      <div class="lb">${T.length?T.map((x,i)=>`<div class="lbrow" style="--c:${x.t.c}"><div>${medal(i)}</div>
        <div><div class="row" style="gap:10px">${teamBadge(x.t,30)}<b style="font-size:20px">${x.t.n}</b>${x.shield?`<span class="badge role">${ic("shieldcheck")} vairogs aktīvs</span>`:""}</div>
        <div class="bar"><i style="width:${Math.round(x.avg/top*100)}%"></i></div><div class="small mut">${x.ps.length} dalībn. · kopā ${x.sum} XP</div></div>
        <div class="bigcode" style="font-size:34px;color:${x.t.c}">${x.avg}</div></div>`).join(""):`<p class="mut" style="text-align:center">Vēl nav noskenēts neviens rezultāts.</p>`}</div>`;
  } else if(I.tab==="table"){
    const P=Object.values(iData().players).sort((a,b)=>b.x-a.x);
    const avg = MISSIONS.map((m,i)=>{ const v=P.filter(p=>p.m[i]>=0); if(!v.length) return null; const mx=missionMax(m); return Math.round(v.reduce((a,p)=>a+Math.min(1,p.m[i]/mx),0)/v.length*100); });
    body=`<div class="card"><span class="tag">${ic("activity")} Vājās vietas · vidēji % pa misijām</span>
      ${MISSIONS.map((m,i)=>`<div class="row" style="margin-top:8px"><span style="width:230px;gap:6px" class="small row">${ic(m.i)} ${m.n}</span><div class="pctbar sp"><i style="width:${avg[i]||0}%"></i></div><b class="mono" style="width:50px;text-align:right">${avg[i]===null?"–":avg[i]+"%"}</b></div>`).join("")}
      <p class="small mut" style="margin-top:10px">Kontroles J1/J2/J3 pareizi: ${[0,1,2].map(j=>{const v=P.filter(p=>p.q&&p.q.length>j);return v.length?Math.round(v.filter(p=>p.q[j]>=10).length/v.length*100)+"%":"–"}).join(" / ")}</p></div>
      <div class="card" style="overflow:auto"><table><tr><th>Vārds</th><th>Komanda</th><th>Loma</th><th>XP</th>${MISSIONS.map((m,i)=>`<th>M${i+1}</th>`).join("")}<th>Kodi</th></tr>
      ${P.map(p=>`<tr><td><b>${esc(p.n)}</b>${p.te?' <span class="badge">TESTS</span>':""}</td><td><span class="row" style="gap:6px">${teamBadge(teamOf(p.t),20)}${teamOf(p.t).n}</span></td><td><span class="row" style="gap:6px">${ic(roleOf(p.r).i)} ${roleOf(p.r).n}</span></td><td class="pts">${p.x}</td>${p.m.map(v=>`<td class="mono">${v<0?"·":v}</td>`).join("")}<td class="mono">${p.k.map(k=>k?"✓":"·").join("")}</td></tr>`).join("")}</table>
      <div class="row" style="margin-top:12px"><button class="ghost" onclick="exportCsv()">${ic("download")} CSV</button><span class="sp"></span><button class="red" onclick="ask('Dzēst visus noskenētos rezultātus?',{t:'Dzēst',cls:'red'},()=>{iSave({players:{}});render()})">${ic("trash")} Notīrīt</button></div></div>`;
  } else if(I.tab==="plan"){
    const notes=["Uzrauga, palīdz","Pieņem K1 ziņojumus","Uzrauga, palīdz","Var apvienot ar pārtraukumu / komandas saliedēšanu","Uzrauga, palīdz","Pieņem K2 ziņojumus individuāli","Pieņem komandu K3 ziņojumus","Kontrole, atļauts lietot pierakstus"];
    body=`<div class="card"><span class="tag">${ic("calendar")} 80 min plāns · H.4.1</span>
      <table style="margin-top:10px"><tr><th>Laiks</th><th>Posms</th><th>Instruktors</th></tr>
      <tr><td class="mono">0–5</td><td>Ievads, pievienošanās (QR uz projektora), komandas un lomas</td><td class="small">Sadala komandas pa 4–5, pārliecinās, ka katrā ir visas lomas</td></tr>
      ${MISSIONS.map((m,i)=>`<tr><td class="mono">${m.at}–${m.at+m.min}</td><td><span class="row" style="gap:8px">${ic(m.i)}<b>${m.n}</b></span><span class="small mut">${m.d}</span></td><td class="small">${notes[i]}</td></tr>`).join("")}
      <tr><td class="mono">78–80</td><td>QR skenēšana, komandu reitings uz projektora, kļūdu apskats</td><td class="small">Cilnes “Komandas” un “Rezultāti”</td></tr></table></div>`;
  }
  app.innerHTML=`<div class="row"><div><span class="tag">Instruktora panelis</span><h2 style="margin-top:8px">${logo()} · štābs</h2></div><span class="sp"></span><button class="ghost" onclick="stopScan();I.ok=false;render()">${ic("logout")} Iziet</button></div>
    <div class="ins-tabs">${tabs.map(([k,i,n])=>`<button class="${I.tab===k?"sel":""}" onclick="stopScan();I.tab='${k}';render()">${ic(i)} ${n}</button>`).join("")}</div>${body}`;
}
function pinGo(){ if($("#pin").value===CFG.instrPin){ I.ok=true; try{sessionStorage.setItem("kn.instr","1")}catch(e){} render(); } else { toast("Nepareizs PIN"); } }
function exportCsv(){
  const P=Object.values(iData().players);
  const rows=[["Vārds","Komanda","Loma","XP",...MISSIONS.map((m,i)=>"M"+(i+1)),"K1","K2","K3"]];
  P.forEach(p=>rows.push([p.n,teamOf(p.t).n,roleOf(p.r).n,p.x,...p.m.map(v=>v<0?"":v),...p.k]));
  const csv="﻿"+rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(";")).join("\n");
  try{ const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download="kibernet_"+today()+".csv"; a.click(); }catch(e){}
  const d=document.createElement("div"); d.className="modal"; d.innerHTML=`<div class="box card" style="max-width:640px;text-align:left"><b>CSV rezultāti</b><p class="small mut">Ja lejupielāde nesākās, nokopē un ielīmē Excel/Sheets.</p><textarea rows="10" class="mono small">${esc(csv.slice(1))}</textarea><div class="row" style="margin-top:10px"><button class="ghost sp" onclick="this.closest('.modal').remove()">Aizvērt</button><button class="sp" onclick="navigator.clipboard.writeText(this.closest('.box').querySelector('textarea').value).then(()=>toast('Nokopēts'),()=>{this.closest('.box').querySelector('textarea').select()})">${ic("copy")} Kopēt</button></div></div>`; document.body.appendChild(d);
}
async function startScan(){
  const v=$("#vid"), c=$("#cv"), msg=$("#scanmsg");
  try{ I.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}); }
  catch(e){ msg.textContent="Kamera nav pieejama ("+e.name+"). Izmanto manuālo ievadi."; return; }
  v.srcObject=I.stream; await v.play(); const ctx=c.getContext("2d",{willReadFrequently:true}); let last="";
  const tick=()=>{ if(!I.stream) return;
    if(v.readyState===v.HAVE_ENOUGH_DATA){ c.width=v.videoWidth; c.height=v.videoHeight; ctx.drawImage(v,0,0); const img=ctx.getImageData(0,0,c.width,c.height);
      const r=jsQR(img.data,img.width,img.height,{inversionAttempts:"dontInvert"});
      if(r && r.data && r.data!==last){ last=r.data; try{ const o=addResult(r.data); vib(120); toast(o.n+" · "+o.x+" XP"); const ls=$("#lastscans"); if(ls) ls.innerHTML=`<div class="small row" style="gap:6px">${ic("check")} ${esc(o.n)} (${teamOf(o.t).n}) · ${o.x} XP</div>`+ls.innerHTML; }catch(e){ msg.textContent=e.message; } } }
    requestAnimationFrame(tick); };
  tick(); msg.textContent="Skenē…";
}
function stopScan(){ if(I.stream){ I.stream.getTracks().forEach(t=>t.stop()); I.stream=null; } }

// ---------- TESTA API (izmanto tests.html) ----------
const KN = {
  state(){
    if(!S||!S.player) return null;
    const m=S.cur?curM():null;
    return {name:S.player.name, team:S.player.team, role:S.player.role, xp:xp(), rank:RANKS[rankIdx(xp())].n,
      cur: m?{id:m.id, n:m.n, idx:S.cur.idx, len:m.steps.length, type:m.steps[S.cur.idx].type}:null,
      done:MISSIONS.map(m=>S.done[m.id]?S.done[m.id].score:null), frags:Object.values(S.frags), codes:Object.keys(S.codes||{})};
  },
  _fill(correct){
    const m=curM(), st=m.steps[S.cur.idx]; const wrong=!correct;
    const other=(n,ok)=>{ for(let i=0;i<n;i++) if(!ok.includes(i)) return i; return 0; };
    switch(st.type){
      case "mc": A.sel = wrong ? [other(st.opts.length,st.ok)] : [...st.ok]; break;
      case "news": A.v = wrong ? (st.v==="u"?"v":"u") : st.v; A.k = wrong ? (st.kind+1)%KINDS.length : st.kind; A.tools={o:1}; break;
      case "osint": A.ans={}; st.qs.forEach((q,i)=>A.ans[i]= wrong ? (q.ok+1)%q.opts.length : q.ok); break;
      case "toggles": A.tg=st.items.map(i=> wrong ? !i.want : i.want); break;
      case "bots": A.b={}; st.accs.forEach((a,i)=>A.b[i]= wrong ? !a.bot : a.bot); break;
      case "comments": A.c={}; st.items.forEach((it,i)=>A.c[i]= wrong ? ACTS.find(a=>!it.ok.includes(a.id)).id : it.ok[0]); break;
      case "build": A.ch=st.chips.map((c,i)=>(c.g!==wrong)?i:-1).filter(i=>i>=0).slice(0,st.need); break;
      case "code": A.code = wrong ? "0000" : codeFor(st.id); break;
      case "final": A.w = ROLES.map(r=>r.frag.toLowerCase()); break;
    }
    if(st.type!=="code") rer(); else { const el=$("#code"); if(el) el.value=A.code; }
  },
  step(correct=true){
    if(!S||!S.player) return "nav dalībnieka";
    if(route.s==="result"||!S.cur){ const i=MISSIONS.findIndex((m,i)=>missionState(i)==="open"); if(i<0) { go("hub"); return "viss izpildīts"; } startMission(MISSIONS[i].id); return "sākta "+MISSIONS[i].id; }
    if(route.s!=="mission"){ go("mission"); }
    const st=curM().steps[S.cur.idx];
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
  jumpTo(n){ // atzīmē misijas pirms n kā izpildītas ar pilnu rezultātu
    if(!S||!S.player) return;
    S.cur=null;
    MISSIONS.forEach((m,i)=>{
      if(i<n){ const mul=m.role===S.player.role?1.25:1; const mx=Math.round(missionMax(m)*mul);
        S.done[m.id]={score:mx,max:mx,steps:m.steps.map(s=>Math.round(stepMax(s)*mul))};
        if(m.role===S.player.role){ const r=roleOf(m.role); S.frags[r.id]=r.frag; }
        m.steps.forEach(s=>{ if(s.type==="code") S.codes[s.id]=1; });
      } else { delete S.done[m.id]; if(m.role===S.player.role) delete S.frags[m.role]; m.steps.forEach(s=>{ if(s.type==="code") delete S.codes[s.id]; }); }
    });
    save(); A={}; go("hub");
  },
  reset(){ try{localStorage.removeItem(KEY)}catch(e){} S=null; J={name:"",team:null,role:null,step:0}; autoJoin(); render(); },
  payload(){ return S&&S.player ? payload() : null; }
};
window.KN = KN;
function autoJoin(){
  if(TEST && (!S||!S.player)){
    const role = ROLES.find(r=>r.id===QS.get("role")) ? QS.get("role") : ROLES[0].id;
    const team = TEAMS.find(t=>t.id===QS.get("team")) ? QS.get("team") : TEAMS[0].id;
    S = newPlayer(QS.get("name")||("Tests "+roleOf(role).n), team, role); save();
  }
}

// ---------- BOOT ----------
if(MODE==="instr"){ try{ I.ok = sessionStorage.getItem("kn.instr")==="1"; }catch(e){} render(); }
else if(MODE==="player"){
  autoJoin();
  if(S && S.player) route={s:"hub"};
  render();
  setInterval(()=>{ if(route.s==="hub"){ const t=document.querySelector(".timer"); if(t&&S) t.innerHTML=ic("clock")+" "+Math.floor((Date.now()-S.start)/60000)+" / "+CFG.lessonMin+" min"; } },30000);
}
