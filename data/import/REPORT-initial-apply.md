# Barcelona directory import — APPLY

Generated 2026-11-29T17:11:53.223Z by `scripts/import-barcelona-directory.ts`.
Sources: SSD `D:\Barcelona_Cannabis_Clubs` (49 rich folders, 30 honourable mentions), xlsx (100 rows), club-content.json: 49 entries.

## Summary

| Metric | Count |
|---|---|
| Unique clubs after dedupe | 136 |
| Skipped (Club 311 guard) | 1 |
| Skipped (other) | 4 |
| New rows — rich tier | 31 |
| New rows — listing tier | 54 |
| New rows indexable (seoIndexable=true) | 27 (rich 26, listing 1) |
| New rows held inactive (no coordinates) | 14 |
| Existing DB rows matched | 50 (of which Top-49 rich: 18) |
| Existing rows to flip seoIndexable=true | 0 |
| Existing rows enriched (--enrich-existing) | 0 |
| Photos for new rich rows (after sha256 dedupe) | 181 |
| Duplicate photo files dropped | 0 |
| Nominatim: requests / cache hits / accepted / rejected / failed | 0 / 66 / 0 / 0 / 0 |
| APPLIED: inserted / photos uploaded / indexable flipped / enriched | 85 / 181 / 0 / 0 |
| Photo storage | Supabase Storage bucket `club-photos` (public) |

## Club 311 guard

Club 311 row `club-311-barcelona` updatedAt before: `2026-06-08T11:52:53.139Z`, after: `2026-06-08T11:52:53.139Z` — **unchanged**.
SSD folder `32_weed_club_311` is excluded at load time.
- skipped Weed Club 311 [xlsx:ChIJPXTPKnqjpBIRN4jMDYgPnH8] — matched on: name contains 311, address Lepant 311, within 50 m of Club 311

## Rich tier (SSD Top 49)

| # | Club | Action | Slug | Photos | Content | Indexable | Gate notes |
|---|---|---|---|---|---|---|---|
| 1 | Terpy BCN | existing (placeId) | `terpy-flavors-gallery-barcelona` | db 0 / ssd 5 | — | false | only 2/5 contact+rating signals |
| 2 | The High Class BCN | existing (placeId) | `the-high-class-barcelona-weed-club-barcelona` | db 0 / ssd 5 | — | false | only 2/5 contact+rating signals |
| 3 | The Cut Barcelona | existing (placeId) | `the-cut-barcelona` | db 0 / ssd 9 | — | false | possible duplicate; only 2/5 contact+rating signals |
| 4 | BCN Kush | existing (placeId) | `bcn-kush-weed-club-barcelona` | db 0 / ssd 9 | — | false | only 2/5 contact+rating signals |
| 5 | Dragon Weed Club | existing (placeId) | `dragon-club-barcelona` | db 0 / ssd 2 | — | false | possible duplicate; only 2/5 contact+rating signals |
| 6 | Cube BCN | existing (placeId) | `cube-barcelona` | db 0 / ssd 5 | — | false | only 2/5 contact+rating signals |
| 7 | Circulo BCN | insert | `circulo-barcelona` | 3 | club-content.json | true |  |
| 8 | Cannabis Club Guru | existing (placeId) | `cannabis-club-guru-barcelona` | db 0 / ssd 3 | — | false | possible duplicate; only 2/5 contact+rating signals |
| 9 | Wizard Social Club | insert | `wizard-social-club-barcelona` | 11 | club-content.json | true |  |
| 10 | Hollyweed Barcelona | existing (placeId) | `hollyweed-weed-club-barcelona` | db 0 / ssd 6 | — | false | no coordinates; only 2/5 contact+rating signals [row inactive] |
| 11 | RDM | insert | `rdm-barcelona` | 4 | club-content.json | true |  |
| 12 | Choko Social Club | insert | `choko-social-club-barcelona` | 10 | club-content.json | true |  |
| 13 | WeFlowers | insert | `weflowers-barcelona` | 8 | club-content.json | true |  |
| 14 | Kush House BCN | existing (placeId) | `kush-house-bcn-social-club-barcelona` | db 0 / ssd 2 | — | false | only 2/5 contact+rating signals |
| 15 | Smoke Signals | insert | `smoke-signals-barcelona` | 3 | club-content.json | true |  |
| 16 | Dr. Dou Social Club | insert | `dr-dou-social-club-barcelona` | 5 | club-content.json | true |  |
| 17 | Green Planet Cannabis Club | insert | `green-planet-cannabis-club-barcelona` | 6 | club-content.json | true |  |
| 18 | 1UP Social Club | insert | `1up-social-club-barcelona` | 12 | club-content.json | true |  |
| 19 | Barcelona Weed Club | existing (placeId) | `barcelona-weed-club-barcelona` | db 0 / ssd 2 | — | false | possible duplicate; only 2/5 contact+rating signals |
| 20 | Green Palace | insert | `green-palace-barcelona` | 8 | club-content.json | true |  |
| 21 | Nectar | insert | `nectar-barcelona` | 8 | club-content.json | true |  |
| 22 | HQ Barcelona | insert | `hq-barcelona-barcelona` | 12 | club-content.json | true |  |
| 23 | Dr. Resin | insert | `dr-resin-barcelona` | 11 | club-content.json | true |  |
| 24 | G13 Weed Barcelona | insert | `g13-weed-barcelona-barcelona` | 3 | club-content.json | true |  |
| 25 | Galeria Prim | insert | `galeria-prim-barcelona` | 4 | club-content.json | true |  |
| 26 | Mano Verde Barcelona | existing (placeId) | `mano-verde-barcelona` | db 0 / ssd 4 | — | false | only 2/5 contact+rating signals |
| 27 | Blunted Social Club | existing (placeId) | `blunted-cannabis-social-club-barcelona` | db 0 / ssd 6 | — | false | no coordinates; only 2/5 contact+rating signals [row inactive] |
| 28 | Sticky Dabs BCN | existing (placeId) | `sticky-dabs-bcn-cannabis-social-club-barcelona` | db 0 / ssd 7 | — | false | only 2/5 contact+rating signals |
| 29 | Blue Dream Weed Club | existing (placeId) | `blue-dream-weed-club-barcelona` | db 0 / ssd 5 | — | false | only 2/5 contact+rating signals |
| 30 | Cookies Weed Club | insert | `cookies-weed-club-barcelona` | 3 | club-content.json | true |  |
| 31 | Green Age | insert | `green-age-barcelona` | 5 | club-content.json | true |  |
| 33 | The Green Boutique | insert | `the-green-boutique-members-weed-club-barcelona` | 7 | club-content.json | true |  |
| 34 | Weed'z Up Cannabis Club | insert | `weedz-up-cannabis-club-barcelona` | 4 | club-content.json | true |  |
| 35 | Zkittlez Weed Club | existing (placeId) | `zkittlez-weed-club-barcelona` | db 0 / ssd 3 | — | false | possible duplicate; only 2/5 contact+rating signals |
| 36 | Gusto Green | insert | `gusto-green-social-weed-club-barcelona` | 2 | club-content.json | false | only 2 photos |
| 37 | Sweet Oil Cannabis Club | insert | `sweet-oil-cannabis-club-barcelona` | 2 | club-content.json | false | only 2 photos |
| 38 | Zanzi Club | insert | `zanzi-club-barcelona` | 9 | club-content.json | true |  |
| 39 | Jungle 13 Social Club | insert | `jungle-13-social-club-barcelona` | 6 | club-content.json | true |  |
| 40 | Mary Jane Weed Club | existing (placeId) | `mary-jane-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2/5 contact+rating signals |
| 41 | Dee Dee Cannabis Club | insert | `dee-dee-cannabis-club-barcelona` | 4 | club-content.json | false | in "Verify These" sheet |
| 42 | ChillZone | existing (placeId) | `chill-zone-cannabis-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2/5 contact+rating signals |
| 43 | The Hub Weed Club | insert | `the-hub-weed-club-barcelona` | 4 | club-content.json | false | no coordinates |
| 44 | Organic | insert | `organic-barcelona` | 4 | club-content.json | true |  |
| 45 | The GG Club BCN | insert | `social-club-the-gg-club-bcn-barcelona` | 3 | club-content.json | true |  |
| 46 | Élevé Social Club | insert | `eleve-social-club-barcelona` | 6 | club-content.json | true |  |
| 47 | Friends Lounge BCN | insert | `friends-lounge-bcn-barcelona` | 2 | club-content.json | false | only 2 photos |
| 48 | La Orquesta | insert | `la-orquesta-barcelona` | 6 | club-content.json | true |  |
| 49 | WEEDOM | existing (placeId) | `auc-weedoom-cannabis-club-weed-club-barcelona` | db 0 / ssd 2 | — | false | no coordinates; only 2/5 contact+rating signals [row inactive] |
| 50 | Treechome Club | insert | `treechome-club-barcelona` | 6 | club-content.json | true |  |

## Listing tier — new rows

| Club | Key | Slug | Coords | Address | Indexable | Gate notes |
|---|---|---|---|---|---|---|
| Uncle's Farm | ssd-hm:uncles_farm | `uncles-farm-barcelona` | **no → inactive** | — | false | no coordinates; no street address; only 0/5 contact+rating signals |
| Pengz | ssd-hm:pengz | `pengz-barcelona` | yes | — | false | no street address; only 2/5 contact+rating signals |
| Sensi Social Club | ssd-hm:sensi_social_club | `sensi-social-club-barcelona` | yes | Gran Via de les Corts Catalanes, 530 | false | only 2/5 contact+rating signals |
| Green Monkey Barcelona | ssd-hm:green_monkey_barcelona | `green-monkey-barcelona-barcelona` | **no → inactive** | — | false | no coordinates; no street address; only 0/5 contact+rating signals |
| La Maria Gràcia Club | ssd-hm:la_maria_gracia_club | `la-maria-gracia-club-barcelona` | yes | Carrer de Jesús, 18 | false | only 1/5 contact+rating signals |
| La Cima Club Gràcia | ssd-hm:la_cima_club_gracia | `la-cima-club-gracia-barcelona` | yes | Travessera de Gràcia, 213 | false | only 1/5 contact+rating signals |
| Alcatraz Barcelona | ssd-hm:alcatraz_barcelona | `alcatraz-barcelona-barcelona` | yes | Carrer de Verdaguer i Callís, 12 | false | only 1/5 contact+rating signals |
| Smoke Green | ssd-hm:smoke_green | `smoke-green-barcelona` | yes | Carrer de Girona, 27 | false | only 0/5 contact+rating signals |
| Asociación Senzi | ssd-hm:asociacion_senzi | `asociacion-senzi-barcelona` | yes | Gran Via de les Corts Catalanes, 674 | false | only 1/5 contact+rating signals |
| ABCDA | ssd-hm:abcda | `abcda-barcelona` | yes | Carrer del Mar, 45, baixos | false | only 1/5 contact+rating signals |
| La Sagrada Maria Club | ssd-hm:la_sagrada_maria_club | `la-sagrada-maria-club-barcelona` | yes | Carrer de Mallorca, 440, LOCAL 1 | true |  |
| Barceloca | ssd-hm:barceloca | `barceloca-barcelona` | **no → inactive** | Calle Encarnación, 172 | false | no coordinates; only 1/5 contact+rating signals |
| Mariland | ssd-hm:mariland | `mariland-barcelona` | **no → inactive** | Carrer Tres Llits, 3 | false | no coordinates; only 0/5 contact+rating signals |
| Hardala | ssd-hm:hardala | `hardala-barcelona` | **no → inactive** | Passatge de Masoliver, 31 | false | no coordinates; only 1/5 contact+rating signals |
| 059 Social Club | ssd-hm:059_social_club | `059-social-club-barcelona` | **no → inactive** | Calle Sant Antoni Maria Claret, 25 | false | no coordinates; only 0/5 contact+rating signals |
| Asociación Bliss | ssd-hm:asociacion_bliss | `asociacion-bliss-barcelona` | **no → inactive** | Calle Aribau, 15, principal 3ª | false | no coordinates; only 0/5 contact+rating signals |
| El Kiff | ssd-hm:el_kiff | `el-kiff-barcelona` | yes | Riera Baixa, 7 | false | only 2/5 contact+rating signals |
| Amnesia Haze | ssd-hm:amnesia_haze | `amnesia-haze-barcelona` | **no → inactive** | — | false | no coordinates; no street address; only 0/5 contact+rating signals |
| Botanik | ssd-hm:botanik | `botanik-barcelona` | **no → inactive** | — | false | no coordinates; no street address; only 0/5 contact+rating signals |
| Cobra Cannabis Club BCN | ssd-hm:cobra_cannabis_club_bcn | `cobra-cannabis-club-bcn-barcelona` | yes | Avinguda Meridiana, 488 | false | only 2/5 contact+rating signals |
| Free Time Club | ssd-hm:free_time_club | `free-time-club-barcelona` | yes | Carrer de Sant Alexandre, 29 | false | only 1/5 contact+rating signals |
| High Sky Club | ssd-hm:high_sky_club | `high-sky-club-barcelona` | **no → inactive** | — | false | no coordinates; no street address; only 0/5 contact+rating signals |
| Garden CSC | ssd-hm:garden_csc | `garden-csc-social-club-barcelona` | yes | Carrer de Bailèn, 110 | false | only 1/5 contact+rating signals |
| Kush Weed Coffeeshop | xlsx:ChIJ4YJUyfuipBIRrZz9TVSvhio | `kush-weed-coffeeshop-barcelona` | yes | Carrer de Freixures, 8, local 3 | false | only 2/5 contact+rating signals |
| Monoloco Social Club bcn | xlsx:ChIJjdkQhVmjpBIR5NtlDQh5P50 | `monoloco-social-club-bcn-barcelona` | yes | Carrer de Nàpols, 139 | false | only 2/5 contact+rating signals |
| Kintsugi Cannabis Club | xlsx:ChIJD-wFHWyjpBIR1Qu-rCU6oWA | `kintsugi-cannabis-club-barcelona` | yes | Carrer de Fluvià, 40, LOC-20 | false | only 2/5 contact+rating signals |
| Marina 50 | xlsx:ChIJEcBVWeijpBIR_yUKK2_1q1I | `marina-50-barcelona` | yes | Carrer de la Marina, 50, Local | false | only 2/5 contact+rating signals |
| Weed Cannabis Club | xlsx:ChIJTdVG8IqZpBIR9NFhEHZ1G9M | `weed-cannabis-club-barcelona` | yes | Carrer d'Aragó, 60 | false | only 2/5 contact+rating signals |
| Bulldog | xlsx:ChIJUyAvOdejpBIROH7mP28SGrU | `bulldog-barcelona` | yes | Carrer d'Aribau, 71 | false | possible duplicate; only 1/5 contact+rating signals |
| Woods Social Club | xlsx:ChIJSzg5SGqjpBIRotJPMi6Vn9E | `woods-social-club-barcelona` | yes | Carrer de Sant Germà, 6 | false | only 1/5 contact+rating signals |
| SOCIAL CLUB LA CASA DE CANJA | xlsx:ChIJj1crvEGZpBIRlz7AyJ62dqQ | `social-club-la-casa-de-canja-barcelona` | yes | Carrer de Gelabert, 32 | false | only 1/5 contact+rating signals |
| Jungle Boys Weed Club | xlsx:ChIJT39xew2jpBIRSbuwQaEfgNk | `jungle-boys-weed-club-barcelona` | yes | Carrer de Fluvià, 107 | false | only 2/5 contact+rating signals |
| The royal bunker | xlsx:ChIJ90g0kLyjpBIRC269wWOZqvc | `the-royal-bunker-barcelona` | yes | Passeig de Picasso, 36 | false | only 2/5 contact+rating signals |
| Calibis | xlsx:ChIJYcedjEKjpBIRDReGZ_bG3Z0 | `calibis-barcelona` | yes | Carrer del Regomir, 8 | false | possible duplicate; only 2/5 contact+rating signals |
| Grinder Weed Club | xlsx:ChIJv-Qse0-jpBIR4S2Eq4bdUy0 | `grinder-weed-club-barcelona` | yes | Carrer de Lancaster, 4, Local | false | only 2/5 contact+rating signals |
| Weed Shop Barcelona | xlsx:ChIJVYrCfs2jpBIRg5kzlv-Maxo | `weed-shop-barcelona` | yes | Carrer de Casanova, 31 | false | possible duplicate; only 2/5 contact+rating signals |
| Hash Social Club | xlsx:ChIJA_-iNXKjpBIRVBdJZfbvqDk | `hash-social-club-barcelona` | yes | Carrer del Bruc, 60 | false | possible duplicate; only 2/5 contact+rating signals |
| Belveda | xlsx:ChIJD6CTIdKipBIRSO0ycdhHk88 | `belveda-barcelona` | yes | Carrer de la Renaixença, 14-18 | false | only 2/5 contact+rating signals |
| Organic Dream | xlsx:ChIJ4wk6wseipBIRozwfeQr6HWU | `organic-dream-barcelona` | yes | Carrer de l'Encarnació, 172 | false | only 2/5 contact+rating signals |
| Social Club Bless | xlsx:ChIJAYETLZqjpBIR33k6yy7Zedw | `social-club-bless-barcelona` | yes | Carrer de los Castillejos, 168 | false | only 2/5 contact+rating signals |
| Three Monkeys Cannabis Club | xlsx:ChIJoWB89a-jpBIRzci-O2mzeEM | `three-monkeys-cannabis-club-barcelona` | yes | Carrer Nou de la Rambla, 161 | false | only 2/5 contact+rating signals |
| Dam Square BCN High Association | xlsx:ChIJ3_ejKMqjpBIRMoPseWmQ4BI | `dam-square-bcn-high-association-barcelona` | yes | Carrer de la Mare de Déu del Pilar, 26 | false | only 2/5 contact+rating signals |
| Marieta Weed Club Barcelona | xlsx:ChIJkdZDtPCjpBIRxC1BnaRlbto | `marieta-weed-club-barcelona` | yes | Carrer de la Creu dels Molers, 59 | false | only 2/5 contact+rating signals |
| Social Club Pixel | xlsx:ChIJoScAW8WjpBIR0kdHclzBgnw | `social-club-pixel-barcelona` | yes | Carrer de Rossend Nobas, 15 | false | only 1/5 contact+rating signals |
| NATIVE CLUB | xlsx:ChIJkfPZSXCjpBIRY-0sa9wd8uY | `native-club-barcelona` | yes | Carrer de la Rosa, 3 | false | only 2/5 contact+rating signals |
| The Paddy Plant | xlsx:ChIJ85iH5SK9pBIRYALe9MqoAiE | `the-paddy-plant-barcelona` | yes | C/ de Muntaner, 265 | false | only 2/5 contact+rating signals |
| Phoenix Social Club Barcelona | xlsx:ChIJrR4RBGKZpBIR8yE9COtQwew | `phoenix-social-club-barcelona` | **no → inactive** | Gran Via de Carles III, 29 | false | no coordinates; only 2/5 contact+rating signals |
| Jungle Haze | xlsx:ChIJHzDm5p2jpBIRbETsnmngwNY | `jungle-haze-barcelona` | yes | Carrer de Sant Pere Més Alt, 29 | false | possible duplicate; only 2/5 contact+rating signals |
| Jungle haze club | xlsx:ChIJf0lhq6ajpBIR87c-Q7ZlA1I | `jungle-haze-club-barcelona` | yes | Carrer de Joan d'Àustria, 91 | false | only 1/5 contact+rating signals |
| Donutz 420 Weed Club | xlsx:ChIJh_L0jJCZpBIRDdG8BJVNiO4 | `donutz-420-weed-club-barcelona` | yes | Carrer de Berlín, 91 | false | only 2/5 contact+rating signals |
| House of Terps | xlsx:ChIJJ-oHhEijpBIRNtEPoe_-iEw | `house-of-terps-barcelona` | **no → inactive** | C/ de Padilla, 386B | false | no coordinates; only 2/5 contact+rating signals |
| Piramide Social Club | xlsx:ChIJBQIXHACjpBIRcfbY1cF-E4Q | `piramide-social-club-barcelona` | **no → inactive** | Carrer d'Entença, 18 | false | no coordinates; only 2/5 contact+rating signals |
| Ojo Social Club | xlsx:ChIJExWxNQCjpBIRn9SrDzwvGZ8 | `ojo-social-club-barcelona` | yes | Carrer de Puigmartí, 27 | false | only 1/5 contact+rating signals |
| Gelato Weed Club | xlsx:ChIJNxNLKyKjpBIRAaj0Sgh3H3I | `gelato-weed-club-barcelona` | yes | Carrer de Viladomat, 109 | false | possible duplicate; only 2/5 contact+rating signals |

## Existing DB rows matched (content never overwritten)

| DB slug | Matched entity | Via | Active | seoIndexable now | Action | Gate notes |
|---|---|---|---|---|---|---|
| `terpy-flavors-gallery-barcelona` | Terpy BCN [ssd:01_terpy_bcn] | placeId | true | false | none | only 2/5 contact+rating signals |
| `the-high-class-barcelona-weed-club-barcelona` | The High Class BCN [ssd:02_the_high_class_bcn] | placeId | true | false | none | only 2/5 contact+rating signals |
| `the-cut-barcelona` | The Cut Barcelona [ssd:03_the_cut_barcelona] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `bcn-kush-weed-club-barcelona` | BCN Kush [ssd:04_bcn_kush] | placeId | true | false | none | only 2/5 contact+rating signals |
| `dragon-club-barcelona` | Dragon Weed Club [ssd:05_dragon_weed_club] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `cube-barcelona` | Cube BCN [ssd:06_cube_bcn] | placeId | true | false | none | only 2/5 contact+rating signals |
| `cannabis-club-guru-barcelona` | Cannabis Club Guru [ssd:08_cannabis_club_guru] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `hollyweed-weed-club-barcelona` | Hollyweed Barcelona [ssd:10_hollyweed_barcelona] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `kush-house-bcn-social-club-barcelona` | Kush House BCN [ssd:14_kush_house_bcn] | placeId | true | false | none | only 2/5 contact+rating signals |
| `barcelona-weed-club-barcelona` | Barcelona Weed Club [ssd:19_barcelona_weed_club] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `mano-verde-barcelona` | Mano Verde Barcelona [ssd:26_mano_verde_barcelona] | placeId | true | false | none | only 2/5 contact+rating signals |
| `blunted-cannabis-social-club-barcelona` | Blunted Social Club [ssd:27_blunted_social_club] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `sticky-dabs-bcn-cannabis-social-club-barcelona` | Sticky Dabs BCN [ssd:28_sticky_dabs_bcn] | placeId | true | false | none | only 2/5 contact+rating signals |
| `blue-dream-weed-club-barcelona` | Blue Dream Weed Club [ssd:29_blue_dream_weed_club] | placeId | true | false | none | only 2/5 contact+rating signals |
| `zkittlez-weed-club-barcelona` | Zkittlez Weed Club [ssd:35_zkittlez_weed_club] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `mary-jane-weed-club-barcelona` | Mary Jane Weed Club [ssd:40_mary_jane_weed_club] | placeId | true | false | none | only 2/5 contact+rating signals |
| `chill-zone-cannabis-weed-club-barcelona` | ChillZone [ssd:42_chillzone] | placeId | true | false | none | only 2/5 contact+rating signals |
| `auc-weedoom-cannabis-club-weed-club-barcelona` | WEEDOM [ssd:49_weedom] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `la-cultura-social-club-barcelona` | La Cultura [ssd-hm:la_cultura] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `ice-tray-weed-club-barcelona` | Ice Tray Weed Club [ssd-hm:ice_tray_weed_club] | placeId | true | false | none | only 2/5 contact+rating signals |
| `atmosphere-social-club-barcelona` | Atmosphere Social Club [ssd-hm:atmosphere_social_club] | placeId | true | false | none | only 2/5 contact+rating signals |
| `the-good-guyz-barcelona` | The Good Guyz [xlsx:ChIJo7YMRl2jpBIRioHqs6IFw-I] | placeId | true | false | none | only 2/5 contact+rating signals |
| `smoke-weed-barcelona` | Smoke Weed Barcelona [xlsx:ChIJFeNxuMqjpBIRMk_EUMgq2JQ] | placeId | true | false | none | only 2/5 contact+rating signals |
| `cannabis-club-barcelona` | Cannabis Club Barcelona [xlsx:ChIJRQn6Xx2ZpBIRc5Pxbee5zNE] | placeId | true | false | none | only 2/5 contact+rating signals |
| `la-canna-bcn-private-social-club-barcelona` | La Canna Bcn Private Social Club [xlsx:ChIJ54RsbSijpBIR2vWUZK15eCo] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `house-barcelona` | House [xlsx:ChIJ3_zNP9GjpBIRPg1J0J3zVx0] | placeId | true | false | none | only 1/5 contact+rating signals |
| `the-hasher-club-barcelona` | The Hasher Club [xlsx:ChIJu7B_q8-jpBIRZm56GUGEN9A] | placeId | true | false | none | only 2/5 contact+rating signals |
| `stone-age-barcelona` | Stone age [xlsx:ChIJC_kxb-uZpBIRcaScvEnWKgo] | placeId | true | false | none | only 2/5 contact+rating signals |
| `grasshopper-weed-club-barcelona` | Grasshopper Weed Club [xlsx:ChIJ1aihYAejpBIRV-zsoP8DiiY] | placeId | false | false | none | no coordinates; only 1/5 contact+rating signals |
| `green-garden-social-club-barcelona` | Green Garden Social Club [xlsx:ChIJ0XzpioGjpBIRjFrPiNHw5v0] | placeId | true | false | none | only 2/5 contact+rating signals |
| `stonerz-bcn-social-weed-club-barcelona` | Stonerz Bcn Social Weed Club [xlsx:ChIJrfh8XQCjpBIR6oSLKk2tvEM] | placeId | true | false | none | only 2/5 contact+rating signals |
| `weedy-wonka-barcelona` | Weedy Wonka [xlsx:ChIJawACCQGjpBIRwWXuguSHyUo] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `nova-420-bcn-private-social-club-barcelona` | Nova 420 bcn private social club [xlsx:ChIJuzJqBKajpBIR6soxrhOnKoY] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `terps-social-club-barcelona` | Terps Social Club [xlsx:ChIJv_GpUeGjpBIRUmlsGTpIrEY] | placeId | false | false | none | possible duplicate; no coordinates; only 2/5 contact+rating signals |
| `highstreetbcn-barcelona` | HighstreetBCN [xlsx:ChIJa19vlk-jpBIRFi_Qkk5xKK4] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `hashtagbcn-social-club-barcelona` | Hashtagbcn Social Club [xlsx:ChIJ6056symjpBIR-S76QbncxVY] | placeId | true | false | none | only 2/5 contact+rating signals |
| `high-time-barcelona-private-social-club-barcelona` | High time Barcelona-Private social club [xlsx:ChIJIQsf4fujpBIRKW5zCVlQ1zM] | placeId | true | false | none | only 1/5 contact+rating signals |
| `coffeshop-weed-club-barcelona` | Coffeshop Weed Club Barcelona [xlsx:ChIJB8O0DwCjpBIRwuPz8SrmP00] | placeId | true | false | none | only 2/5 contact+rating signals |
| `the-corner-social-club-barcelona` | The Corner Social Club [xlsx:ChIJt3_a5OqjpBIRQEY7B_pp3uE] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `house-of-flavours-barcelona` | House Of Flavours [xlsx:ChIJl6EyH0iZpBIRLKA01XY-tmQ] | placeId | true | false | none | only 2/5 contact+rating signals |
| `buds-tree-private-weed-club-barcelona` | Buds Tree Private Weed Club [xlsx:ChIJeaTrJwCjpBIRSUUzxg0A2y8] | placeId | false | false | none | no coordinates; only 1/5 contact+rating signals |
| `diagonal-social-club-barcelona` | DIAGONAL SOCIAL CLUB BARCELONA [xlsx:ChIJPS92SuGZpBIR2H1I9SL6oSo] | placeId | true | false | none | only 2/5 contact+rating signals |
| `zaza-social-club-barcelona` | Zaza social club [xlsx:ChIJb8_wYwCjpBIRRE5szcmGZf8] | placeId | true | false | none | only 1/5 contact+rating signals |
| `haze-social-club-barcelona` | Haze Social Club [xlsx:ChIJ54nt7rejpBIRbjqygnMnM_I] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |
| `sunrise-social-club-barcelona` | sunrise social club [xlsx:ChIJXTH4A16jpBIRGsTNYj_alMI] | placeId | true | false | none | only 2/5 contact+rating signals |
| `cali-dream-social-club-barcelona` | Cali Dream Social Club Barcelona [xlsx:ChIJVZAbPQCjpBIR2FZYAUC49rc] | placeId | true | false | none | only 2/5 contact+rating signals |
| `rolling-stoned-barcelona` | Rolling Stoned [xlsx:ChIJWXSxfqWjpBIRXrBNSEa4nfM] | placeId | false | false | none | no coordinates; only 2/5 contact+rating signals |
| `zeta-social-club-barcelona` | Zeta Social Club [xlsx:ChIJq_ctqqKjpBIRat8dD1UyKuM] | placeId | true | false | none | only 2/5 contact+rating signals |
| `bushi-club-barcelona` | BUSHI CLUB [xlsx:ChIJE3S7VgCZpBIRFWui5yRAp9k] | placeId | false | false | none | no coordinates; only 1/5 contact+rating signals |
| `cali-weed-barcelona` | Cali Weed Barcelona [xlsx:ChIJAZz-SrKjpBIR8d3kXwOFZGY] | placeId | true | false | none | possible duplicate; only 2/5 contact+rating signals |

DB rows not matched by any source (untouched): `club-311-barcelona`, `the-green-lounge-madrid`

## Skipped

- GWA — Growers With Attitude [ssd-hm:gwa_growers_with_attitude] — permanently closed on Google
- La Rambla 19 [ssd-hm:la_rambla_19] — outside Barcelona municipality (Badalona), no street address
- Alma Cannabis Social Club [ssd-hm:alma_cannabis_social_club] — outside Barcelona municipality (L'Hospitalet de Llobregat), no street address
- Escala Cannabis Social Club [ssd-hm:escala_cannabis_social_club] — outside Barcelona municipality (L'Hospitalet de Llobregat), no street address

## Merges (dedupe)

- **Terpy BCN [ssd:01_terpy_bcn]**: merged xlsx #3 "Terpy Flavors Gallery" via name
- **The High Class BCN [ssd:02_the_high_class_bcn]**: merged xlsx #2 "The High Class Barcelona Weed Club" via name
- **The Cut Barcelona [ssd:03_the_cut_barcelona]**: merged xlsx #4 "The Cut Barcelona" via name
- **BCN Kush [ssd:04_bcn_kush]**: merged xlsx #5 "Bcn Kush Weed Club" via name
- **Dragon Weed Club [ssd:05_dragon_weed_club]**: merged xlsx #1 "Dragon club" via name
- **Cube BCN [ssd:06_cube_bcn]**: merged xlsx #6 "Cube Barcelona" via name
- **Circulo BCN [ssd:07_circulo_bcn]**: merged xlsx #53 "CÍRCULO" via name; coordinates re-geocoded from xlsx street address Carrer del Rec, 62 (SSD address is area-level; moved 0 m)
- **Cannabis Club Guru [ssd:08_cannabis_club_guru]**: merged xlsx #16 "Cannabis Club Guru" via name
- **Wizard Social Club [ssd:09_wizard_social_club]**: merged xlsx #58 "Wizard Social Club" via name
- **Hollyweed Barcelona [ssd:10_hollyweed_barcelona]**: merged xlsx #8 "Hollyweed Weed Club" via name
- **Kush House BCN [ssd:14_kush_house_bcn]**: merged xlsx #13 "Kush House BCN Social Club" via name
- **Barcelona Weed Club [ssd:19_barcelona_weed_club]**: merged xlsx #50 "Barcelona Weed Club" via name
- **Galeria Prim [ssd:25_galeria_prim]**: merged xlsx #72 "Galería Prim" via name
- **Mano Verde Barcelona [ssd:26_mano_verde_barcelona]**: merged xlsx #7 "Mano Verde Barcelona" via name
- **Blunted Social Club [ssd:27_blunted_social_club]**: merged xlsx #19 "Blunted Cannabis Social Club" via name
- **Sticky Dabs BCN [ssd:28_sticky_dabs_bcn]**: merged xlsx #23 "Sticky Dabs BCN Cannabis Social Club" via name
- **Blue Dream Weed Club [ssd:29_blue_dream_weed_club]**: merged xlsx #14 "Blue Dream Weed Club" via name; coordinates taken from existing SCM record (SSD address is area-level)
- **Cookies Weed Club [ssd:30_cookies_weed_club]**: merged xlsx #55 "Cookies Weed Club" via name
- **The Green Boutique [ssd:33_the_green_boutique]**: merged xlsx #75 "The Green Boutique Members Weed Club" via name; coordinates re-geocoded from xlsx street address Carrer del Comte Borrell, 109 (SSD address is area-level; moved 0 m)
- **Weed'z Up Cannabis Club [ssd:34_weeds_up_cannabis_club]**: merged xlsx #52 "Weed'z Up Cannabis Club Barcelona" via name
- **Zkittlez Weed Club [ssd:35_zkittlez_weed_club]**: merged xlsx #18 "Zkittlez Weed Club" via name
- **Gusto Green [ssd:36_gusto_green]**: merged xlsx #71 "Gusto Green Social Weed Club" via name
- **Sweet Oil Cannabis Club [ssd:37_sweet_oil_cannabis_club]**: merged xlsx #42 "Sweet Oil Cannabis Club Barcelona" via name; merged xlsx #60 "Sweet Oil Cannabis Club" via name
- **Zanzi Club [ssd:38_zanzi_club]**: merged xlsx #62 "Zanzi Club" via name
- **Mary Jane Weed Club [ssd:40_mary_jane_weed_club]**: merged xlsx #27 "Mary Jane Weed Club" via name
- **Dee Dee Cannabis Club [ssd:41_dee_dee_cannabis_club]**: merged xlsx #85 "Dee Dee Cannabis Club" via name
- **ChillZone [ssd:42_chillzone]**: merged xlsx #31 "Chill Zone (Cannabis & Weed Club)" via address+similar name; coordinates taken from existing SCM record (SSD address is area-level)
- **The Hub Weed Club [ssd:43_the_hub_weed_club]**: merged xlsx #89 "The Hub Weed Club" via name
- **The GG Club BCN [ssd:45_the_gg_club_bcn]**: merged xlsx #86 "SOCIAL CLUB - The GG Club BCN" via name; coordinates re-geocoded from xlsx street address Carrer de Déu i Mata, 139 (SSD address is area-level; moved 0 m)
- **Élevé Social Club [ssd:46_eleve_social_club]**: merged xlsx #87 "Élevé Social Club" via name; coordinates re-geocoded from xlsx street address Carrer de Sepúlveda, 36 (SSD address is area-level; moved 1319 m)
- **WEEDOM [ssd:49_weedom]**: merged xlsx #40 "Auc Weedoom Cannabis Club / Weed Club" via address+similar name
- **La Cultura [ssd-hm:la_cultura]**: merged xlsx #29 "La Cultura Social Club" via name
- **Sensi Social Club [ssd-hm:sensi_social_club]**: merged xlsx #63 "Sensi Social Club" via name
- **La Sagrada Maria Club [ssd-hm:la_sagrada_maria_club]**: merged xlsx #67 "La Sagrada Maria Club" via name
- **Ice Tray Weed Club [ssd-hm:ice_tray_weed_club]**: merged xlsx #37 "Ice Tray Weed Club" via name
- **Atmosphere Social Club [ssd-hm:atmosphere_social_club]**: merged xlsx #38 "Atmosphere Social Club" via name
- **Cobra Cannabis Club BCN [ssd-hm:cobra_cannabis_club_bcn]**: merged xlsx #77 "Cobra Cannabis Club Bcn" via name
- **Garden CSC [ssd-hm:garden_csc]**: merged xlsx #74 "Garden CSC Social Club" via name

## Possible duplicates (kept separate, listing gate fails for these)

- The Cut Barcelona [ssd:03_the_cut_barcelona] ↔ xlsx:ChIJawACCQGjpBIRwWXuguSHyUo (11 m apart, different name)
- Dragon Weed Club [ssd:05_dragon_weed_club] ↔ xlsx:ChIJA_-iNXKjpBIRVBdJZfbvqDk (same address, different name)
- Cannabis Club Guru [ssd:08_cannabis_club_guru] ↔ xlsx:ChIJYcedjEKjpBIRDReGZ_bG3Z0 (46 m apart, different name)
- Choko Social Club [ssd:12_choko_social_club] ↔ xlsx:ChIJAZz-SrKjpBIR8d3kXwOFZGY (same address, different name)
- Barcelona Weed Club [ssd:19_barcelona_weed_club] ↔ xlsx:ChIJVYrCfs2jpBIRg5kzlv-Maxo (18 m apart, different name)
- Nectar [ssd:21_nectar] ↔ xlsx:ChIJNxNLKyKjpBIRAaj0Sgh3H3I (same address, different name)
- Cookies Weed Club [ssd:30_cookies_weed_club] ↔ xlsx:ChIJ54nt7rejpBIRbjqygnMnM_I (15 m apart, different name)
- Zkittlez Weed Club [ssd:35_zkittlez_weed_club] ↔ xlsx:ChIJv_GpUeGjpBIRUmlsGTpIrEY (11 m apart, different name)
- Organic [ssd:44_organic] ↔ xlsx:ChIJHzDm5p2jpBIRbETsnmngwNY (same address, different name)
- Weedy Wonka [xlsx:ChIJawACCQGjpBIRwWXuguSHyUo] ↔ ssd:03_the_cut_barcelona (11 m apart, different name)
- Terps Social Club [xlsx:ChIJv_GpUeGjpBIRUmlsGTpIrEY] ↔ ssd:35_zkittlez_weed_club (11 m apart, different name)
- The Corner Social Club [xlsx:ChIJt3_a5OqjpBIRQEY7B_pp3uE] ↔ xlsx:ChIJUyAvOdejpBIROH7mP28SGrU (same address, different name)
- Haze Social Club [xlsx:ChIJ54nt7rejpBIRbjqygnMnM_I] ↔ ssd:30_cookies_weed_club (15 m apart, different name)
- Cali Weed Barcelona [xlsx:ChIJAZz-SrKjpBIR8d3kXwOFZGY] ↔ ssd:12_choko_social_club (same address, different name)
- Bulldog [xlsx:ChIJUyAvOdejpBIROH7mP28SGrU] ↔ xlsx:ChIJt3_a5OqjpBIRQEY7B_pp3uE (same address, different name)
- Calibis [xlsx:ChIJYcedjEKjpBIRDReGZ_bG3Z0] ↔ ssd:08_cannabis_club_guru (46 m apart, different name)
- Weed Shop Barcelona [xlsx:ChIJVYrCfs2jpBIRg5kzlv-Maxo] ↔ ssd:19_barcelona_weed_club (18 m apart, different name)
- Hash Social Club [xlsx:ChIJA_-iNXKjpBIRVBdJZfbvqDk] ↔ ssd:05_dragon_weed_club (same address, different name)
- Jungle Haze [xlsx:ChIJHzDm5p2jpBIRbETsnmngwNY] ↔ ssd:44_organic (same address, different name)
- Gelato Weed Club [xlsx:ChIJNxNLKyKjpBIRAaj0Sgh3H3I] ↔ ssd:21_nectar (same address, different name)

## Notes

- Membership fees ("directory estimate"), live hours snapshots, product focus and research notes are stored only under `dataProvenance.private` and must never be rendered.
- `languages` are lowercase ISO 639-1 codes (es, en, ca, ...).
- Rich-tier gate: coordinates + ≥3 photos + club-content.json entry (or, without an entry, the listing gate). Listing gate: not suspicious, not a possible duplicate, coordinates, street address and ≥3 of phone/website/Instagram/rating with ≥20 reviews/weekly hours.
- Clubs without an address-level coordinate are inserted with `isActive=false`, `takedownReason=QUALITY_HOLD` (same policy as the June 2026 import).
