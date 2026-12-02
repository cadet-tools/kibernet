# KIBERNET · Operācija “Signāls”

Interaktīva komandu spēle Jaunsardzes nodarbībai **H.4.1. Medijpratība, n-etiķete, komentāri internetā** (2×40 min).

Jaunsargi savos telefonos iziet 8 misijas, iegūst XP un uzlabo savu tēlu “Sargu”. Katrs komandā pilda savu lomu, un fināla operācijā komandai jāsaliek kopā visu lomu atslēgas vārdi. Pie instruktora jaunsargi nāk ziņot kā pie pieaugušā un saņem kodu kā parakstu. Beigās katrs parāda rezultātu QR, instruktors to noskenē un redz komandu reitingu.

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

## Lomas

| # | Loma | Specialitāte | Atslēgas vārds |
|---|---|---|---|
| 1 | Analītiķis | 2. Ziņu plūsma | PĀRBAUDI |
| 2 | Izlūks | 3. Digitālās pēdas | SARGĀ |
| 3 | Botu mednieks | 4. Botu medības | ATMASKO |
| 4 | Moderators | 5. Komentāru sargs | CIENI |

Savā specialitātē loma saņem +25% XP, papildu **lomas uzdevumu**, ko redz tikai šī loma, un (ar ≥50%) atslēgas vārdu.

**Komandas izmērs:** pievienojoties jaunsargs norāda, cik ir komandā: **4+** katram 1 loma (lomas var atkārtoties) · **3** vienam 2 lomas · **2** katram 2 lomas · **1** viens pilda visas 4 lomas. Papildlomas saņem arī to uzdevumus, atslēgas vārdus un trauksmju daļas. Lomu var pievienot arī vēlāk ar pogu “+”.

## Pēkšņās trauksmes

Noteiktā minūtē (skaitot no pievienošanās) visiem telefonos uznirst trauksme. Katrs redz **tikai savu daļu** atbilstoši lomai, tāpēc atrisināt var tikai komandā sarunājoties:

| Min | Trauksme | Kas jādara |
|---|---|---|
| 20 | Konta uzlaušana! | Katrs redz vienu 2FA koda ciparu, jāsaliek 4 cipari pēc lomu secības #1–#4 |
| 44 | Botu uzbrukums! | Tas pats ar citu, komandai unikālu kodu |
| 62 | Viltus ziņa izplatās! | Katrs redz vienu norādi, kopā jānosaka, kurš konts izplata viltus ziņu |

Pilni punkti, ja atrisina 20 sekundēs; līdz 1 minūtei punkti samazinās (līdz 30%); pēc 1 minūtes uzbrukums izdodas: 0 XP, un kodu vairs nevar ievadīt. Instruktora panelī (cilne “Kodi”) ir visu komandu trauksmju kodi, ja kādā komandā trūkst lomas. Testa panelī trauksmes var izsaukt ar pogām S1–S3.

## Misijas un laiks (80 min)

| Min | Misija |
|---|---|
| 0–5 | Ievads, pievienošanās, komandas un lomas |
| 5–13 | 1. Brīfings: informācijas vide |
| 13–28 | 2. Ziņu plūsma (+ kods K1 “Ziņo štābam”) |
| 28–40 | 3. Digitālās pēdas |
| 40–47 | 4. Botu medības |
| 47–59 | 5. Komentāru sargs |
| 59–66 | 6. Trauksmes signāls (+ kods K2 “Pastāsti pieaugušajam”) |
| 66–73 | 7. Komandas operācija: VAIROGS (+ kods K3) |
| 73–78 | 8. Kontrole (J1–J3 no nodarbības plāna) |
| 78–80 | QR skenēšana, reitings, kļūdu apskats |

## Kodi

Kodi K1–K3 tiek ģenerēti no datuma un `CFG.salt`, tāpēc mainās katru dienu un ir redzami instruktora panelī. Tā ir nodarbības mehānika, nevis drošības sistēma: kodi un PIN ir atrodami lapas pirmkodā.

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
