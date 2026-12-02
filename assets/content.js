/* =========================================================
   KIBERNET · Operācija “Signāls” — saturs
   Jaunsardzes nodarbība H.4.1. Medijpratība, n-etiķete, komentāri internetā
   Visi avoti, profili un ziņas ir izdomāti mācību vajadzībām.
   ========================================================= */
"use strict";
const CFG = {
  instrPin: "1918",     // instruktora paneļa PIN (nomaini pirms nodarbības)
  salt: "CADET-H41",    // sāls kodu ģenerēšanai (nomainot mainās visi kodi)
  lessonMin: 80
};

const TEAMS = [
  {id:"vilki",  n:"Vilki",  l:"V", c:"#ff6b3d"},
  {id:"ergli",  n:"Ērgļi",  l:"Ē", c:"#ffd23f"},
  {id:"lusi",   n:"Lūši",   l:"L", c:"#3ef0ff"},
  {id:"laci",   n:"Lāči",   l:"Ā", c:"#b06bff"},
  {id:"lapsas", n:"Lapsas", l:"F", c:"#ff4fa3"},
  {id:"bebri",  n:"Bebri",  l:"B", c:"#7dff8a"}
];
const ROLES = [
  {id:"analitikis", n:"Analītiķis",    i:"search", d:"Pārbauda ziņas un avotus. Speciālists 2. misijā.", m:"m2", frag:"PĀRBAUDI", no:1},
  {id:"izluks",     n:"Izlūks",        i:"radar",  d:"Atrod digitālās pēdas un sargā privātumu. Speciālists 3. misijā.", m:"m3", frag:"SARGĀ", no:2},
  {id:"mednieks",   n:"Botu mednieks", i:"bot",    d:"Atmasko botus un viltus profilus. Speciālists 4. misijā.", m:"m4", frag:"ATMASKO", no:3},
  {id:"moderators", n:"Moderators",    i:"shield", d:"Uztur kārtību komentāros. Speciālists 5. misijā.", m:"m5", frag:"CIENI", no:4}
];
const RANKS = [
  {xp:0,   n:"Rekrūts",          u:"Pamata korpuss"},
  {xp:90,  n:"Novērotājs",       u:"Skenēšanas vizieris"},
  {xp:220, n:"Sargs",            u:"Signāla antena un emblēma"},
  {xp:370, n:"Kibersargs",       u:"Plecu bruņas un vairogs"},
  {xp:520, n:"Tīkla meistars",   u:"Enerģijas aura un apmetnis"},
  {xp:660, n:"Leģenda",          u:"Orbitālie satelīti un kronis"}
];
const KINDS = ["Patiesa ziņa","Click-bait","Propaganda","Sponsorēts saturs","Pseidozinātne","Konspirācijas teorija","Baumas"];
const ACTS = [
  {id:"ok",   n:"Atstāt",   i:"thumbsup"},
  {id:"re",   n:"Atbildēt", i:"reply"},
  {id:"rep",  n:"Ziņot",    i:"flag"},
  {id:"skip", n:"Neiesaistīties", i:"eyeoff"}
];
const CODES = [
  {id:"K1", n:"Ziņo štābam",          d:"Jaunsargs nosauc vienu viltus ziņu un 2 pazīmes, pēc kurām to atpazina."},
  {id:"K2", n:"Pastāsti pieaugušajam", d:"Jaunsargs izstāsta par ņirgāšanos čatā: kas notika, kur, ko jau izdarīja."},
  {id:"K3", n:"Komandas ziņojums",    d:"Visa komanda kopā nosauc devīzi, katrs pasaka vienu iemācīto lietu."}
];

const MISSIONS = [
{ id:"m1", i:"broadcast", n:"Brīfings: informācijas vide", min:8, at:5,
  d:"Pamatjēdzieni: medijpratība, boti, kāpēc rodas maldinošas ziņas.",
  steps:[
    {type:"brief", title:"Operācija SIGNĀLS", html:`<p>Vējiņciema informācijas telpā ir sācies uzbrukums: izplatās viltus ziņas, parādās boti, komentāros sākas naids.</p><p>Tava komanda ir <b>KIBERNET vienība</b>. Katrs pilda savu lomu, bet mērķis ir kopīgs: <b>aktivizēt komandas vairogu</b>.</p><p class="mut small">Par katru pareizu lēmumu tavs Sargs iegūst XP un uzlabojas. Komandas punktus instruktors saskaitīs beigās.</p>`},
    {type:"mc", q:"Kas ir <b>medijpratība</b>?", opts:["Prasme ātri rakstīt komentārus","Prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju","Zināšanas par to, kā uzbūvēts dators","Prasme iegūt daudz sekotāju"], ok:[1], pts:10, ex:"Medijpratība ir prasme lietot medijus un kritiski izvērtēt informāciju. Demokrātijai vajag labi informētus pilsoņus."},
    {type:"mc", q:"Kas jauniešiem (18–29 g.) visbiežāk ir <b>galvenais</b> ziņu avots?", opts:["Televīzija","Avīzes","Sociālie mediji","Radio"], ok:[2], pts:10, ex:"Apmēram trešdaļai jauniešu galvenais avots ir sociālie mediji, tad ziņu portāli un lietotnes, un tikai tad TV. Tāpēc svarīgi prast pārbaudīt to, ko redzi plūsmā."},
    {type:"mc", q:"Kas ir <b>bots</b>?", opts:["Viltus ziņu portāls","Automatizēta vai pusautomatizēta programma, kas internetā veic atkārtotas darbības","Hakeris, kurš uzlauž kontus","Jebkurš anonīms lietotājs"], ok:[1], pts:10, ex:"Boti ir robotprogrammas. Tās var masveidā izplatīt ziņas, likt “patīk” un rakstīt komentārus."},
    {type:"mc", multi:true, q:"Kādas ir galvenās <b>motivācijas</b> maldinošu ziņu veidošanai? <span class='mut'>(izvēlies visas pareizās)</span>", opts:["Politiskās intereses","Biznesa intereses","Popularitāte un slava","Vēlme palīdzēt cilvēkiem","Nejauša kļūda tastatūrā"], ok:[0,1,2], pts:15, ex:"Politiskās intereses (piem., iegūt vēlētājus), biznesa intereses (iegūt klientus), popularitāte un slava (sekotāji)."}
  ]},
{ id:"m2", i:"newspaper", n:"Ziņu plūsma", min:15, at:13, role:"analitikis",
  d:"Vērtē ziņas: uzticama, viltus vai jāpārbauda? Izmanto pārbaudes rīkus.",
  steps:[
    {type:"brief", title:"Ziņu plūsma", html:`<p>Tavā plūsmā parādās ziņas. Katrai:</p><ol><li>Izmanto <b>pārbaudes rīkus</b>: kas vēl ziņo, kāda ir avota reputācija, ko saka Google.</li><li>Izlem: <b>Uzticama</b>, <b>Viltus</b> vai <b>Jāpārbauda</b>.</li><li>Nosaki <b>ziņas tipu</b>.</li></ol><p class="mut small">+2 XP par pārbaudes rīku izmantošanu. Visi avoti un ziņas ir izdomāti mācību vajadzībām.</p>`},
    {type:"news", pfp:"zap", src:"zinas-tagad24.info", author:"nav norādīts", time:"pirms 12 min", head:"SENSĀCIJA!!! No rītdienas skolās telefonus AIZLIEGS uz visiem laikiem!!!", body:"Avots valdībā apstiprinaja ka sodi būs 500 eiro katram skolēnam. Dalies kamēr nav izdzēsts!!!", img:"phoneoff", shares:"18 400 dalīšanas · 2 st.", tools:{o:"Neviens cits medijs par to neziņo. Ministrijas mājaslapā nekā nav.", r:"Domēns reģistrēts pirms 3 nedēļām. Nav redakcijas, nav kontaktu.", g:"Google: “zinas-tagad24 viltus” → vairāki brīdinājumi par šo vietni."}, v:"v", kind:1, ex:"Kliedzošs virsraksts, kļūdas, “avots valdībā” bez vārda, aicinājums steidzami dalīties. Tipisks click-bait."},
    {type:"news", pfp:"newspaper", src:"Vējiņu Ziņas", author:"Ilze Bērziņa", time:"šodien 09:14", head:"Pilsētā atklāts jauns veloceliņš gar upi", body:"Pašvaldība informē, ka 3,2 km garais posms būs pieejams no pirmdienas. Būvdarbi izmaksāja 410 000 eiro.", img:"bike", shares:"240 dalīšanas", tools:{o:"Par to ziņo arī pašvaldības mājaslapa un divi citi reģionālie mediji.", r:"Reģionāls laikraksts kopš 1995. gada, norādīta redakcija un autore.", g:"Google: pašvaldības paziņojums ar tiem pašiem skaitļiem."}, v:"u", kind:0, ex:"Zināms avots, autors, konkrēti fakti, un tos apstiprina citi avoti."},
    {type:"news", pfp:"heart", src:"VeselībaDabiski", author:"“Dr.” Ainārs", time:"vakar", head:"Ārsti SLĒPJ: citronu ūdens izārstē VISAS slimības", body:"Farmācijas kompānijas negrib, lai tu to zinātu. Pērc manu citronu detoks kursu tikai 49,99 €!", img:"flask", shares:"5 100 dalīšanas", tools:{o:"Neviens medicīnas avots to neapstiprina.", r:"Lapa pārdod savus produktus. “Dr.” nav reģistrēts ārstu reģistrā.", g:"Google: zinātnieki to atspēko kā mītu."}, v:"v", kind:4, ex:"Pseidozinātne, kas izliekas par zinātni, turklāt grib pārdot produktu (biznesa interese)."},
    {type:"news", pfp:"", src:"@maks_vlogs (240k sekotāju)", author:"influenceris", time:"pirms 3 st.", head:"Šīs kedas mainīja manu dzīvi, ar kodu MAKS20 tev −20%", body:"Neviens man par šo nemaksāja, vienkārši mīlu tās!!", img:"tag", shares:"#ad paslēpts komentāros", tools:{o:"Tā pati reklāma ar tiem pašiem vārdiem ir vēl 6 influenceriem.", r:"Komentāros paslēpts #ad: tā ir apmaksāta sadarbība.", g:"Google: zīmola kampaņa ar influenceriem."}, v:"j", kind:3, ex:"Sponsorēts saturs, kas izliekas par personīgu viedokli. Nav viltus ziņa, bet jāsaprot, ka tā ir reklāma."},
    {type:"news", pfp:"eye", src:"Patiesība_LV_8821", author:"anonīms", time:"pirms 40 min", head:"Viņi slepeni plāno izslēgt internetu brīvdienās. Mostieties!", body:"Es zinu no iekšējiem avotiem. Mediji klusē, jo viņi visi ir nopirkti. Sūti visiem draugiem!", img:"globe", shares:"9 900 dalīšanas · daudzi konti bez bildēm", tools:{o:"Neviens neziņo. Dalītāji pārsvarā ir jauni konti bez bildēm.", r:"Konts izveidots pirms 5 dienām, publicē 300 ierakstu dienā.", g:"Google: nav neviena pierādījuma."}, v:"v", kind:5, ex:"Konspirācijas teorija: “slepeni”, “mediji klusē”, nav pierādījumu. Izplata boti."},
    {type:"news", pfp:"award", src:"Jaunsardzes centrs", verified:true, author:"oficiālais konts", time:"pirms 2 dienām", head:"Pieteikšanās pavasara sacensībām atvērta līdz 1. martam", body:"Nolikums un pieteikšanās forma pieejama oficiālajā mājaslapā.", img:"award", shares:"320 dalīšanas", tools:{o:"Tas pats publicēts oficiālajā mājaslapā.", r:"Verificēts oficiāls iestādes konts.", g:"Google: oficiālā lapa ar nolikumu."}, v:"u", kind:0, ex:"Oficiāls, verificēts avots, un informācija sakrīt ar oficiālo mājaslapu."},
    {type:"news", pfp:"alert", src:"Militārās_Ziņas_NOW", author:"nav", time:"pirms 20 min", head:"ŠOKS! Ārvalstu karaspēks jau pie mūsu robežas, valdība bēg!", body:"Video pierāda visu. Paņem naudu no bankas, kamēr vēl var!", img:"video", shares:"31 000 dalīšanas", tools:{o:"Oficiālie avoti un lieli mediji to neapstiprina.", r:"Konts publicē tikai emocionālus, biedējošus video.", g:"Google attēlu meklēšana: video ir no citas valsts, filmēts pirms 10 gadiem."}, v:"v", kind:2, ex:"Propaganda: mērķis ir radīt paniku un neuzticību. Vecs video izrauts no konteksta."},
    {type:"news", pfp:"message", src:"Draugs pārsūtīja WhatsApp", author:"“kāds teica”", time:"pirms 5 min", head:"Rīt skolā nebūs stundu, jo plīsušas caurules!", body:"Ekrānšāviņš bez datuma, nav zināms, kas to sākotnēji rakstīja.", img:"phone", shares:"pārsūtīts daudzas reizes", tools:{o:"E-klasē un skolas lapā nekas nav paziņots.", r:"Avots nezināms: “kāds teica”.", g:"Google: nekā."}, v:"j", kind:6, ex:"Baumas: nav avota, bet nav arī skaidrs, ka nepatiesi. Pareizi ir pārbaudīt oficiālajā kanālā (e-klasē) un nepārsūtīt tālāk."},
    {type:"mc", only:"analitikis", q:"<span class='tag'>Analītiķa uzdevums</span><br>Militārās ziņas video ir aizdomīgs. Kā vislabāk pārbaudīt, <b>no kurienes nāk attēls vai video</b>?", opts:["Paskatīties, cik tam ir “patīk”","Reversā attēlu meklēšana (Google Lens, TinEye) un datuma salīdzināšana","Pajautāt komentāros","Ja video ir kvalitatīvs, tas ir īsts"], ok:[1], pts:15, ex:"Reversā attēlu meklēšana parāda, kur un kad attēls parādījās pirmo reizi. Bieži “jaunas” bildes ir vecas un no citas vietas."},
    {type:"code", id:"K1", title:"Ziņo štābam", pts:25, todo:["Aizej pie instruktora (pieaugušā).","Nosauc <b>vienu viltus ziņu</b> no plūsmas.","Pastāsti <b>2 pazīmes</b>, pēc kurām to atpazini.","Saņem instruktora <b>parakstu-kodu</b>."]}
  ]},
{ id:"m3", i:"fingerprint", n:"Digitālās pēdas", min:12, at:28, role:"izluks",
  d:"Cik daudz var uzzināt par cilvēku no viņa profila? Un kā sevi pasargāt?",
  steps:[
    {type:"brief", title:"Izlūkošana: kas paliek internetā?", html:`<p>Šis ir izdomāts publisks profils. Izpēti ierakstus kā izlūks un atbildi, ko par šo cilvēku var uzzināt <b>svešinieks</b>.</p><p class="mut small">Mērķis nav kādu izspiegot, bet saprast, kādas pēdas atstājam paši.</p>`},
    {type:"osint", prof:{n:"Rihards K.", h:"@rihha_2012", bio:"spēles · futbols · dzīvoju šeit un tagad"}, feed:[
      {i:"school", t:"1. septembris! Vējiņu 2. pamatskola, 7.b klase", m:"1. sept."},
      {i:"paw",    t:"Manam sunim Bruno šodien 3 gadi, labākais draugs!", m:"12. okt."},
      {i:"bike",   t:"Jaunais ritenis pie mājas! (bildē redzama māja ar numuru <b>Lazdu iela 15</b>)", m:"3. nov."},
      {i:"plane",  t:"Rīt visa ģimene lidojam uz 2 nedēļām uz Ēģipti! Māja tukša, haha", m:"vakar"},
      {i:"gift",   t:"Atgādinu, ka dzimšanas diena 14. maijā, gaidu dāvanas", m:"maijs"}
    ], qs:[
      {q:"Kurā skolā un klasē mācās Rihards?", opts:["Nav iespējams uzzināt","Vējiņu 2. pamatskola, 7.b","Rīgas 1. ģimnāzija, 9.a"], ok:1},
      {q:"Kā sauc viņa suni? Kāpēc tas var būt bīstami?", opts:["Bruno. Mājdzīvnieku vārdus bieži izmanto parolēs un drošības jautājumos","Bruno. Tas nav bīstami","Suņa nav"], ok:0},
      {q:"Kur viņš dzīvo?", opts:["Nav zināms","Lazdu ielā 15 (no bildes)","Ēģiptē"], ok:1},
      {q:"Kāpēc ieraksts par ceļojumu ir īpaši bīstams?", opts:["Nav bīstams, visi tā dara","Kopā ar adresi tas pasaka, kad māja ir tukša","Draugi kļūs greizsirdīgi"], ok:1}
    ], pts:10},
    {type:"toggles", title:"Labo savu profilu", intro:"Iestati savu (izdomāto) profilu droši. Pārslēdz katru iestatījumu pareizajā stāvoklī.", start:[true,true,false,true,false,false,true], items:[
      {t:"Profils redzams visiem (publisks)", want:false, why:"Labāk tikai draugiem."},
      {t:"Rādīt manu atrašanās vietu ierakstos", want:false, why:"Atklāj, kur tu esi un kur dzīvo."},
      {t:"Divpakāpju autentifikācija (2FA)", want:true, why:"Pat ja parole nopludināta, kontu nevar viegli uzlauzt."},
      {t:"Ļaut citiem mani atzīmēt bez apstiprinājuma", want:false, why:"Tu kontrolē, kur parādās tavs vārds."},
      {t:"Rādīt tālruņa numuru profilā", want:false, why:"Svešiniekiem nevajag tavu numuru."},
      {t:"Ziņas drīkst sūtīt tikai draugi", want:true, why:"Mazāk krāpnieku un svešinieku."},
      {t:"Brīdināt par pieteikšanos no jaunas ierīces", want:true, why:"Uzzināsi, ja kāds mēģina ielauzties."}
    ], pts:5},
    {type:"mc", only:"izluks", multi:true, q:"<span class='tag'>Izlūka uzdevums</span><br>Kas <b>fotogrāfijā</b> var nodot tavu atrašanās vietu? <span class='mut'>(visas pareizās)</span>", opts:["Mājas numurs vai ielas nosaukums","Skolas logo uz formas vai somas","Automašīnas numurzīme","Mākoņi debesīs","Atrašanās vieta (GPS) bildes datos","Skats pa logu uz pazīstamu ēku"], ok:[0,1,2,4,5], pts:15, ex:"Izlūki skatās uz detaļām: numuri, logo, zīmes, skati un GPS dati bildē. Pirms publicē, apskati fonu!"},
    {type:"mc", q:"Kura parole ir <b>visdrošākā</b>?", opts:["Bruno2012","rihards14maijs","Zils-Velosipēds-Lec-7-Mākoņos!","123456789"], ok:[2], pts:10, ex:"Gara frāze no nesaistītiem vārdiem, ar simboliem. Nekad neizmanto mājdzīvnieka vārdu, dzimšanas dienu vai vārdu, ko var atrast tavā profilā!"}
  ]},
{ id:"m4", i:"bot", n:"Botu medības", min:7, at:40, role:"mednieks",
  d:"Atrodi botus un viltus profilus starp īstiem kontiem.",
  steps:[
    {type:"bots", title:"Kuri konti ir boti vai viltus profili?", intro:"Pieskaries kontiem, kas, tavuprāt, ir <b>boti vai viltus identitātes</b>. Pazīmes: jauns konts, nereāli daudz ierakstu, nav bildes, cipari vārdā, viens un tas pats teksts.", accs:[
      {pfp:"user", n:"user8847261", c:"Izveidots pirms 3 dienām", p:"410 ieraksti/dienā", f:"2 sekotāji · seko 4 900", s:"“Šī ir PATIESĪBA!!! bit.ly/x9k” (tas pats teksts 300×)", bot:true, why:"Cipari vārdā, nav bildes, nereāls ierakstu skaits, viens un tas pats teksts."},
      {pfp:"book", n:"Vējiņu bibliotēka", c:"Izveidots 2014", p:"1 ieraksts/nedēļā", f:"1 200 sekotāju", s:"“Sestdien bērnu lasījumi plkst. 11:00!”", bot:false, why:"Ilgi pastāvošs iestādes konts ar normālu aktivitāti."},
      {pfp:"", n:"Laura_Liepa_real_77", c:"Izveidots pirms 2 nedēļām", p:"200 komentāri/dienā", f:"0 kopīgu draugu", s:"“Sveiks, smuks profils, uzraksti man privāti”", bot:true, why:"Nozagta modeles bilde, “real” un cipari nosaukumā, raksta svešiniekiem. Klasiska viltus identitāte."},
      {pfp:"", n:"Andris Treneris", c:"Izveidots 2019", p:"3 ieraksti/nedēļā", f:"340 sekotāju · 12 kopīgi draugi", s:"“Treniņš pārcelts uz 18:00, līdzi ūdeni!”", bot:false, why:"Pazīstams cilvēks, kopīgi draugi, normāla aktivitāte."},
      {pfp:"repeat", n:"Patriots_LV_2291", c:"Izveidots pirms 5 dienām", p:"280 ieraksti/dienā", f:"15 sekotāju · seko 6 000", s:"Tikai dala vienas lapas ziņas, nekad nekomentē pats", bot:true, why:"Masveida dalīšana, jauns konts, nav personīga satura: koordinēta kampaņa."},
      {pfp:"", n:"Kate Zīmē", c:"Izveidots 2021", p:"2 ieraksti/nedēļā", f:"860 sekotāju", s:"Savi zīmējumi, atbild uz komentāriem", bot:false, why:"Oriģināls saturs, dialogs ar sekotājiem."}
    ], pts:10},
    {type:"mc", only:"mednieks", q:"<span class='tag'>Botu mednieka uzdevums</span><br>40 dažādi konti 2 minūšu laikā publicēja <b>vārds vārdā vienādu</b> komentāru zem ziņas. Kas tas visticamāk ir?", opts:["Sakritība, cilvēki domā līdzīgi","Koordinēta botu kampaņa (botu tīkls)","Populārs mēms","Ziņu portāla kļūda"], ok:[1], pts:15, ex:"Vienāds teksts, daudz kontu un īss laiks ir botu tīkla pazīme. Mērķis ir radīt ilūziju, ka “visi tā domā”."},
    {type:"mc", multi:true, q:"Ko darīt, ja atrodi botu vai viltus profilu?", opts:["Ziņot platformai ar ziņošanas rīku","Nedalīt tā saturu","Strīdēties ar to komentāros","Bloķēt","Nosūtīt tam savu tālruņa numuru"], ok:[0,1,3], pts:10, ex:"Izmanto ziņošanas rīkus, bloķē, nedali. Strīdi ar botu tikai palielina tā redzamību."}
  ]},
{ id:"m5", i:"messages", n:"Komentāru sargs", min:12, at:47, role:"moderators",
  d:"Moderē komentārus, atbildi pieklājīgi un uzraksti labu komentāru.",
  steps:[
    {type:"brief", title:"N-etiķete: komentēšanas pamatprincipi", html:`<ul><li><b>Esi pieklājīgs</b>, ciena citus.</li><li><b>Ja nevari pateikt “sejā”, nesaki arī internetā.</b> Tur ir spēkā tie paši LR likumi.</li><li><b>Domā, tad dari.</b> Internets atceras visu.</li><li><b>Aizdomīga ziņa?</b> Nekomentē, ziņo!</li><li><b>Pastāsti</b>, ja kaut kas nelabs notiek ar tevi vai blakus esošo.</li><li><b>Neveido viltus profilus.</b></li></ul>`},
    {type:"comments", post:{pfp:"compass", src:"Vējiņu Ziņas", head:"Vējiņu jaunsargi uzvarēja reģiona orientēšanās sacensībās!"}, items:[
      {who:"Inese", t:"Apsveicu! Lieliski pastrādāts!", ok:["ok"], ex:"Pozitīvs, pieklājīgs komentārs."},
      {who:"xXx_gamer", t:"tie jaunsargi visi lūzeri haha", ok:["skip","rep"], ex:"Provokācija. Neiesaisties strīdā vai ziņo, ja tas ir aizvainojoši."},
      {who:"Jānis_V", t:"Sacensības bija sarunātas, uzvarētāji bija zināmi jau iepriekš, man draugs teica", ok:["re","skip"], ex:"Baumas bez avota. Var pieklājīgi pajautāt pēc avota vai neiesaistīties."},
      {who:"Balvas_LV_99", t:"SPIED TE un laimē iPhone jaunsargiem!!! bit.ly/fr33", ok:["rep"], ex:"Krāpniecība vai bots. Ziņo un nespied saiti!"},
      {who:"anonīms_123", t:"Markus no 7.b, tu esi resns, labāk paliec mājās", ok:["rep"], ex:"Personisks aizvainojums, ņirgāšanās. Ziņo platformai UN pastāsti pieaugušajam."},
      {who:"Elza", t:"Kā var pieteikties jaunsargos?", ok:["re"], ex:"Patiess jautājums. Pieklājīga atbilde palīdz!"},
      {who:"Linda M.", t:"Lepojos ar savu meitu, kura bija komandā!", ok:["ok"], ex:"Pozitīvs komentārs."}
    ], pts:8},
    {type:"mc", only:"moderators", multi:true, q:"<span class='tag'>Moderatora uzdevums</span><br>Kāds komentārā publicēja <b>cita jaunsarga tālruņa numuru un adresi</b>. Ko dari? <span class='mut'>(visas pareizās)</span>", opts:["Ziņoju platformai: personas datu publicēšana","Pastāstu pieaugušajam vai instruktoram","Brīdinu cietušo privāti","Pārsūtu draugiem, lai visi zina","Atbildu ar viņa adresi pretī"], ok:[0,1,2], pts:15, ex:"Citu personas datu publicēšana ir nopietns pārkāpums. Ziņo, pastāsti pieaugušajam un brīdini cietušo, bet neizplati tālāk."},
    {type:"mc", q:"Kā vislabāk atbildēt uz komentāru <i>“Sacensības bija sarunātas, man draugs teica”</i>?", opts:["Tu esi melis un skaudīgs!!!","Vai ir kāds avots vai pierādījums? Rezultāti un tiesnešu protokoli ir publicēti sacensību lapā.","Ha ha ha, klauns","Pats tāds, ej prom no šejienes"], ok:[1], pts:10, ex:"Mierīgi, ar faktiem un avotu. Bez apvainojumiem."},
    {type:"build", title:"Uzraksti labu komentāru", intro:"Izvēlies <b>3 frāzes</b>, no kurām sanāk pieklājīgs, noderīgs komentārs zem ziņas par sacensībām.", chips:[
      {t:"Apsveicu komandu ar uzvaru!",g:true},{t:"Tie citi bija vienkārši vāji, haha",g:false},
      {t:"Redzams, ka daudz trenējāties.",g:true},{t:"Nākamreiz noteikti būšu skatītājos!",g:true},
      {t:"Tiesneši bija nopirkti, visi zina",g:false},{t:"Atzīmēju @Markus, lai viņš redz, ka nav komandā haha",g:false},
      {t:"Paldies organizatoriem!",g:true}
    ], need:3, pts:6}
  ]},
{ id:"m6", i:"siren", n:"Trauksmes signāls", min:7, at:59,
  d:"Klases čatā notiek ņirgāšanās. Ko tu dari? Ziņo pieaugušajam.",
  steps:[
    {type:"mc", multi:true, chat:{title:"7.b klases čats · 28 dalībnieki", msgs:[
      ["Toms","skatieties ko es uztaisīju, ha ha <br><span class='mut'>[rediģēta Markusa bilde ar ņirgājošu parakstu]</span>"],
      ["Elīna","hahahaha"],
      ["Kristers","es uztaisīju profilu @markuss_resnais, sekojiet"],
      ["Markuss","lūdzu izdzēsiet..."],
      ["Toms","nē, tagad sūtīšu arī 8. klasei"]]},
     q:"Ko tu dari? <span class='mut'>(izvēlies visas pareizās darbības)</span>", opts:["Nepārsūtu bildi tālāk un nesmejos līdzi","Saglabāju ekrānuzņēmumu kā pierādījumu","Uzrakstu Markusam privāti, ka esmu viņa pusē","Pastāstu pieaugušajam (vecākiem, skolotājam, instruktoram)","Ziņoju platformai par viltus profilu","Atbildu Tomam ar vēl rupjāku apvainojumu","Izdzēšu čatu un izliekos, ka neko neredzēju"], ok:[0,1,2,3,4], pts:20, ex:"Galvenais ir neatstāt kā ir. Neizplati, saglabā pierādījumus, atbalsti cietušo, pastāsti pieaugušajam un ziņo platformai. Viltus profila veidošana un ņirgāšanās var būt arī likumpārkāpums."},
    {type:"code", id:"K2", title:"Pastāsti pieaugušajam", pts:30, todo:["Aizej pie instruktora kā pie <b>uzticama pieaugušā</b>.","Īsi izstāsti: <b>kas notika</b>, <b>kur</b> (kurā čatā/platformā) un <b>ko tu jau izdarīji</b>.","Instruktors iedos <b>parakstu-kodu</b>."]}
  ]},
{ id:"m7", i:"key", n:"Komandas operācija: VAIROGS", min:7, at:66, team:true,
  d:"Savāciet visu lomu atslēgas vārdus un aktivizējiet komandas vairogu.",
  steps:[
    {type:"final", pts:40},
    {type:"code", id:"K3", title:"Komandas ziņojums štābam", pts:30, todo:["<b>Visa komanda kopā</b> dodas pie instruktora.","Vienā balsī nosauciet vairoga devīzi (4 vārdi).","Katrs pasaka <b>vienu lietu</b>, ko šodien iemācījās.","Instruktors iedod fināla kodu."]}
  ]},
{ id:"m8", i:"target", n:"Kontrole", min:5, at:73, ctrl:true,
  d:"3 kontroljautājumi no nodarbības plāna.",
  steps:[
    {type:"mc", q:"<span class='tag'>J1</span><br>Kas ir medijpratība?", opts:["Cilvēka prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju","Prasme veidot video sociālajiem tīkliem","Mediju likumu zināšanas"], ok:[0], pts:10, ex:"A1: Medijpratība ir cilvēka prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju."},
    {type:"mc", multi:true, q:"<span class='tag'>J2</span><br>Galvenās motivācijas maldinošu ziņu veidošanā? (vismaz 2)", opts:["Politiskās intereses","Garlaicība skolā","Biznesa intereses","Popularitāte, slava","Laikapstākļi"], ok:[0,2,3], pts:10, ex:"A2: politiskās intereses, biznesa intereses, popularitāte un slava."},
    {type:"mc", multi:true, q:"<span class='tag'>J3</span><br>Komentēšanas pamatprincipi internetā? (vismaz 3)", opts:["Esi pieklājīgs, ciena citus","Ja nevari pateikt “sejā”, nesaki arī internetā","Anonīmi drīkst rakstīt jebko","Domā, tad dari: internets atceras visu","Aizdomīgu ziņu nekomentē, bet ziņo","Viltus profils ir labs veids, kā aizsargāties"], ok:[0,1,3,4], pts:10, ex:"A3: pieklājība, “ja nevari pateikt sejā”, domā, tad dari, ziņo par aizdomīgo, pastāsti, ja notiek kas nelabs, neveido viltus profilus."}
  ]}
];

/* ---------- PĒKŠŅĀS TRAUKSMES ----------
   Uznirst noteiktā minūtē no pievienošanās brīža. Katrs komandas dalībnieks
   redz tikai savu daļu (pēc lomas #1–#4). Atrisināt var tikai sarunājoties.
   Pilni punkti pirmajās 20 sekundēs, līdz 1 minūtei punkti samazinās (līdz 30%),
   pēc 1 minūtes uzbrukums izdodas (0 XP) un kodu vairs nevar ievadīt. */
const SIGNALS = [
  {id:"S1", at:20, type:"digits", i:"lock", title:"Konta uzlaušana!", pts:25,
   story:"Kāds mēģina ielauzties jūsu komandas kontā! Lai to bloķētu, vajag 4 ciparu <b>2FA kodu</b>. Katram no jums ir <b>viens cipars</b>."},
  {id:"S2", at:44, type:"digits", i:"bot", title:"Botu uzbrukums!", pts:25,
   story:"Botu tīkls appludina jūsu komandas ierakstu ar mēstulēm! Aktivizējiet <b>filtru</b>: katram ir viens filtra koda cipars."},
  {id:"S3", at:62, type:"clues", i:"newspaper", title:"Viltus ziņa izplatās!", pts:30,
   story:"Pa skolu izplatās viltus ziņa. To sāka viens no trim kontiem. Katram no jums ir <b>viena norāde</b>. Salieciet tās kopā!",
   q:"Kurš konts sāka izplatīt viltus ziņu?",
   opts:["Ziņu_Kurjers","Info_Vējiņi_2291","Anna_B_88"], ok:1,
   clues:["Viltus ziņu izplatītāja konts izveidots <b>šomēnes</b>. (Ziņu_Kurjers un Info_Vējiņi_2291 abi ir izveidoti šomēnes, Anna_B_88 ir no 2019.)",
          "Izplatītāja vārdā <b>ir cipari</b>.",
          "Izplatītājam <b>nav profila bildes</b>. (Ziņu_Kurjers un Info_Vējiņi_2291 nav bildes, Anna_B_88 ir.)",
          "Izplatītājs <b>nav</b> konts ar nosaukumu “Ziņu_Kurjers”, tas ir zināms ziņu portāls."]}
];
