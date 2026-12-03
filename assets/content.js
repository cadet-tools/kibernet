/* =========================================================
   KIBERNET · Operācija “Signāls” — saturs (2. versija)
   Jaunsardzes nodarbība H.4.1. Medijpratība, n-etiķete, komentāri internetā
   Visi avoti, profili, konti un ziņas ir izdomāti mācību vajadzībām.

   Spēles uzbūve:
   - Kopīgās misijas (2–4): katra loma redz SAVU pierādījumu daļu.
     Pareizi atbildēt var tikai, ja komanda sarunājas.
   - Specialitātes misija (5): katrai lomai savi uzdevumi. Kam ir 2 lomas,
     tas pilda abu lomu uzdevumus.
   - Kļūda maksā punktus, atbilde jāpamato.
   - Trauksmes pēc pasaules pulksteņa: ik 5 minūtes (16 reizes 80 minūtēs), visiem vienlaikus.
   ========================================================= */
"use strict";
const CFG = {
  instrPin: "1918",     // instruktora PIN (panelim un katra koda atklāšanai)
  salt: "CADET-H41",    // sāls kodu ģenerēšanai (nomainot mainās visi kodi)
  lessonMin: 80,
  endWipeMin: 10,
  keyPenalty: 50,       // XP sods, ja atslēgas vārdu iedod instruktors (ar PIN dalībnieka telefonā)
  keyRetries: 1,        // cik reizes var atkārtot savas lomas uzdevumus, lai nopelnītu atslēgu       // pēc visu misiju pabeigšanas ierīce pati notīrās pēc 10 min (var pieslēgties nākamais)
  alarmEvery: 5,        // trauksme ik pēc 5 min pēc pasaules pulksteņa (= 16 reizes 80 min). Punkti par trauksmi mērogojas, lai kopsumma paliek līdzsvarā.
  alarmFull: 20,        // sekundes pilniem punktiem
  alarmMax: 60          // sekundes, līdz kurām trauksmi var atvairīt
};

const TEAMS = [
  {id:"vilki",  n:"Vilki",  l:"V", c:"#ff6b3d"},
  {id:"ergli",  n:"Ērgļi",  l:"Ē", c:"#ffd23f"},
  {id:"lusi",   n:"Lūši",   l:"L", c:"#3ef0ff"},
  {id:"laci",   n:"Lāči",   l:"Ā", c:"#b06bff"},
  {id:"lapsas", n:"Lapsas", l:"F", c:"#ff4fa3"},
  {id:"bebri",  n:"Bebri",  l:"B", c:"#7dff8a"}
];
/* ev = kāda veida pierādījumus loma redz kopīgajās misijās */
const ROLES = [
  {id:"analitikis", n:"Analītiķis",    i:"search", ev:"Avota pārbaude",       no:1, frag:"PĀRBAUDI",
   d:"Pārbauda avotus: kas publicēja, vai ir autors un redakcija. Specialitāte: manipulāciju detektors."},
  {id:"izluks",     n:"Izlūks",        i:"radar",  ev:"Izcelsmes pārbaude",   no:2, frag:"SARGĀ",
   d:"Meklē izcelsmi: kas vēl ziņo, no kurienes attēls, kur tas uzņemts. Specialitāte: ģeolokācija."},
  {id:"mednieks",   n:"Botu mednieks", i:"bot",    ev:"Kontu analīze",        no:3, frag:"ATMASKO",
   d:"Analizē kontus: kas dala, cik bieži, vai tie nav boti. Specialitāte: botu tīkls."},
  {id:"moderators", n:"Moderators",    i:"shield", ev:"Komentāri un reakcijas", no:4, frag:"CIENI",
   d:"Lasa komentārus un reakcijas, zina kopienas noteikumus. Specialitāte: komentāru tiesa."}
];
const RANKS = [
  {xp:0,   n:"Rekrūts",          u:"Pamata korpuss"},
  {xp:90,  n:"Novērotājs",       u:"Skenēšanas vizieris"},
  {xp:200, n:"Sargs",            u:"Signāla antena un emblēma"},
  {xp:320, n:"Kibersargs",       u:"Plecu bruņas un vairogs"},
  {xp:440, n:"Tīkla meistars",   u:"Enerģijas aura un apmetnis"},
  {xp:560, n:"Leģenda",          u:"Orbitālie satelīti un kronis"}
];
const KINDS = ["Patiesa ziņa","Click-bait / pārspīlēts virsraksts","Propaganda","Sponsorēts saturs","Pseidozinātne","Konspirācijas teorija","Baumas","Satīra","Izrauts no konteksta"];
const VERDICTS = [["u","checkcircle","Uzticama"],["m","alert","Maldinoša"],["v","xcircle","Viltus"]];
/* Pamatojuma pazīmes ziņu vērtēšanai */
const SIGNS = [
  "Avots nav uzticams vai nav zināms",
  "Avots ir zināms un atbildīgs (redakcija, autors)",
  "Neviens cits uzticams avots to neapstiprina",
  "To apstiprina vairāki neatkarīgi avoti",
  "Attēls, video vai citāts izrauts no konteksta",
  "Izplata jauni vai aizdomīgi konti (boti)",
  "Komentāros cilvēki atmasko vai labo",
  "Virsraksts pārspīlē vai neatbilst saturam",
  "Tā ir reklāma vai satīra, nevis ziņa"
];
const ACTS = [
  {id:"ok",   n:"Atstāt",   i:"thumbsup"},
  {id:"re",   n:"Atbildēt", i:"reply"},
  {id:"rep",  n:"Ziņot",    i:"flag"},
  {id:"skip", n:"Neiesaistīties", i:"eyeoff"}
];
const CODES = [
  {id:"K1", n:"Ziņo štābam",          d:"Jaunsargs nosauc vienu viltus vai maldinošu ziņu un 2 pierādījumus, ko komanda atrada."},
  {id:"K2", n:"Pastāsti pieaugušajam", d:"Jaunsargs izstāsta par ņirgāšanos čatā: kas notika, kur, ko jau izdarīja."},
  {id:"K3", n:"Komandas ziņojums",    d:"Visa komanda kopā nosauc devīzi, katrs pasaka vienu iemācīto lietu."}
];

/* ---------- palīgs: ziņa ar pierādījumiem pa lomām ---------- */
function NEWS(o){
  return {type:"jig", kicker:"Ziņa plūsmā", news:o,
    ev:o.ev, ex:o.ex,
    qs:[
      {q:"Tavs vērtējums", kind:"verdict", opts:VERDICTS.map(v=>v[2]), ok:[VERDICTS.findIndex(v=>v[0]===o.v)], pts:10},
      {q:"Ziņas tips", kind:"chips", opts:KINDS, ok:[o.kind], pts:5},
      {q:"Pamato: kuras pazīmes to pierāda? <span class='mut'>(visas, kas atbilst)</span>", multi:true, opts:SIGNS, ok:o.just, pts:3*o.just.length}
    ]};
}

/* =========================================================
   MISIJAS
   ========================================================= */
const MISSIONS = [
{ id:"m1", i:"broadcast", n:"Brīfings: informācijas vide", min:6, perRole:1,
  d:"Pamatjēdzieni. Uzmanies: kļūda maksā punktus!",
  steps:[
    {type:"brief", title:"Operācija SIGNĀLS", html:`<p>Vējiņciema informācijas telpā sācies uzbrukums: viltus ziņas, boti, naids komentāros.</p>
      <p><b>Svarīgi:</b> kopīgajās misijās <b>katra loma redz tikai savu pierādījumu daļu</b>. Citu lomu kartītes ir slēgtas. Lai atbildētu pareizi, <b>jārunā ar komandu</b>.</p>
      <p class="mut small">Kļūda atņem punktus. Pamatojums jāizvēlas pašam. Steigties nevajag, vajag sarunāties.</p>`},
    /* ---- katrai lomai savs ievads un jautājums ---- */
    {type:"brief", only:"analitikis", title:"Tava loma: Analītiķis", html:`<p>Tu esi komandas <b>avotu pārbaudītājs</b>. Kopīgajās misijās tikai tu redzēsi, <b>kas publicēja ziņu</b>: vai ir autors, redakcija, kontakti, vai lapa nav satīra vai reklāma.</p><p>Tava atbildība: <b>pastāstīt to komandai</b>. Bez tavas informācijas viņi var kļūdīties.</p>`},
    {type:"mc", only:"analitikis", q:"<span class='tag'>Analītiķa jautājums</span><br>Kura pazīme visvairāk liecina par <b>uzticamu avotu</b>?", opts:["Norādīts autors, redakcija un kontakti","Daudz izsaukuma zīmju virsrakstā","Ziņu dalījuši tūkstošiem cilvēku","Lapai ir skaists dizains"], ok:[0], pts:8, ex:"Atbildīgs avots ir tas, kurš paraksta savu darbu un ir sasniedzams."},
    {type:"brief", only:"izluks", title:"Tava loma: Izlūks", html:`<p>Tu esi komandas <b>izcelsmes meklētājs</b>. Kopīgajās misijās tikai tu redzēsi, <b>kas vēl par to ziņo</b>, no kurienes ir attēls un kur tas uzņemts.</p><p>Tava atbildība: <b>pastāstīt to komandai</b>. Bieži tieši izcelsme atmasko viltu.</p>`},
    {type:"mc", only:"izluks", q:"<span class='tag'>Izlūka jautājums</span><br>Kā vislabāk pārbaudīt, vai “jaunais” foto nav vecs?", opts:["Reversā attēlu meklēšana (Google Lens, TinEye)","Paskatīties, cik tam “patīk”","Palielināt bildi","Pajautāt komentāros"], ok:[0], pts:8, ex:"Reversā meklēšana parāda, kur un kad attēls parādījās pirmo reizi."},
    {type:"brief", only:"mednieks", title:"Tava loma: Botu mednieks", html:`<p>Tu esi komandas <b>kontu analītiķis</b>. Kopīgajās misijās tikai tu redzēsi, <b>kas un kā ziņu dala</b>: jauni konti, vienādi teksti, nereāla aktivitāte.</p><p>Tava atbildība: <b>pastāstīt to komandai</b>. Ja ziņu pūš boti, tas ir svarīgs pierādījums.</p>`},
    {type:"mc", only:"mednieks", q:"<span class='tag'>Botu mednieka jautājums</span><br>Kura pazīme <b>visvairāk</b> liecina par botu?", opts:["Simtiem gandrīz vienādu ierakstu dienā","Konts ir jauns","Kontam maz sekotāju","Konts raksta angliski"], ok:[0], pts:8, ex:"Viena pati jauna konta pazīme neko nepierāda. Masveida vienādi ieraksti gan ir tipiski botam."},
    {type:"brief", only:"moderators", title:"Tava loma: Moderators", html:`<p>Tu esi komandas <b>komentāru lasītājs</b>. Kopīgajās misijās tikai tu redzēsi, <b>ko raksta komentāros</b>: vai kāds jau atmaskojis ziņu, vai tur ir naids vai personas dati.</p><p>Tava atbildība: <b>pastāstīt to komandai</b>. Komentāri bieži atklāj patiesību ātrāk par rakstu.</p>`},
    {type:"mc", only:"moderators", q:"<span class='tag'>Moderatora jautājums</span><br>Kas no šī komentāros ir <b>atļauts</b>?", opts:["Pieklājīga kritika ar argumentiem","Cita cilvēka tālruņa numurs","Apvainojums, ja cilvēks to “pelnījis”","Saite uz viltus profilu"], ok:[0], pts:8, ex:"Kritika ir atļauta, ja tā ir pieklājīga. Personas dati, apvainojumi un viltus profili nav."},
    {type:"mc", q:"Kas ir <b>medijpratība</b>?", opts:["Prasme ātri atrast jebkuru informāciju internetā","Prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju","Zināšanas par mediju likumiem","Prasme veidot populāru saturu"], ok:[1], pts:10, ex:"Medijpratība ir prasme lietot medijus un kritiski izvērtēt informāciju. Ātri atrast vēl nenozīmē pārbaudīt."},
    {type:"mc", multi:true, q:"Kāpēc viltus ziņas bieži izplatās <b>ātrāk</b> nekā patiesas? <span class='mut'>(visas pareizās)</span>", opts:["Tās izraisa spēcīgas emocijas (bailes, dusmas)","Cilvēki dalās, neizlasījuši rakstu līdz galam","Tās vienmēr publicē lieli mediji","Boti tās mākslīgi pastiprina","Tās ir īsākas, tāpēc patiesākas"], ok:[0,1,3], pts:15, ex:"Emocijas, dalīšanās bez lasīšanas un boti padara viltus ziņas “lipīgas”."},
    {type:"mc", q:"Kas ir <b>propaganda</b>?", opts:["Jebkura reklāma","Mērķtiecīga informācijas izplatīšana, lai ietekmētu cilvēku uzskatus un rīcību, bieži vienpusēji","Kļūda ziņā","Satīrisks raksts"], ok:[1], pts:10, ex:"Propaganda apzināti ietekmē uzskatus, bieži izmantojot emocijas un daļēju patiesību."},
    {type:"mc", multi:true, q:"Kādas ir galvenās <b>motivācijas</b> maldinošu ziņu veidošanai?", opts:["Politiskās intereses","Biznesa intereses","Popularitāte un slava","Vēlme izglītot","Nejauša kļūda tastatūrā"], ok:[0,1,2], pts:15, ex:"Politiskās intereses, biznesa intereses, popularitāte un slava."}
  ]},

{ id:"m2", i:"newspaper", n:"Ziņu plūsma", min:16, team:true,
  d:"6 ziņas. Katra loma redz savu pierādījumu. Vērtējiet un pamatojiet kopā!",
  steps:[
    {type:"brief", title:"Ziņu plūsma: sadalītie pierādījumi", html:`<p>Katrai ziņai <b>katra loma redz citu pierādījumu</b>:</p>
      <ul><li><b>Analītiķis:</b> avota pārbaude</li><li><b>Izlūks:</b> izcelsme, citi mediji, attēli</li><li><b>Botu mednieks:</b> kas un kā ziņu dala</li><li><b>Moderators:</b> komentāri un reakcijas</li></ul>
      <p>Pastāstiet viens otram savus pierādījumus. Tad katrs izvēlas: <b>vērtējumu</b>, <b>tipu</b> un <b>pamatojumu</b>.</p>
      <p class="mut small">Uzmanību: ne katra skaļa ziņa ir viltus, un ne katrs zināms medijs raksta precīzi.</p>`},
    NEWS({pfp:"newspaper", src:"Ziņu Vārti", meta:"Dace Liepa · šodien 08:40", head:"Pētījums: datorspēles padara jauniešus agresīvus!", body:"Jauns pētījums atklāj saistību starp datorspēlēm un agresiju pusaudžiem.", img:"activity", stats:"2 300 dalīšanas",
      ev:{analitikis:"“Ziņu Vārti” ir reģistrēts medijs ar redakciju. Raksta autore norādīta, saite uz pētījumu ir.",
          izluks:"Oriģinālajā pētījumā piedalījās 40 jaunieši. Autori raksta: “cēloņsakarība NAV pierādīta, saistība ir vāja”.",
          mednieks:"Ziņu dala parasti lietotāji ar sen veidotiem kontiem. Botu pazīmju nav.",
          moderators:"Komentārā psiholoģe raksta: “Virsraksts pārspīlē, pētījums to nesaka.” Komentārs saņēmis 400 “patīk”."},
      v:"m", kind:1, just:[1,7,6], ex:"Avots ir īsts, bet virsraksts pārspīlē pētījumu. Tāpēc ziņa ir <b>maldinoša</b>, nevis viltus."}),
    NEWS({pfp:"sparkles", src:"Kartupeļu Avīze", meta:"redakcija · vakar", head:"Saeima nolemj pārcelt Ziemassvētkus uz jūliju, lai ietaupītu uz apkuri", body:"Deputāti uzskata, ka vasarā dāvanas būs lētākas un sniegavīri izturīgāki.", img:"gift", stats:"15 000 dalīšanas",
      ev:{analitikis:"Lapas aprakstā rakstīts: “Satīrisks izdevums. Visas ziņas ir izdomātas.”",
          izluks:"Neviens cits medijs to neziņo. Saeimas mājaslapā nav nekā par šo.",
          mednieks:"Dala daudzi īsti lietotāji ar smejošām reakcijām. Botu tīkla pazīmju nav.",
          moderators:"Komentāros: “Haha, Kartupeļu Avīze atkal 😂”. Bet daži raksta: “Šausmas, kā viņi var!”"},
      v:"v", kind:7, just:[8,2], ex:"Satīra nav ziņa. Tā nav patiesa, bet tās mērķis ir joks, nevis maldināšana. Problēma rodas, kad cilvēki to dala kā īstu ziņu."}),
    NEWS({pfp:"alert", src:"Rīga_Live_24", meta:"pirms 25 min", head:"TAGAD: plūdi Rīgas centrā, ūdens līdz ceļiem!", body:"Pilsēta slīkst, varas iestādes klusē! Dalies, lai visi zina!", img:"image", stats:"9 800 dalīšanas · 30 min",
      ev:{analitikis:"Konts nav medijs: nav redakcijas, kontaktu vai autora. Izveidots pirms 2 mēnešiem.",
          izluks:"Reversā attēlu meklēšana: foto uzņemts <b>Prāgā 2013. gadā</b>.",
          mednieks:"Pirmajās 30 minūtēs ziņu dalīja 120 jauni konti ar vienādu tekstu.",
          moderators:"Komentārā: “Esmu tagad centrā, viss ir sauss.” Kāds cits ielicis saiti uz 2013. gada rakstu."},
      v:"v", kind:8, just:[0,4,5,6], ex:"Vecs foto no citas valsts, izplata boti, un komentāros tas jau atmaskots. Tā ir <b>viltus</b> ziņa, foto izrauts no konteksta."}),
    NEWS({pfp:"award", src:"Vējiņu Ziņas", meta:"Ilze Bērziņa · šodien 10:15", head:"Neticami! Vējiņu skolēni pārspēj 40 valstu komandas robotikā", body:"Vējiņu 2. pamatskolas komanda ieguva 1. vietu starptautiskajā robotikas olimpiādē.", img:"award", stats:"640 dalīšanas",
      ev:{analitikis:"Reģionāls laikraksts kopš 1995. gada ar redakciju. Autore norādīta.",
          izluks:"To pašu ziņo ministrijas mājaslapa, olimpiādes oficiālā lapa un 3 citi mediji.",
          mednieks:"Dala skolu, pašvaldības un vecāku konti. Botu pazīmju nav.",
          moderators:"Komentāros apsveikumi, neviens neapstrīd faktus."},
      v:"u", kind:0, just:[1,3], ex:"Virsraksts skan skaļi, bet ziņa ir <b>patiesa</b>: to apstiprina vairāki neatkarīgi avoti. Ne katra pārsteidzoša ziņa ir viltus!"}),
    NEWS({pfp:"newspaper", src:"Info-Pulss", meta:"nav autora · pirms 2 st.", head:"Ministrs: “Skolotāji nav vajadzīgi”", body:"Skandalozs izteikums vakardienas diskusijā izraisījis sašutumu.", img:"video", stats:"7 400 dalīšanas",
      ev:{analitikis:"Info-Pulss ir zināms portāls, bet šim rakstam nav autora un nav saites uz pilno ierakstu.",
          izluks:"Pilnajā video ministrs saka: “…bez skolotājiem nekas nav iespējams, tāpēc doma, ka <b>skolotāji nav vajadzīgi</b>, ir absurda.”",
          mednieks:"Ziņu dala daudzi konti, trešdaļa no tiem izveidoti šonedēļ un dala tikai šo vienu saiti.",
          moderators:"Komentāros kāds ielicis saiti uz pilno video, bet augšā ir dusmīgi komentāri bez avotiem."},
      v:"v", kind:8, just:[4,5,6], ex:"Citāts izrauts no konteksta, un nozīme ir apgriezta otrādi. Tāpēc ziņa ir <b>viltus</b>, kaut vārdi patiešām izskanēja."}),
    NEWS({pfp:"heart", src:"VeselīgiDzīvo blogs", meta:"“Dr.” Kalns · vakar", head:"Ārsti iesaka: šis enerģijas dzēriens uzlabo atmiņu kontroldarbos", body:"Tikai viena bundža pirms stundas, un atzīmes uzlabosies! Atlaižu kods: SKOLA10.", img:"zap", stats:"Sponsorēts · 1 200 dalīšanas",
      ev:{analitikis:"Raksta beigās sīkā drukā: “Sadarbībā ar zīmolu X”. “Dr.” Kalns nav atrodams ārstu reģistrā.",
          izluks:"Nav minēts neviens pētījums. Uzticami veselības avoti šādu ieteikumu nesniedz.",
          mednieks:"Ierakstu izplata apmaksāta reklāmas kampaņa (atzīme “Sponsorēts”).",
          moderators:"Komentāros jautā, kur nopirkt. Neviens neapšauba apgalvojumu."},
      v:"v", kind:3, just:[8,0,2], ex:"Reklāma, kas izliekas par ārsta padomu, ar nepatiesu apgalvojumu. Tas ir sponsorēts saturs un <b>viltus</b> veselības padoms."}),
    {type:"code", id:"K1", title:"Ziņo štābam", pts:25, todo:["Aizej pie instruktora (pieaugušā).","Nosauc <b>vienu viltus vai maldinošu ziņu</b>.","Pastāsti <b>2 pierādījumus</b>, ko komanda atrada (no dažādām lomām!).","Saņem instruktora <b>parakstu-kodu</b>."]}
  ]},

{ id:"m3", i:"fingerprint", n:"Digitālās pēdas", min:10, team:true,
  d:"Viens profils, katram citi ieraksti. Kopā uzziniet, cik daudz var atklāt svešinieks.",
  steps:[
    {type:"jig", kicker:"Izlūkošana", title:"Ko par Rihardu var uzzināt svešinieks?",
      profile:{n:"Rihards K.", h:"@rihha_2012", bio:"spēles · futbols · dzīvoju šeit un tagad"},
      ev:{analitikis:`<b>1. sept.:</b> “Vējiņu 2. pamatskola, 7.b klase, sākam!”<br><b>Maijs:</b> “Dzimšanas diena 14. maijā, gaidu dāvanas!”`,
          izluks:`<b>Foto:</b> “Jaunais ritenis pie mājas!” Bildē redzams mājas numurs <b>Lazdu iela 15</b>.<br><b>Foto dati:</b> atrašanās vieta Vējiņi (GPS ieslēgts).`,
          mednieks:`<b>Okt.:</b> “Manam sunim Bruno šodien 3 gadi!”<br><b>Nov.:</b> “Mana parole ir super droša: suņa vārds + mana dzimšanas diena (DDMM). Neviens neuzminēs 😎”`,
          moderators:`<b>Vakar:</b> “Rīt visa ģimene lidojam uz Ēģipti uz 2 nedēļām! Māja tukša, haha”<br><b>Svešinieka komentārs:</b> “Kurā datumā atgriezīsieties? 😉”`},
      qs:[
        {q:"Kāda visticamāk ir Riharda parole?", opts:["Bruno2012","Bruno1405","Rihards1405","Lazdu15"], ok:[1], pts:12},
        {q:"Kur un kad zaglim būtu visvieglāk iekļūt mājā?", opts:["Lazdu ielā 15, nākamās 2 nedēļas","Vējiņu 2. pamatskolā 1. septembrī","Ēģiptē","Nav iespējams noteikt"], ok:[0], pts:12},
        {q:"Kur svešinieks var viņu sagaidīt pēc stundām?", opts:["Pie Vējiņu 2. pamatskolas","Lazdu ielā 15 nākamnedēļ","Lidostā","Futbola laukumā"], ok:[0], pts:8},
        {q:"Kuras lietas Rihardam būtu jāizdzēš vai jāpaslēpj? <span class='mut'>(visas)</span>", multi:true, opts:["Skola un klase","Mājas numurs bildē","GPS atrašanās vieta foto datos","Ceļojuma datumi, kad māja tukša","Stāsts par paroli","Dzimšanas datums","Viņa mīļākā futbola komanda"], ok:[0,1,2,3,4,5], pts:12}
      ],
      ex:"Atsevišķi ieraksti šķiet nevainīgi. Kopā tie atklāj paroli, adresi, skolu un laiku, kad māja ir tukša. Tieši tā strādā īsti krāpnieki: viņi saliek kopā mazas detaļas."},
    {type:"toggles", title:"Palīdzi Rihardam iestatīt profilu", intro:"Rihards saprata, cik daudz par viņu var uzzināt. Viņš negrib slēgt profilu, bet grib to iestatīt gudri. Viņa vēlmes:",
      wishes:["“Gribu, lai arī svešinieki redz manus <b>futbola video</b> un man būtu vairāk sekotāju.”",
              "“Negribu, lai kāds uzzina, <b>kur es dzīvoju</b> vai <b>kad esam prom</b>.”",
              "“Negribu, lai manu kontu <b>uzlauž</b>.”",
              "“Gribu pats izlemt, <b>kur parādās mans vārds</b> un <b>kas man raksta</b>.”"],
      start:[false,true,false,false,true,true,false,true], items:[
      {t:"Profils redzams visiem (publisks)", want:true, why:"1. vēlme: video redz arī svešinieki. Publisks profils nav aizliegts, svarīgi ir, ko tajā rādi."},
      {t:"Rādīt atrašanās vietu ierakstos", want:false, why:"2. vēlme: atrašanās vieta atklāj, kur dzīvo un kur esi tagad."},
      {t:"Divpakāpju autentifikācija (2FA)", want:true, why:"3. vēlme: pat ja paroli uzmin, bez otrā koda kontā netiek."},
      {t:"Ļaut citiem mani atzīmēt bez apstiprinājuma", want:false, why:"4. vēlme: tu pats apstiprini, kur parādās tavs vārds."},
      {t:"Rādīt tālruņa numuru profilā", want:false, why:"2. un 4. vēlme: svešinieki var zvanīt un uzzināt vairāk."},
      {t:"Privātas ziņas drīkst sūtīt tikai tie, kam sekoju", want:true, why:"4. vēlme: tu izlem, kas tev raksta. Sekotāji video var skatīties tāpat."},
      {t:"Brīdināt par pieteikšanos no jaunas ierīces", want:true, why:"3. vēlme: uzzināsi, ja kāds mēģina ielauzties."},
      {t:"Ceļojuma bildes publicēt uzreiz, kamēr esam prom", want:false, why:"2. vēlme: publicē pēc atgriešanās, citādi visi zina, ka māja ir tukša."}
    ], pts:4, ex:"Drošs profils nenozīmē slēgtu profilu. Var būt populārs un publisks, ja nerādi adresi, atrašanās vietu, telefonu un to, kad esi prom, un ja konts ir aizsargāts ar 2FA."},
    {type:"mc", q:"Kura parole ir <b>visdrošākā</b>?", opts:["Bruno1405!","R1h@rds2012","Zils-Velosipēds-Lec-7-Mākoņos","Qwerty!2024#"], ok:[2], pts:10, ex:"Gara frāze no nesaistītiem vārdiem ir gan droša, gan viegli iegaumējama. Parole ar mājdzīvnieka vārdu vai datumu ir vāja, pat ja tai pievieno simbolu."}
  ]},

{ id:"m4", i:"bot", n:"Botu medības", min:8, team:true,
  d:"6 konti. Katra loma redz citu kontu informāciju. Atrodiet botus kopā!",
  steps:[
    {type:"jig", kicker:"Botu medības", title:"Kuri konti ir boti vai viltus profili?",
      accounts:["Ilze_Kalnina","news_lv_0927","Marta.Ozola","Laura_Liepa_real","Vējiņu_Basketbols","Patriots_2291"],
      ev:{analitikis:`<b>Konta izveide:</b><br>A: 2016 · B: pirms 6 dienām · C: pirms 2 nedēļām · D: pirms 3 nedēļām · E: 2018 · F: pirms mēneša`,
          izluks:`<b>Profila bilde (reversā meklēšana):</b><br>A: oriģināla, tā pati seja draugu bildēs · B: nav bildes · C: oriģināla, viņas skolas komandas foto · D: <b>atrasta modeļu aģentūras lapā</b> · E: kluba logo · F: stock foto ar karogu`,
          mednieks:`<b>Aktivitāte:</b><br>A: 2 ieraksti/dienā · B: <b>380/dienā, arī 3:00 naktī</b> · C: 5/dienā · D: 150 komentāri/dienā svešiniekiem · E: 40/dienā tikai spēļu vakaros · F: 200 dalīšanas/dienā, 0 pašu ierakstu`,
          moderators:`<b>Ko raksta:</b><br>A: ceļojumu bildes, sarunas ar draugiem · B: <b>viens un tas pats teksts ar saiti</b> · C: “Sveiki, esmu jauna šeit, mācos 9.b” · D: “Sveiks, smuks profils, uzraksti privāti” · E: spēļu rezultātu tiešraide · F: zem katra raksta “Patiesība!” un vienas lapas saite`},
      qs:[
        {q:"Kuri konti ir boti vai viltus profili? <span class='mut'>(visi)</span>", multi:true, opts:["A · Ilze_Kalnina","B · news_lv_0927","C · Marta.Ozola","D · Laura_Liepa_real","E · Vējiņu_Basketbols","F · Patriots_2291"], ok:[1,3,5], pts:24},
        {q:"Kura pazīme <b>viena pati</b> NEpierāda, ka konts ir bots?", opts:["Konts ir jauns","Viens un tas pats teksts simtiem reižu","Nozagta profila bilde","Aktivitāte visu diennakti bez pārtraukuma"], ok:[0], pts:8}
      ],
      ex:"B, D un F katram ir 3–4 pazīmes no dažādām lomām. C ir jauns konts, bet īsts cilvēks. E ir ļoti aktīvs, bet tas ir klubs, kas raksta spēļu laikā. Tāpēc vajag VISU komandu: viena pazīme maldina."},
    {type:"mc", multi:true, q:"Ko darīt, ja atrodi botu vai viltus profilu?", opts:["Ziņot platformai ar ziņošanas rīku","Nedalīt tā saturu","Strīdēties ar to komentāros","Bloķēt","Uzrakstīt tam privāti, lai pārbaudītu, vai ir īsts"], ok:[0,1,3], pts:10, ex:"Ziņo, bloķē, nedali. Strīds ar botu tikai palielina tā redzamību, un privāta sarakste ar viltus profilu var būt bīstama."}
  ]},

{ id:"mr", i:"zap", n:"Kiberskrējiens", min:4,
  d:"Vadi savu Sargu cauri internetam: pārlec spamam, troļļiem un vīrusiem, pietupies zem pikšķerēšanas āķiem. Līdz 50 XP.",
  steps:[ { type:"runner", id:"R1", pts:50, len:3200, tries:2 } ] },

{ id:"m5", i:"target", n:"Specialitātes misija", min:9, perRole:6, special:true,
  d:"Katrai lomai savs uzdevums. Kam ir 2 lomas, tas pilda abus. Iegūsti atslēgas vārdu!",
  steps:[
    /* ---- Analītiķis: manipulāciju detektors ---- */
    {type:"brief", only:"analitikis", title:"Analītiķis: manipulāciju detektors", html:`<p>Tavā priekšā raksts no portāla “ŠokaZiņas”. Atrodi manipulācijas, lai nopelnītu atslēgas vārdu <b>#1</b>.</p>`},
    {type:"mc", only:"analitikis", multi:true, q:`<div class="post"><div class="head">SKANDĀLS! Skolēnu brīvlaiks tiks saīsināts</div>
        <ol class="small" style="padding-left:18px;margin:6px 0 0"><li>Visi vecāki ir šokā un dusmīgi!</li><li>Ministrija 3. marta paziņojumā norādīja, ka tiek apspriesti 3 varianti.</li><li>Eksperti uzskata, ka tas iznīcinās izglītību.</li><li>Lēmums vēl nav pieņemts, apspriešana ilgs līdz aprīlim.</li><li>Klīst baumas, ka skolotāji jau saņēmuši slepenu rīkojumu.</li><li>Dalies, pirms raksts tiek dzēsts!</li></ol></div>
        Kuri teikumi ir <b>manipulatīvi</b>?`, opts:["1. Visi vecāki ir šokā","2. Ministrijas paziņojums par 3 variantiem","3. Eksperti uzskata…","4. Lēmums vēl nav pieņemts","5. Klīst baumas…","6. Dalies, pirms dzēsts!"], ok:[0,2,4,5], pts:16, ex:"Vispārinājums (“visi”), anonīmi “eksperti”, baumas un steidzamība ir manipulācijas. 2. un 4. teikums ir pārbaudāmi fakti."},
    {type:"mc", only:"analitikis", q:"Kāds būtu <b>godīgs</b> virsraksts šim rakstam?", opts:["Brīvlaiks tiek saīsināts!","Ministrija apspriež 3 brīvlaika variantus, lēmums vēl nav pieņemts","Skolēniem atņem brīvlaiku","Skandāls izglītībā: eksperti brīdina"], ok:[1], pts:10, ex:"Godīgs virsraksts atspoguļo faktus, nevis emocijas."},
    {type:"mc", only:"analitikis", q:"Ko pārbaudīsi <b>vispirms</b>?", opts:["Cik cilvēku rakstu dalījuši","Oriģinālo ministrijas paziņojumu","Vai raksts ir garš","Komentāru skaitu"], ok:[1], pts:8, ex:"Primārais avots (oriģinālais paziņojums) ir labākā pārbaude."},
    /* ---- Izlūks: ģeolokācija ---- */
    {type:"brief", only:"izluks", title:"Izlūks: ģeolokācija", html:`<p>Draugs publicēja foto ar parakstu “Kur es esmu? 😉”. Kā izlūks noskaidro, kur tas uzņemts, un saproti, kas viņu nodeva. Nopelni atslēgas vārdu <b>#2</b>.</p>`},
    {type:"mc", only:"izluks", q:`<div class="post"><div class="small" style="padding:4px 2px">Foto apraksts: priekšplānā <b>tramvajs</b> ar numuru 11. Fonā sarkanu ķieģeļu ēka ar uzrakstu “Aptieka”. Tālumā <b>augsts televīzijas tornis ar trim balstiem</b> uz salas upē. Ceļa zīme: <b>“Zaķusala 1,5 km”</b>.</div></div>Kurā pilsētā uzņemts foto?`, opts:["Rīgā","Liepājā","Daugavpilī","Tallinā"], ok:[0], pts:10, ex:"Rīgas TV tornis Zaķusalā un ceļa zīme ir drošas pazīmes. Pietiek ar dažām detaļām!"},
    {type:"mc", only:"izluks", multi:true, q:"Kuras detaļas <b>tieši</b> nodeva atrašanās vietu?", opts:["TV tornis ar trim balstiem","Ceļa zīme “Zaķusala”","Sarkanu ķieģeļu ēka","Uzraksti latviešu valodā","Mākoņi debesīs"], ok:[0,1,3], pts:12, ex:"Unikāli objekti, ceļa zīmes un valoda ir galvenās ģeolokācijas pazīmes. Ķieģeļu ēkas un mākoņi ir visur."},
    {type:"mc", only:"izluks", multi:true, q:"Ko darīt, <b>pirms</b> publicē foto no ceļojuma vai mājām?", opts:["Izslēgt GPS atrašanās vietu foto datos","Publicēt pēc atgriešanās, nevis ceļojuma laikā","Aizklāt mājas numuru un auto numurzīmi","Pievienot precīzu adresi, lai draugi atrod","Uzrakstīt, ka māja ir tukša"], ok:[0,1,2], pts:12, ex:"Mazāk detaļu, vēlāk publicēts, GPS izslēgts: tā ir drošāk."},
    /* ---- Botu mednieks: botu tīkls ---- */
    {type:"brief", only:"mednieks", title:"Botu mednieks: koordinēts tīkls", html:`<p>Zem ziņas par skolu parādījušies komentāri. Atrodi koordinētu botu tīklu un nopelni atslēgas vārdu <b>#3</b>.</p>`},
    {type:"mc", only:"mednieks", multi:true, q:`<div class="post small mono" style="line-height:1.7">12:01:05 @liga_balode: Paldies par info, interesanti!<br>12:03:11 @news_lv_2291: Mediji melo! Patiesība šeit: bit.ly/p8x<br>12:03:12 @info_patriots7: Mediji melo!! Patiesība te: bit.ly/p8x<br>12:03:14 @latvietis_8812: mediji melo, patiesība šeit bit.ly/p8x<br>12:03:15 @real_janis_0001: Mediji MELO. Patiesība šeit: bit.ly/p8x<br>12:05:40 @karlis.v: Kur var izlasīt oriģinālo pētījumu?<br>12:11:30 @martins_k: Mediji šoreiz kļūdījās virsrakstā, bet raksts ir ok</div>Kuri konti ir <b>vienā koordinētā tīklā</b>?`, opts:["@liga_balode","@news_lv_2291","@info_patriots7","@latvietis_8812","@real_janis_0001","@karlis.v","@martins_k"], ok:[1,2,3,4], pts:16, ex:"4 konti 4 sekunžu laikā ar gandrīz vienādu tekstu un vienu saiti. @martins_k arī kritizē medijus, bet savā tekstā un citā laikā: tas ir īsts viedoklis."},
    {type:"mc", only:"mednieks", q:"Kas ir <b>spēcīgākā</b> koordinēta tīkla pazīme?", opts:["Gandrīz vienāds teksts un saite dažu sekunžu laikā","Kritizē medijus","Vārdā ir cipari","Komentē pusdienlaikā"], ok:[0], pts:10},
    {type:"mc", only:"mednieks", multi:true, q:"Ko darīt ar šo tīklu?", opts:["Ziņot par visiem kontiem kā koordinētu spamu","Nespiest saiti","Atbildēt katram ar argumentiem","Dalīties, lai citi redz"], ok:[0,1], pts:8},
    /* ---- Moderators: komentāru tiesa ---- */
    {type:"brief", only:"moderators", title:"Moderators: komentāru tiesa", html:`<p>Skolas lapā ziņa: “Skolas padome lemj par jaunu telefonu kārtību”. Tu esi moderators. Kritika ir atļauta, apvainojumi un personas dati nav. Nopelni atslēgas vārdu <b>#4</b>.</p>`},
    {type:"comments", only:"moderators", post:{pfp:"school", src:"Vējiņu 2. pamatskola", head:"Skolas padome lemj par jaunu mobilo telefonu kārtību"}, items:[
      {who:"Elīza", t:"Manuprāt, aizliegums ir slikta ideja, jo telefonus izmantojam arī mācībām.", ok:["ok","re"], ex:"Pamatota kritika ir atļauta un vērtīga. Neizdzēs to!"},
      {who:"anonīms_77", t:"Direktore ir idiote, visi to zina.", ok:["rep"], ex:"Personisks apvainojums: ziņo."},
      {who:"Kristers_B", t:"Te ir Toma tālrunis 26•• ••41, zvaniet un pasakiet, ko domājat 😂", ok:["rep"], ex:"Citu personas datu publicēšana: ziņo nekavējoties un pastāsti pieaugušajam."},
      {who:"Mamma_Inga", t:"Vai padome publicēs balsojuma rezultātus?", ok:["re"], ex:"Patiess jautājums: atbildi."},
      {who:"Gamer_Max", t:"Tikai muļķi vēl mācās skolā, īstā izglītība ir manā kanālā, spied linku!", ok:["rep"], ex:"Spams ar apvainojumu: ziņo."},
      {who:"Toms_K", t:"Nu beidzot kāds par to runā 🙄", ok:["ok","skip"], ex:"Mazliet ironisks, bet nekaitīgs komentārs."}
    ], pts:5},
    {type:"mc", only:"moderators", q:"Kāpēc <b>Elīzas</b> komentārs jāatstāj, kaut tas kritizē skolu?", opts:["Kritika, kas izteikta pieklājīgi un ar argumentiem, ir atļauta un noderīga","Jo Elīza ir skolniece","Jo komentārs ir īss","Nav jāatstāj, kritika jādzēš"], ok:[0], pts:10, ex:"Moderators sargā cieņu, nevis apklusina viedokļus."}
  ]},

{ id:"m6", i:"siren", n:"Trauksmes signāls", min:6,
  d:"Klases čatā notiek ņirgāšanās. Ko tu dari? Ziņo pieaugušajam.",
  steps:[
    {type:"mc", multi:true, chat:{title:"7.b klases čats · 28 dalībnieki", msgs:[
      ["Toms","skatieties ko es uztaisīju, ha ha <br><span class='mut'>[rediģēta Markusa bilde ar ņirgājošu parakstu]</span>"],
      ["Elīna","hahahaha"],
      ["Kristers","es uztaisīju profilu @markuss_resnais, sekojiet"],
      ["Markuss","lūdzu izdzēsiet..."],
      ["Toms","nē, tagad sūtīšu arī 8. klasei"]]},
     q:"Ko tu dari? <span class='mut'>(visas pareizās, kļūdas atņem punktus)</span>", opts:["Nepārsūtu bildi tālāk un nesmejos līdzi","Saglabāju ekrānuzņēmumu kā pierādījumu","Uzrakstu Markusam privāti, ka esmu viņa pusē","Pastāstu pieaugušajam (vecākiem, skolotājam, instruktoram)","Ziņoju platformai par viltus profilu","Atbildu Tomam ar vēl rupjāku apvainojumu","Izdzēšu čatu un izliekos, ka neko neredzēju","Uzrakstu čatā “nu jau pietiek”, bet neko vairāk nedaru"], ok:[0,1,2,3,4], pts:20, ex:"Neizplati, saglabā pierādījumus, atbalsti cietušo, pastāsti pieaugušajam un ziņo platformai. Ar “pietiek” vien nepietiek. Viltus profila veidošana var būt arī likumpārkāpums."},
    {type:"code", id:"K2", title:"Pastāsti pieaugušajam", pts:30, todo:["Aizej pie instruktora kā pie <b>uzticama pieaugušā</b>.","Īsi izstāsti: <b>kas notika</b>, <b>kur</b> (kurā čatā/platformā) un <b>ko tu jau izdarīji</b>.","Instruktors iedos <b>parakstu-kodu</b>."]}
  ]},

{ id:"m7", i:"key", n:"Komandas operācija: VAIROGS", min:6, team:true,
  d:"Savāciet visu lomu atslēgas vārdus un aktivizējiet komandas vairogu.",
  steps:[
    {type:"final", pts:40},
    {type:"code", id:"K3", title:"Komandas ziņojums štābam", pts:30, todo:["<b>Visa komanda kopā</b> dodas pie instruktora.","Vienā balsī nosauciet vairoga devīzi (4 vārdi).","Katrs pasaka <b>vienu lietu</b>, ko šodien iemācījās.","Instruktors iedod fināla kodu."]}
  ]},

{ id:"m8", i:"checkcircle", n:"Kontrole", min:5, ctrl:true,
  d:"3 kontroljautājumi no nodarbības plāna.",
  steps:[
    {type:"mc", q:"<span class='tag'>J1</span><br>Kas ir medijpratība?", opts:["Cilvēka prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju","Prasme veidot video sociālajiem tīkliem","Mediju likumu zināšanas"], ok:[0], pts:10, ex:"A1: Medijpratība ir cilvēka prasme lietot medijus, meklēt, analizēt un kritiski izvērtēt informāciju."},
    {type:"mc", multi:true, q:"<span class='tag'>J2</span><br>Galvenās motivācijas maldinošu ziņu veidošanā? (vismaz 2)", opts:["Politiskās intereses","Garlaicība skolā","Biznesa intereses","Popularitāte, slava","Laikapstākļi"], ok:[0,2,3], pts:10, ex:"A2: politiskās intereses, biznesa intereses, popularitāte un slava."},
    {type:"mc", multi:true, q:"<span class='tag'>J3</span><br>Komentēšanas pamatprincipi internetā? (vismaz 3)", opts:["Esi pieklājīgs, ciena citus","Ja nevari pateikt “sejā”, nesaki arī internetā","Anonīmi drīkst rakstīt jebko","Domā, tad dari: internets atceras visu","Aizdomīgu ziņu nekomentē, bet ziņo","Viltus profils ir labs veids, kā aizsargāties"], ok:[0,1,3,4], pts:10, ex:"A3: pieklājība, “ja nevari pateikt sejā”, domā, tad dari, ziņo par aizdomīgo, pastāsti, ja notiek kas nelabs, neveido viltus profilus."}
  ]}
];

/* =========================================================
   PĒKŠŅĀS TRAUKSMES
   Laiks pēc pasaules pulksteņa: ik CFG.alarmEvery min.
   Visi telefoni redz trauksmi vienā brīdī, neatkarīgi no pievienošanās laika.
   Veidi mainās pa kārtai. Kods/vārdi ir atšķirīgi katrai komandai un reizei.
   ========================================================= */
const ALARMS = [
  {k:"digits", i:"lock", title:"Konta uzlaušana!", pts:25,
   story:"Kāds mēģina ielauzties jūsu komandas kontā! Lai to bloķētu, vajag 4 ciparu <b>2FA kodu</b>. Katram no jums ir <b>viens cipars</b>."},
  {k:"clues", i:"newspaper", title:"Viltus ziņa izplatās!", pts:30,
   story:"Pa skolu izplatās viltus ziņa. To sāka viens no trim kontiem. Katram no jums ir <b>viena norāde</b>. Salieciet tās kopā!",
   q:"Kurš konts sāka izplatīt viltus ziņu?", opts:["Ziņu_Kurjers","Info_Vējiņi_2291","Anna_B_88"], ok:1,
   clues:["Izplatītāja konts izveidots <b>šomēnes</b>. (Ziņu_Kurjers un Info_Vējiņi_2291 ir izveidoti šomēnes, Anna_B_88 ir no 2019.)",
          "Izplatītāja vārdā <b>ir cipari</b>.",
          "Izplatītājam <b>nav profila bildes</b>. (Ziņu_Kurjers un Info_Vējiņi_2291 nav bildes, Anna_B_88 ir.)",
          "Izplatītājs <b>nav</b> “Ziņu_Kurjers”: tas ir zināms ziņu portāls."]},
  {k:"digits", i:"bot", title:"Botu uzbrukums!", pts:25,
   story:"Botu tīkls appludina jūsu komandas ierakstu ar mēstulēm! Aktivizējiet <b>filtru</b>: katram ir viens filtra koda cipars."},
  {k:"clues", i:"message", title:"Pikšķerēšanas e-pasts!", pts:30,
   story:"Skolēni saņēmuši 4 e-pastus. Viens ir krāpniecisks (pikšķerēšana). Katram no jums ir <b>viena norāde</b>.",
   q:"Kurš e-pasts ir krāpniecisks?", opts:["info@e-klase.lv: “Atgādinājums: rīt vecāku sapulce”","atbalsts@e-k1ase.lv: “Konts tiks bloķēts! Apstiprini paroli”","admin@e-klase-lv.com: “Jauns ziņojums, atver pielikumu”","skola@vejini.edu.lv: “Konts tiks bloķēts, ja nenomainīsi paroli skolā”"], ok:1,
   clues:["Krāpnieka vēstulē ir <b>steidzamība vai draudi</b> (bloķēt kontu).",
          "Krāpnieka adrese izskatās <b>gandrīz kā īstā</b>, bet nav īstā “e-klase.lv”.",
          "Krāpnieks <b>nesūta pielikumu</b>, viņš grib, lai ievadi datus.",
          "Krāpnieks <b>prasa paroli tieši e-pastā</b>. Īsta sistēma to nekad nedara."]},
  {k:"words", i:"key", title:"Šifrēts ziņojums!", pts:25,
   story:"Štābs nosūtīja šifrētu ziņojumu. Katram no jums ir <b>viens vārds</b>. Ievadiet tos pareizā secībā #1 → #4."}
];
const ALARM_WORDS = ["SARGS","SIGNĀLS","VAIROGS","KODS","TĪKLS","ŠTĀBS","RADARS","BĀKA","ZIBENS","KOMPASS","MĒNESS","ENKURS","BULTA","SPĀRNS","TORNIS","LUKTURIS"];
