/* KIBERNET · Kiberskrējiens
   Pilnekrāna skrējiena spēle (kā Chrome dinozaurs) ar dalībnieka paša Sargu.
   Runner.open({avatar, color, len, onDone(stats), onAbort(reason)})
   Vadība: labā puse/atstarpe/↑/W = lēkt (turi = augstāk), kreisā puse/↓/S = pietupties, vilkt ↑/↓. */
(function(){
  const SX = () => (typeof SFX !== "undefined" ? SFX : null);
  const VH = 300;                       // virtuālais augstums, viss mērogojas pēc ekrāna
  const SPLIT = .38;                    // kreisā daļa = pietupties
  const TYPES = [
    { k:"spam",  w:40, h:30, c:"#ff4d6d", lab:"Spams! Neatver nezināmus pielikumus" },
    { k:"troll", w:46, h:44, c:"#ff8a3d", lab:"Troļļa komentārs: neiesaisties, ziņo" },
    { k:"virus", w:30, h:30, c:"#a78bfa", lab:"Vīruss! Nelejupielādē nepārbaudītu" },
    { k:"hook",  w:38, h:26, c:"#ffc13d", lab:"Pikšķerēšana! Paroli saitē neievada", fly:1 }
  ];
  const NAMES = { spam:"spamam", troll:"troļļiem", virus:"vīrusiem", hook:"pikšķerēšanas āķiem" };

  function avatarImage(svg, color){
    let s = svg.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `)
               .replace(/style="[^"]*"/, "")
               .replace(/<!--[\s\S]*?-->/g, "");
    const lvl = (s.match(/class="avatar l(\d)/)||[0,1])[1]|0;
    let vis = []; for(let v=2; v<=lvl; v++) vis.push(`.v${v}`);
    const css = `<style>.p{opacity:0}${vis.length?vis.join(",")+"{opacity:1}":""}.aura{opacity:.5}</style>`;
    s = s.replace(/(<svg[^>]*?)>/, `$1 width="200" height="220" style="color:${color}">${css}`);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    return img;
  }

  function open(opt){
    const LEN = opt.len || 3200;
    const wrap = document.createElement("div");
    wrap.className = "runwrap";
    wrap.innerHTML = `<canvas></canvas>
      <div class="runhud"><span class="rh"><i data-lv></i></span><span class="rh"><i data-cn></i></span><div class="rbar"><i data-pg></i></div><b class="rxp" data-xp>0 XP</b><button class="rx" data-snd aria-label="Skaņa"></button><button class="rx" data-x aria-label="Iziet">✕</button></div>
      <div class="runrot"><div class="rphone"></div><h2>Pagriez telefonu horizontāli</h2><p>Kiberskrējiens notiek pilnekrānā, telefonam guļus stāvoklī.</p><button class="ghost" data-ign>Spēlēt tāpat</button></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector("canvas"), cx = cv.getContext("2d");
    const img = avatarImage(opt.avatar, opt.color || "#3ef0ff");
    const coarse = matchMedia("(pointer:coarse)").matches;
    let W=0,H=0,K=1,VW=600,OY=0,DPR=Math.max(1,devicePixelRatio||1), ignoreRot=false, raf=0, closed=false;

    // pilnekrāns + horizontāls
    const fs = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
    try{ const p = fs && fs.call(wrap, {navigationUI:"hide"}); if(p&&p.then) p.then(lock).catch(()=>{}); else lock(); }catch(e){}
    function lock(){ try{ screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(()=>{}); }catch(e){} }

    function fit(){ W=wrap.clientWidth; H=wrap.clientHeight; K=Math.min(H/VH, W/520); VW=W/K; OY=Math.max(0,(H/K-VH)/2); cv.width=W*DPR; cv.height=H*DPR; cv.style.width=W+"px"; cv.style.height=H+"px";
      const portrait = coarse && H>W && !ignoreRot;
      wrap.classList.toggle("rot", portrait);
      if(portrait && S.st==="run") pause("rot"); }
    addEventListener("resize", fit); addEventListener("orientationchange", ()=>setTimeout(fit,250));

    const GY = ()=>VH-48;
    let S, hold=false, duckIn=0, buf=0, coyote=0, pid=null, p0=null;
    function reset(){ S={st:"menu",x:0,sp:5.2,y:0,vy:0,duck:false,lives:3,coins:0,obs:[],it:[],fx:[],inv:0,next:80,t:0,par:[],bits:[],msg:"",mt:0,hint:240,hits:{spam:0,troll:0,virus:0,hook:0},jumped:{spam:0,troll:0,virus:0,hook:0},cool:0};
      for(let i=0;i<16;i++) S.par.push({x:Math.random()*1200,h:40+Math.random()*90,w:26+Math.random()*34,lit:Math.random()});
      for(let i=0;i<40;i++) S.bits.push({x:Math.random()*1400,y:Math.random()*(VH-90),s:Math.random()<.5?"0":"1",v:.2+Math.random()*.5}); }
    reset(); fit();

    function spawn(){ const r=Math.random(); let T=TYPES[r<.3?0:r<.55?1:r<.75?2:3];
      if(S.x<300 && T.fly) T=TYPES[0];
      S.obs.push({...T, x:VW+20, y:T.fly?GY()-64:GY()-T.h});
      if(Math.random()<.6){ const hi=Math.random()<.5; S.it.push({k:Math.random()<.7?"sh":"ok", x:VW+160+Math.random()*80, y:hi?GY()-124:GY()-34, a:0}); }
      S.next=Math.max(40, 95-S.sp*5+Math.random()*40); }
    function xpNow(fin){ const d=Math.min(1,S.x/LEN); return Math.min(50, Math.round(d*20 + S.coins*2 + (fin?S.lives*4:0))); }
    function start(){ reset(); S.st="run"; S.lvl=0; sfx("runStart"); music(true); }
    function music(v){ try{ const X=SX(); if(!X) return; if(v){ X.musicStart(); X.musicTempo(128); } else X.musicStop(); }catch(e){} }
    function sfx(n){ try{ SX() && SX()[n] && SX()[n](); }catch(e){} }
    function vib(p){ try{ navigator.vibrate && navigator.vibrate(p); }catch(e){} }
    function press(){ if(S.st==="pause"){ S.st="run"; music(true); return; } if(S.st!=="run"){ if(S.st==="menu") start(); return; } buf=8; hold=true; }
    function release(){ hold=false; }
    function duck(v){ if(v && S.st==="menu") start(); if(v && !duckIn && S.st==="run") sfx("runDuck"); duckIn=v?1:0; }
    function pause(why){ if(S.st==="run"){ S.st="pause"; S.pw=why||""; music(false); } }
    function hit(o){ if(S.inv>0) return; S.lives--; S.inv=70; S.msg=o.lab; S.mt=130; S.hits[o.k]++; S.fx.push({x:110,y:GY()-70,t:"−1",c:"#ff4d6d",a:40}); vib(90); sfx("runHit");
      if(S.lives<=0){ S.st="over"; S.cool=45; music(false); setTimeout(()=>sfx("runOver"),200); finish(false); } }
    function finish(win){ const st = {xp:xpNow(win), win, coins:S.coins, lives:Math.max(0,S.lives), dist:Math.round(Math.min(1,S.x/LEN)*100), hits:{...S.hits}, jumped:{...S.jumped}};
      S.res = st; if(win){ music(false); setTimeout(()=>sfx("runWin"),150); vib([60,40,120]); } }

    function step(){
      if(closed) return;
      if(S.st==="run"){
        S.t++; S.x+=S.sp/4; S.sp=Math.min(10.5, 5.2+S.x/LEN*5); if(S.hint>0) S.hint--;
        const onG=S.y>=0; if(onG) coyote=6; else if(coyote>0) coyote--;
        S.duck=!!duckIn;
        if(buf>0){ buf--; if(coyote>0 && !S.duck){ S.vy=-10.4; coyote=0; buf=0; sfx("runJump"); } }
        S.vy += S.duck&&!onG ? 1.9 : (hold&&S.vy<0 ? .42 : .78); S.y+=S.vy; if(S.y>0){ S.y=0; S.vy=0; }
        if(--S.next<=0) spawn();
        const px=86, ph=S.duck&&S.y===0?32:56, pw=36, py=GY()+S.y-ph;
        S.obs.forEach(o=>{ o.x-=S.sp;
          if(o.x<px+pw-8 && o.x+o.w>px+8 && o.y<py+ph-6 && o.y+o.h>py+6){ hit(o); o.hit=1; }
          if(!o.hit && !o.passed && o.x+o.w<px){ o.passed=1; S.jumped[o.k]++; sfx("runPass"); } });
        S.obs=S.obs.filter(o=>o.x>-60&&!o.hit);
        S.it.forEach(i=>{ i.x-=S.sp; i.a+=.1; if(Math.abs(i.x-(px+pw/2))<28 && Math.abs(i.y-(py+ph/2))<44){ i.got=1; S.coins++; S.fx.push({x:i.x,y:i.y-20,t:"+2",c:"#b6ff3b",a:40}); sfx("runCoin"); } });
        S.it=S.it.filter(i=>i.x>-30&&!i.got);
        S.par.forEach(p=>{ p.x-=S.sp*.25; if(p.x<-60) p.x=VW+Math.random()*80; });
        S.bits.forEach(b=>{ b.x-=S.sp*b.v; if(b.x<-10) b.x=VW+Math.random()*40; });
        if(S.inv>0) S.inv--; if(S.mt>0) S.mt--;
        const lv=Math.floor(S.x/LEN*4); if(lv>S.lvl && lv<4){ S.lvl=lv; sfx("runLevel"); S.fx.push({x:VW/2,y:110,t:"Ātrums ↑",c:"#3ef0ff",a:50}); }
        try{ SX() && SX().musicTempo(128+Math.round(S.x/LEN*44)); }catch(e){}
        if(S.x>=LEN){ S.st="win"; S.cool=45; finish(true); }
        if(opt.interrupt && opt.interrupt()){ S.st="abort"; }
      } else if(S.cool>0) S.cool--;
      S.fx.forEach(f=>{ f.y-=.7; f.a--; }); S.fx=S.fx.filter(f=>f.a>0);
      draw(); hud();
      if(S.st==="abort"){ close(); opt.onAbort && opt.onAbort("alarm"); return; }
      raf=requestAnimationFrame(step);
    }

    function rr(x,y,w,h,r){ cx.beginPath(); if(cx.roundRect) cx.roundRect(x,y,w,h,r); else cx.rect(x,y,w,h); }
    function hero(){
      const duckNow = S.duck && S.y===0, x=70, base=GY()+S.y;
      if(S.inv>0 && Math.floor(S.inv/5)%2) return;
      const bob = S.st==="run"&&S.y===0 ? Math.sin(S.t*.45)*2 : 0;
      const h = duckNow?44:72, w = duckNow?72:66;
      // ēna
      cx.fillStyle="rgba(0,0,0,.35)"; cx.beginPath(); cx.ellipse(x+34, GY()+2, 24*(1+S.y/200), 4, 0, 0, 7); cx.fill();
      // dzinēja liesma, skrienot
      if(S.st==="run"){ cx.fillStyle="rgba(182,255,59,.55)"; for(let k=0;k<3;k++){ cx.beginPath(); cx.arc(x+6-k*9-(S.t%6), base-12-Math.random()*6, 4-k, 0, 7); cx.fill(); } }
      cx.save(); cx.translate(x+33, base+bob); if(S.y<0) cx.rotate(Math.max(-.18, S.vy*.015));
      if(img.complete && img.naturalWidth) cx.drawImage(img, -w/2, -h, w, h);
      else { cx.fillStyle=opt.color||"#3ef0ff"; rr(-18,-h,36,h-6,12); cx.fill(); }
      cx.restore();
    }
    function obs(o){ cx.fillStyle=o.c; cx.strokeStyle=o.c; const x=o.x, y=o.y;
      if(o.k==="spam"){ rr(x,y,o.w,o.h,4); cx.fill(); cx.strokeStyle="#2a0712"; cx.lineWidth=2; cx.beginPath(); cx.moveTo(x+3,y+4); cx.lineTo(x+o.w/2,y+16); cx.lineTo(x+o.w-3,y+4); cx.stroke(); cx.fillStyle="#2a0712"; cx.font="800 10px system-ui"; cx.textAlign="center"; cx.fillText("SPAM",x+o.w/2,y+o.h-4); }
      if(o.k==="troll"){ rr(x,y,o.w,o.h-10,10); cx.fill(); cx.beginPath(); cx.moveTo(x+10,y+o.h-11); cx.lineTo(x+6,y+o.h); cx.lineTo(x+20,y+o.h-11); cx.fill(); cx.fillStyle="#2a1204"; cx.font="800 15px system-ui"; cx.textAlign="center"; cx.fillText("#@!",x+o.w/2,y+22); }
      if(o.k==="virus"){ const c=x+15,d=y+15; cx.lineWidth=3; for(let a=0;a<8;a++){ const an=a*Math.PI/4+S.t*.05; cx.beginPath(); cx.moveTo(c,d); cx.lineTo(c+Math.cos(an)*15,d+Math.sin(an)*15); cx.stroke(); } cx.beginPath(); cx.arc(c,d,10,0,7); cx.fill(); cx.fillStyle="#1a1236"; cx.fillRect(c-5,d-3,3,3); cx.fillRect(c+2,d-3,3,3); }
      if(o.k==="hook"){ cx.lineWidth=2; cx.beginPath(); cx.moveTo(x+18,0); cx.lineTo(x+18,y+4); cx.stroke(); cx.lineWidth=4; cx.beginPath(); cx.arc(x+12,y+12,8,0,Math.PI); cx.stroke(); cx.beginPath(); cx.moveTo(x+4,y+12); cx.lineTo(x+8,y+6); cx.stroke(); rr(x+16,y+2,24,15,3); cx.fill(); cx.fillStyle="#2a1d02"; cx.font="800 10px system-ui"; cx.textAlign="center"; cx.fillText("@",x+28,y+13); } }
    function item(i){ const y=i.y+Math.sin(i.a)*4;
      if(i.k==="sh"){ cx.fillStyle="#3ef0ff"; cx.beginPath(); cx.moveTo(i.x,y-12); cx.lineTo(i.x+11,y-8); cx.lineTo(i.x+10,y+4); cx.lineTo(i.x,y+12); cx.lineTo(i.x-10,y+4); cx.lineTo(i.x-11,y-8); cx.closePath(); cx.fill(); cx.strokeStyle="#04121a"; cx.lineWidth=2; cx.beginPath(); cx.moveTo(i.x-4,y); cx.lineTo(i.x-1,y+3); cx.lineTo(i.x+5,y-4); cx.stroke(); }
      else { cx.fillStyle="#b6ff3b"; cx.beginPath(); cx.arc(i.x,y,11,0,7); cx.fill(); cx.strokeStyle="#0b1a02"; cx.lineWidth=2.5; cx.beginPath(); cx.moveTo(i.x-5,y); cx.lineTo(i.x-1,y+4); cx.lineTo(i.x+5,y-4); cx.stroke(); } }
    function arrow(x,y,up){ cx.beginPath(); cx.moveTo(x-9,y+(up?5:-5)); cx.lineTo(x,y+(up?-5:5)); cx.lineTo(x+9,y+(up?5:-5)); cx.stroke(); }
    function zones(){ const a = S.st!=="run" ? .5 : (S.hint>0 ? .55 : .14);
      cx.globalAlpha=a*.3; if(duckIn){ cx.fillStyle="#ffc13d"; cx.fillRect(0,0,VW*SPLIT,VH); } if(hold&&S.st==="run"){ cx.fillStyle="#3ef0ff"; cx.fillRect(VW*SPLIT,0,VW*(1-SPLIT),VH); }
      cx.globalAlpha=a; cx.strokeStyle="#8ea3c7"; cx.setLineDash([5,6]); cx.lineWidth=1; cx.beginPath(); cx.moveTo(VW*SPLIT,50); cx.lineTo(VW*SPLIT,VH-8); cx.stroke(); cx.setLineDash([]);
      cx.lineWidth=2.5; cx.fillStyle="#8ea3c7"; cx.font="600 13px system-ui"; cx.textAlign="center";
      arrow(VW*SPLIT/2,VH-26,false); cx.fillText("turi: pietupies",VW*SPLIT/2,VH-8);
      arrow(VW*SPLIT+VW*(1-SPLIT)/2,VH-30,true); cx.fillText("pieskaries: lec",VW*SPLIT+VW*(1-SPLIT)/2,VH-8); cx.globalAlpha=1; }
    function panel(title, sub, cta, color){
      cx.fillStyle="rgba(7,11,20,.88)"; rr(VW/2-200,VH/2-92,400,150,16); cx.fill(); cx.strokeStyle=color||"#3ef0ff"; cx.lineWidth=1.5; cx.stroke();
      cx.textAlign="center"; cx.fillStyle="#fff"; cx.font="800 22px system-ui"; cx.fillText(title,VW/2,VH/2-54);
      cx.fillStyle="#b9c6e0"; cx.font="500 14px system-ui"; (Array.isArray(sub)?sub:[sub]).forEach((l,i)=>cx.fillText(l,VW/2,VH/2-26+i*19));
      if(cta){ cx.fillStyle=color||"#3ef0ff"; cx.font="700 15px system-ui"; cx.fillText(cta,VW/2,VH/2+42); } }
    function draw(){
      cx.setTransform(DPR*K,0,0,DPR*K,0,0); cx.fillStyle="#070b14"; cx.fillRect(0,0,VW,H/K);
      cx.translate(0,OY);
      cx.fillStyle="#070b14"; cx.fillRect(0,0,VW,VH);
      cx.fillStyle="rgba(62,240,255,.10)"; cx.font="11px ui-monospace,monospace"; S.bits.forEach(b=>cx.fillText(b.s,b.x,b.y+60));
      S.par.forEach(p=>{ cx.fillStyle="#111a2e"; cx.fillRect(p.x,GY()-p.h,p.w,p.h); cx.fillStyle=p.lit>.5?"rgba(62,240,255,.22)":"rgba(182,255,59,.16)"; for(let k=8;k<p.h-6;k+=12) cx.fillRect(p.x+5,GY()-p.h+k,p.w-10,3); });
      cx.strokeStyle="#3ef0ff"; cx.lineWidth=2; cx.beginPath(); cx.moveTo(0,GY()+1); cx.lineTo(VW,GY()+1); cx.stroke();
      cx.fillStyle="rgba(62,240,255,.35)"; for(let k=0;k<VW/40+2;k++){ const gx=k*40-(S.x*4)%40; cx.fillRect(gx,GY()+12,18,2); }
      const fx=VW+(LEN-S.x)*4; if(fx<VW+60){ cx.fillStyle="#1a3a7a"; rr(fx,GY()-96,60,96,8); cx.fill(); cx.strokeStyle="#3ef0ff"; cx.stroke(); cx.fillStyle="#3ef0ff"; for(let k=0;k<5;k++) cx.fillRect(fx+10,GY()-84+k*16,40,5); }
      zones();
      S.it.forEach(item); S.obs.forEach(obs); hero();
      S.fx.forEach(f=>{ cx.globalAlpha=Math.min(1,f.a/20); cx.fillStyle=f.c; cx.font="800 16px system-ui"; cx.textAlign="center"; cx.fillText(f.t,f.x,f.y); }); cx.globalAlpha=1;
      if(S.st==="run" && S.mt>0){ cx.fillStyle="rgba(42,7,18,.92)"; rr(VW/2-190,52,380,30,8); cx.fill(); cx.strokeStyle="#ff4d6d"; cx.lineWidth=1; cx.stroke(); cx.fillStyle="#ffd0d9"; cx.font="600 13px system-ui"; cx.textAlign="center"; cx.fillText(S.msg,VW/2,72); }
      if(S.st==="menu") panel("Kiberskrējiens", ["Nogādā savu Sargu līdz datu centram.","Pārlec draudiem, vāc vairogus. 3 dzīvības, līdz 50 XP."], "Pieskaries jebkur, lai sāktu");
      if(S.st==="pause") panel("Pauze", S.pw==="rot"?"Pagriez telefonu atpakaļ horizontāli":"Spēle apturēta", "Pieskaries, lai turpinātu");
      if(S.st==="over"||S.st==="win"){ const r=S.res||{}; const fin=S.st==="win";
        panel(fin?"Datu centrs sasniegts!":"Uzbrukums izdevās", [`${r.xp} / 50 XP · vairogi ${r.coins} · dzīvības ${r.lives} · ceļš ${r.dist}%`, opt.triesLeft>1?`Atlikušie mēģinājumi pēc šī: ${opt.triesLeft-1}`:"Šis bija pēdējais mēģinājums"], S.cool>0?"":"Pieskaries, lai saglabātu rezultātu", fin?"#b6ff3b":"#ff4d6d"); }
    }
    function hud(){ wrap.querySelector("[data-lv]").textContent="♥ "+Math.max(0,S.lives); wrap.querySelector("[data-cn]").textContent="⛉ "+S.coins;
      wrap.querySelector("[data-pg]").style.width=Math.min(100,S.x/LEN*100)+"%"; wrap.querySelector("[data-xp]").textContent=xpNow(S.st==="win")+" XP"; }

    function done(){ if(S.cool>0) return; const r=S.res; close(); opt.onDone && opt.onDone(r); }
    function close(){ if(closed) return; closed=true; cancelAnimationFrame(raf); music(false);
      removeEventListener("resize",fit); removeEventListener("keydown",kd); removeEventListener("keyup",ku); document.removeEventListener("visibilitychange",vis);
      try{ screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); }catch(e){}
      try{ const fe=document.fullscreenElement||document.webkitFullscreenElement; if(fe) (document.exitFullscreen||document.webkitExitFullscreen).call(document); }catch(e){}
      wrap.remove(); }

    // ievade
    cv.addEventListener("contextmenu", e=>e.preventDefault());
    cv.addEventListener("pointerdown", e=>{ e.preventDefault();
      if(S.st==="over"||S.st==="win"){ done(); return; }
      try{ cv.setPointerCapture(e.pointerId); }catch(_){} pid=e.pointerId; const r=cv.getBoundingClientRect(); p0={y:e.clientY,dk:false};
      if(e.button===2 || (e.clientX-r.left) < r.width*SPLIT){ p0.dk=true; if(S.st==="pause") S.st="run"; duck(true); } else press(); });
    cv.addEventListener("pointermove", e=>{ if(e.pointerId!==pid||!p0) return; const dy=e.clientY-p0.y;
      if(dy>28*K && !p0.dk){ p0.dk=true; release(); duck(true); } else if(dy<-28*K && p0.dk){ p0.dk=false; duck(false); press(); p0.y=e.clientY; } });
    ["pointerup","pointercancel"].forEach(ev=>cv.addEventListener(ev, e=>{ if(e.pointerId!==pid) return; pid=null; p0=null; release(); duck(false); }));
    const kd=e=>{ if(e.repeat) return;
      if(["Space","ArrowUp","KeyW","Enter"].includes(e.code)){ e.preventDefault(); if(S.st==="over"||S.st==="win") done(); else press(); }
      if(["ArrowDown","KeyS"].includes(e.code)){ e.preventDefault(); duck(true); }
      if(e.code==="Escape" && S.st==="run") pause(); };
    const ku=e=>{ if(["Space","ArrowUp","KeyW"].includes(e.code)) release(); if(["ArrowDown","KeyS"].includes(e.code)) duck(false); };
    addEventListener("keydown",kd); addEventListener("keyup",ku);
    const vis=()=>{ if(document.hidden) pause(); }; document.addEventListener("visibilitychange",vis);
    wrap.querySelector("[data-x]").onclick=()=>{ pause(); if(wrap.querySelector(".rconf")) return;
      const c=document.createElement("div"); c.className="rconf";
      c.innerHTML=`<div><b>Iziet no skrējiena?</b><p>Šis mēģinājums netiks skaitīts.</p><div class="row"><button class="ghost sp" data-n>Turpināt</button><button class="red sp" data-y>Iziet</button></div></div>`;
      wrap.appendChild(c);
      c.querySelector("[data-n]").onclick=()=>{ c.remove(); if(S.st==="pause") S.st="run"; };
      c.querySelector("[data-y]").onclick=()=>{ close(); opt.onAbort&&opt.onAbort("exit"); }; };
    wrap.querySelector("[data-ign]").onclick=()=>{ ignoreRot=true; fit(); };
    const sndB=wrap.querySelector("[data-snd]");
    const sndUI=()=>{ const on=!!(SX()&&SX().on); if(window.ic) sndB.innerHTML=ic(on?"volume":"volumeoff"); else sndB.textContent=on?"♪":"×"; sndB.classList.toggle("off",!on); sndB.title=on?"Izslēgt skaņu":"Ieslēgt skaņu"; };
    sndB.onclick=e=>{ e.stopPropagation(); const X=SX(); if(!X) return; X.toggle(); sndUI(); if(X.on && S.st==="run") music(true); };
    sndUI();
    raf=requestAnimationFrame(step);
    return { close, state:()=>S, _finish:(win,coins)=>{ S.x=win?LEN:S.x; S.coins=coins||0; S.st=win?"win":"over"; S.cool=0; finish(win); done(); } };
  }
  window.Runner = { open, NAMES };
})();
