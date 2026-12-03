# KIBERNET · Operācija “Signāls”

Interaktīva komandu spēle Jaunsardzes nodarbībai **H.4.1. Medijpratība, n-etiķete, komentāri internetā** (2×40 min).

Jaunsargi savos telefonos iziet 9 misijas, iegūst XP un uzlabo savu tēlu “Sargu”. Katrs komandā pilda savu lomu, un fināla operācijā komandai jāsaliek kopā visu lomu atslēgas vārdi. Pie instruktora jaunsargi nāk ziņot kā pie pieaugušā un saņem kodu kā parakstu. Beigās katrs parāda rezultātu QR, instruktors to noskenē un redz komandu reitingu.

**Nav servera un nav datubāzes.** Viss notiek un glabājas katrā ierīcē (localStorage).

## Paneļi

| Lapa | Kam | Saite |
|---|---|---|
| `index.html` | Dalībnieks (jaunsargs) | https://cadet-tools.github.io/kibernet/ |
| `instruktors.html` | Instruktors: kodi, pievienošanās QR, skeneris, komandu reitings, rezultāti, plāns | https://cadet-tools.github.io/kibernet/instruktors.html |
| `prezentacija.html` | Projektoram: mērķis, pievienošanās QR, lomas, misiju karte, misijas ar taimeriem, kontrole, tiešsaistes reitings | https://cadet-tools.github.io/kibernet/prezentacija.html |
| `instrukcija.html` | Instrukcija instruktoram (drukājama): kas jāsagatavo, gaita, kodi, problēmas | https://cadet-tools.github.io/kibernet/instrukcija.html |
| `testa-kodi.html` | Gatavi testa rezultātu QR/teksta kodi komandai Ērgļi (katrai lomai + atjaunots), skenera pārbaudei | https://cadet-tools.github.io/kibernet/testa-kodi.html |
| `tests.html` | Testēšana: visas lomas vienlaikus (4 vai 3 dalībnieku komanda), soļu/misiju automātiska izpilde, pāreja uz jebkuru misiju, trauksmju izsaukšana | https://cadet-tools.github.io/kibernet/tests.html |

Instruktora PIN pēc noklusējuma ir **1918**. To maina failā `assets/content.js` (`CFG.instrPin`).

## Lomas un sadarbība

| # | Loma | Ko redz kopīgajās misijās | Specialitātes misija | Atslēgas vārds |
|---|---|---|---|---|
| 1 | Analītiķis | Avota pārbaude | Manipulāciju detektors | PĀRBAUDI |
| 2 | Izlūks | Izcelsmes pārbaude (citi mediji, attēli) | Ģeolokācija | SARGĀ |
| 3 | Botu mednieks | Kontu analīze (kas un kā dala) | Botu tīkls | ATMASKO |
| 4 | Moderators | Komentāri un reakcijas | Komentāru tiesa | CIENI |

- **Kopīgās misijas (2.–4.):** katrs telefons rāda tikai savas lomas pierādījumu, citi ir slēgti. Pareizi atbildēt var tikai sarunājoties.
- **Kiberskrējiens (5.):** skrējiena spēle (kā Chrome dinozaurs) ar paša Sargu: pārlec spamam, troļļiem, vīrusiem, pietupies zem pikšķerēšanas āķiem, vāc vairogus. Pilnekrāns, telefons horizontāli, 2 mēģinājumi, ieskaita labāko, līdz 50 XP. Kods: `assets/runner.js`.
- **Specialitātes misija (6.):** katrai lomai savi uzdevumi; ar ≥50% loma iegūst atslēgas vārdu 8. misijai.
- **Grūtība:** kļūda atņem punktus, ziņām jāizvēlas pamatojums (pazīmes).
- **Komandas izmērs:** 4+ katram 1 loma · 3 vienam 2 lomas · 2 katram 2 lomas · 1 visas 4 lomas. Divlomu dalībnieks redz abu lomu pierādījumus un pilda abu lomu specialitātes uzdevumus.

## Misijas

| # | Misija | Veids | Telefona taimeris |
|---|---|---|---|
| 1 | Brīfings | individuāli | 6 min |
| 2 | Ziņu plūsma (6 ziņas) + kods K1 | sadalīti pierādījumi | 16 min |
| 3 | Digitālās pēdas | sadalīti pierādījumi | 10 min |
| 4 | Botu medības | sadalīti pierādījumi | 8 min |
| 5 | Kiberskrējiens (spēle, līdz 50 XP) | individuāli | 4 min |
| 6 | Specialitātes misija | katrai lomai savs | 9 min (+6 par katru papildlomu) |
| 7 | Trauksmes signāls + kods K2 | individuāli | 6 min |
| 8 | Komandas operācija VAIROGS + kods K3 | visa komanda | 6 min |
| 9 | Kontrole (J1–J3) | individuāli | 5 min |

## Pēkšņās trauksmes

Trauksmes notiek **pēc pasaules pulksteņa ik 5 minūtes** (16 reizes 80 minūtēs; punkti par katru trauksmi attiecīgi mazāki), visiem telefoniem vienā brīdī, neatkarīgi no pievienošanās laika. Veidi mainās pa kārtai: konta uzlaušana (cipari), viltus ziņa (norādes), botu uzbrukums (cipari), pikšķerēšanas e-pasts (norādes), šifrēts ziņojums (vārdi). Katrs redz tikai savu daļu; kods ir atšķirīgs katrai komandai un trauksmei. Pilni punkti 20 sekundēs, līdz 1 minūtei mazāk, pēc 1 minūtes uzbrukums izdodas (0 XP). Iestatījumi: `CFG.alarmEvery`, `alarmFull`, `alarmMax` failā `assets/content.js`.

## Kodi

Ja specialitātes misijā lomai ir mazāk par 50% un atslēgas vārds netiek iegūts, telefonā var **atkārtot lomas uzdevumus** (`CFG.keyRetries`, jaunais rezultāts aizstāj veco) vai saņemt vārdu **no instruktora ar PIN** (`CFG.keyPenalty` = −50 XP). Abi ieskaitās XP un reitingā.

Kad dalībnieks pabeidz visas misijas, telefons parāda “Spēle pabeigta” un pēc 10 min (`CFG.endWipeMin`) pats notīrās, lai var pieslēgties nākamais. Prezentācijas nodarbības pulkstenis apstājas pie 80:00 (“nodarbība beigusies”), to var apturēt/notīrīt, un vecs pulkstenis notīrās pats.

Spēles laikā telefons pareizās atbildes **nerāda** (tikai “Atbilde saglabāta”, punkti misijas beigās kā kopsumma). Pareizās atbildes un skaidrojumi ir **Atskatā**, kas atveras pēc visām misijām un nodarbības laika beigās vai ar instruktora PIN.

Kodi K1–K3 tiek ģenerēti no datuma un `CFG.salt`, tāpēc mainās katru dienu. Instruktora panelī visi kodi (K1–K3, atslēgas vārdi, trauksmju kodi) ir **aizklāti**: katru atklāj ar PIN uz 20 sekundēm. Tā ir nodarbības mehānika, nevis drošības sistēma: kodi un PIN ir atrodami lapas pirmkodā.

## Faili

```
index.html          dalībnieks
instruktors.html    instruktora panelis
tests.html          testa panelis
assets/content.js   viss saturs: misijas, lomas, komandas, PIN
assets/app.js       dzinējs
assets/icons.js     SVG ikonas
assets/sound.js     skaņu efekti (Web Audio sintēze, bez failiem)
assets/app.css      dizains
assets/qrcode.min.js, assets/jsqr.min.js   QR ģenerēšana un skenēšana (MIT)
```

Saturu (ziņas, profilus, jautājumus) maina `assets/content.js`. Visi avoti, profili un ziņas ir izdomāti.

## Izstrādātājs

**cadet.lv** (https://cadet.lv). Logo fails: `assets/cadet-logo.png` (rāda uz gaiša žetona, lai tumši sarkanais logo labi redzams uz tumšā fona). Lai nomainītu logo, aizstāj šo failu ar tādu pašu nosaukumu.

---
CADET.LV · cadet-tools

## Atjauninot

Pēc izmaiņām `assets/` failos palielini versijas numuru `?v=` visos HTML failos (piem. `?v=6` → `?v=7`). Tad telefoni noteikti ielādēs jaunos failus, nevis vecos no kešatmiņas.
