# Barcelona directory import — APPLY

Generated 2026-11-29T17:16:30.886Z by `scripts/import-barcelona-directory.ts` with `--enrich-existing`.
Sources: SSD `D:\Barcelona_Cannabis_Clubs` (49 rich folders, 30 honourable mentions), xlsx (100 rows), club-content.json: 49 entries.

## Summary

| Metric | Count |
|---|---|
| Unique clubs after dedupe | 136 |
| Skipped (Club 311 guard) | 1 |
| Skipped (other) | 4 |
| New rows — rich tier | 0 |
| New rows — listing tier | 0 |
| New rows indexable (seoIndexable=true) | 0 (rich 0, listing 0) |
| New rows held inactive (no coordinates) | 0 |
| Existing DB rows matched | 135 (of which Top-49 rich: 49) |
| Matched rows to flip seoIndexable=true | 45 (pre-existing 26, importer-owned 19) |
| Importer-owned rows to flip seoIndexable=false | 0 |
| Existing rows enriched (--enrich-existing) | 18 |
| Photos for new rich rows (after sha256 dedupe) | 0 |
| Duplicate photo files dropped | 0 |
| Nominatim: requests / cache hits / accepted / rejected / failed | 0 / 31 / 0 / 0 / 0 |
| APPLIED: inserted / photos uploaded / indexable set / indexable unset / enriched | 0 / 79 / 45 / 0 / 18 |
| Photo storage | Supabase Storage bucket `club-photos` (public) |

## Club 311 guard

Club 311 row `club-311-barcelona` updatedAt before: `2026-06-08T11:52:53.139Z`, after: `2026-06-08T11:52:53.139Z` — **unchanged**.
SSD folder `32_weed_club_311` is excluded at load time.
- skipped Weed Club 311 [xlsx:ChIJPXTPKnqjpBIRN4jMDYgPnH8] — matched on: name contains 311, address Lepant 311, within 50 m of Club 311

## Rich tier (SSD Top 49)

| # | Club | Action | Slug | Photos | Content | Indexable | Gate notes |
|---|---|---|---|---|---|---|---|
| 1 | Terpy BCN | existing (placeId, ENRICH) | `terpy-flavors-gallery-barcelona` | db 0 / ssd 5 | — | true (flip) |  |
| 2 | The High Class BCN | existing (placeId, ENRICH) | `the-high-class-barcelona-weed-club-barcelona` | db 0 / ssd 5 | — | true (flip) |  |
| 3 | The Cut Barcelona | existing (placeId, ENRICH) | `the-cut-barcelona` | db 0 / ssd 9 | — | true (flip) |  |
| 4 | BCN Kush | existing (placeId, ENRICH) | `bcn-kush-weed-club-barcelona` | db 0 / ssd 9 | — | true (flip) |  |
| 5 | Dragon Weed Club | existing (placeId, ENRICH) | `dragon-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos |
| 6 | Cube BCN | existing (placeId, ENRICH) | `cube-barcelona` | db 0 / ssd 5 | — | true (flip) |  |
| 7 | Circulo BCN | existing (importKey, importer-owned) | `circulo-barcelona` | db 3 / ssd 3 | — | true |  |
| 8 | Cannabis Club Guru | existing (placeId, ENRICH) | `cannabis-club-guru-barcelona` | db 0 / ssd 3 | — | true (flip) |  |
| 9 | Wizard Social Club | existing (importKey, importer-owned) | `wizard-social-club-barcelona` | db 11 / ssd 11 | — | true |  |
| 10 | Hollyweed Barcelona | existing (placeId, ENRICH) | `hollyweed-weed-club-barcelona` | db 0 / ssd 6 | — | true (flip) |  [row inactive] |
| 11 | RDM | existing (importKey, importer-owned) | `rdm-barcelona` | db 4 / ssd 4 | — | true |  |
| 12 | Choko Social Club | existing (importKey, importer-owned) | `choko-social-club-barcelona` | db 10 / ssd 10 | — | true |  |
| 13 | WeFlowers | existing (importKey, importer-owned) | `weflowers-barcelona` | db 8 / ssd 8 | — | true |  |
| 14 | Kush House BCN | existing (placeId, ENRICH) | `kush-house-bcn-social-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos |
| 15 | Smoke Signals | existing (importKey, importer-owned) | `smoke-signals-barcelona` | db 3 / ssd 3 | — | true |  |
| 16 | Dr. Dou Social Club | existing (importKey, importer-owned) | `dr-dou-social-club-barcelona` | db 5 / ssd 5 | — | true |  |
| 17 | Green Planet Cannabis Club | existing (importKey, importer-owned) | `green-planet-cannabis-club-barcelona` | db 6 / ssd 6 | — | true |  |
| 18 | 1UP Social Club | existing (importKey, importer-owned) | `1up-social-club-barcelona` | db 12 / ssd 12 | — | true |  |
| 19 | Barcelona Weed Club | existing (placeId, ENRICH) | `barcelona-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos |
| 20 | Green Palace | existing (importKey, importer-owned) | `green-palace-barcelona` | db 8 / ssd 8 | — | true |  |
| 21 | Nectar | existing (importKey, importer-owned) | `nectar-barcelona` | db 8 / ssd 8 | — | true |  |
| 22 | HQ Barcelona | existing (importKey, importer-owned) | `hq-barcelona-barcelona` | db 12 / ssd 12 | — | true |  |
| 23 | Dr. Resin | existing (importKey, importer-owned) | `dr-resin-barcelona` | db 11 / ssd 11 | — | true |  |
| 24 | G13 Weed Barcelona | existing (importKey, importer-owned) | `g13-weed-barcelona-barcelona` | db 3 / ssd 3 | — | true |  |
| 25 | Galeria Prim | existing (importKey, importer-owned) | `galeria-prim-barcelona` | db 4 / ssd 4 | — | true |  |
| 26 | Mano Verde Barcelona | existing (placeId, ENRICH) | `mano-verde-barcelona` | db 0 / ssd 4 | — | true (flip) |  |
| 27 | Blunted Social Club | existing (placeId, ENRICH) | `blunted-cannabis-social-club-barcelona` | db 0 / ssd 6 | — | true (flip) |  [row inactive] |
| 28 | Sticky Dabs BCN | existing (placeId, ENRICH) | `sticky-dabs-bcn-cannabis-social-club-barcelona` | db 0 / ssd 7 | — | true (flip) |  |
| 29 | Blue Dream Weed Club | existing (placeId, ENRICH) | `blue-dream-weed-club-barcelona` | db 0 / ssd 5 | — | true (flip) |  |
| 30 | Cookies Weed Club | existing (importKey, importer-owned) | `cookies-weed-club-barcelona` | db 3 / ssd 3 | — | true |  |
| 31 | Green Age | existing (importKey, importer-owned) | `green-age-barcelona` | db 5 / ssd 5 | — | true |  |
| 33 | The Green Boutique | existing (importKey, importer-owned) | `the-green-boutique-members-weed-club-barcelona` | db 7 / ssd 7 | — | true |  |
| 34 | Weed'z Up Cannabis Club | existing (importKey, importer-owned) | `weedz-up-cannabis-club-barcelona` | db 4 / ssd 4 | — | true |  |
| 35 | Zkittlez Weed Club | existing (placeId, ENRICH) | `zkittlez-weed-club-barcelona` | db 0 / ssd 3 | — | true (flip) |  |
| 36 | Gusto Green | existing (importKey, importer-owned) | `gusto-green-social-weed-club-barcelona` | db 2 / ssd 2 | — | false | only 2 photos |
| 37 | Sweet Oil Cannabis Club | existing (importKey, importer-owned) | `sweet-oil-cannabis-club-barcelona` | db 2 / ssd 2 | — | false | only 2 photos |
| 38 | Zanzi Club | existing (importKey, importer-owned) | `zanzi-club-barcelona` | db 9 / ssd 9 | — | true |  |
| 39 | Jungle 13 Social Club | existing (importKey, importer-owned) | `jungle-13-social-club-barcelona` | db 6 / ssd 6 | — | true |  |
| 40 | Mary Jane Weed Club | existing (placeId, ENRICH) | `mary-jane-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos |
| 41 | Dee Dee Cannabis Club | existing (importKey, importer-owned) | `dee-dee-cannabis-club-barcelona` | db 4 / ssd 4 | — | false | in "Verify These" sheet |
| 42 | ChillZone | existing (placeId, ENRICH) | `chill-zone-cannabis-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos |
| 43 | The Hub Weed Club | existing (importKey, importer-owned) | `the-hub-weed-club-barcelona` | db 4 / ssd 4 | — | false | no coordinates [row inactive] |
| 44 | Organic | existing (importKey, importer-owned) | `organic-barcelona` | db 4 / ssd 4 | — | true |  |
| 45 | The GG Club BCN | existing (importKey, importer-owned) | `social-club-the-gg-club-bcn-barcelona` | db 3 / ssd 3 | — | true |  |
| 46 | Élevé Social Club | existing (importKey, importer-owned) | `eleve-social-club-barcelona` | db 6 / ssd 6 | — | true |  |
| 47 | Friends Lounge BCN | existing (importKey, importer-owned) | `friends-lounge-bcn-barcelona` | db 2 / ssd 2 | — | false | only 2 photos |
| 48 | La Orquesta | existing (importKey, importer-owned) | `la-orquesta-barcelona` | db 6 / ssd 6 | — | true |  |
| 49 | WEEDOM | existing (placeId, ENRICH) | `auc-weedoom-cannabis-club-weed-club-barcelona` | db 0 / ssd 2 | — | false | only 2 photos [row inactive] |
| 50 | Treechome Club | existing (importKey, importer-owned) | `treechome-club-barcelona` | db 6 / ssd 6 | — | true |  |

## Listing tier — new rows

| Club | Key | Slug | Coords | Address | Indexable | Gate notes |
|---|---|---|---|---|---|---|

## Existing DB rows matched (content never overwritten)

| DB slug | Matched entity | Via | Active | seoIndexable now | Action | Gate notes |
|---|---|---|---|---|---|---|
| `terpy-flavors-gallery-barcelona` | Terpy BCN [ssd:01_terpy_bcn] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +5 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `the-high-class-barcelona-weed-club-barcelona` | The High Class BCN [ssd:02_the_high_class_bcn] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +5 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `the-cut-barcelona` | The Cut Barcelona [ssd:03_the_cut_barcelona] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +9 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `bcn-kush-weed-club-barcelona` | BCN Kush [ssd:04_bcn_kush] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +9 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `dragon-club-barcelona` | Dragon Weed Club [ssd:05_dragon_weed_club] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `cube-barcelona` | Cube BCN [ssd:06_cube_bcn] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +5 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `circulo-barcelona` | Circulo BCN [ssd:07_circulo_bcn] | importKey | true | true | importer-owned: no change |  |
| `cannabis-club-guru-barcelona` | Cannabis Club Guru [ssd:08_cannabis_club_guru] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +3 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `wizard-social-club-barcelona` | Wizard Social Club [ssd:09_wizard_social_club] | importKey | true | true | importer-owned: no change |  |
| `hollyweed-weed-club-barcelona` | Hollyweed Barcelona [ssd:10_hollyweed_barcelona] | placeId | false | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, amenities, localizedContent, dataProvenance, coordinates(was {}), isActive=true, verificationStatus=UNVERIFIED, takedownReason/Notes=null, +6 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `rdm-barcelona` | RDM [ssd:11_rdm] | importKey | true | true | importer-owned: no change |  |
| `choko-social-club-barcelona` | Choko Social Club [ssd:12_choko_social_club] | importKey | true | true | importer-owned: no change |  |
| `weflowers-barcelona` | WeFlowers [ssd:13_weflowers] | importKey | true | true | importer-owned: no change |  |
| `kush-house-bcn-social-club-barcelona` | Kush House BCN [ssd:14_kush_house_bcn] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `smoke-signals-barcelona` | Smoke Signals [ssd:15_smoke_signals] | importKey | true | true | importer-owned: no change |  |
| `dr-dou-social-club-barcelona` | Dr. Dou Social Club [ssd:16_dr_dou_social_club] | importKey | true | true | importer-owned: no change |  |
| `green-planet-cannabis-club-barcelona` | Green Planet Cannabis Club [ssd:17_green_planet_cannabis_club] | importKey | true | true | importer-owned: no change |  |
| `1up-social-club-barcelona` | 1UP Social Club [ssd:18_1up_social_club] | importKey | true | true | importer-owned: no change |  |
| `barcelona-weed-club-barcelona` | Barcelona Weed Club [ssd:19_barcelona_weed_club] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `green-palace-barcelona` | Green Palace [ssd:20_green_palace] | importKey | true | true | importer-owned: no change |  |
| `nectar-barcelona` | Nectar [ssd:21_nectar] | importKey | true | true | importer-owned: no change |  |
| `hq-barcelona-barcelona` | HQ Barcelona [ssd:22_hq_barcelona] | importKey | true | true | importer-owned: no change |  |
| `dr-resin-barcelona` | Dr. Resin [ssd:23_dr_resin] | importKey | true | true | importer-owned: no change |  |
| `g13-weed-barcelona-barcelona` | G13 Weed Barcelona [ssd:24_g13_weed_barcelona] | importKey | true | true | importer-owned: no change |  |
| `galeria-prim-barcelona` | Galeria Prim [ssd:25_galeria_prim] | importKey | true | true | importer-owned: no change |  |
| `mano-verde-barcelona` | Mano Verde Barcelona [ssd:26_mano_verde_barcelona] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +4 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `blunted-cannabis-social-club-barcelona` | Blunted Social Club [ssd:27_blunted_social_club] | placeId | false | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, coordinates(was {}), isActive=true, verificationStatus=UNVERIFIED, takedownReason/Notes=null, +6 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `sticky-dabs-bcn-cannabis-social-club-barcelona` | Sticky Dabs BCN [ssd:28_sticky_dabs_bcn] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +7 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `blue-dream-weed-club-barcelona` | Blue Dream Weed Club [ssd:29_blue_dream_weed_club] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +5 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `cookies-weed-club-barcelona` | Cookies Weed Club [ssd:30_cookies_weed_club] | importKey | true | true | importer-owned: no change |  |
| `green-age-barcelona` | Green Age [ssd:31_green_age] | importKey | true | true | importer-owned: no change |  |
| `the-green-boutique-members-weed-club-barcelona` | The Green Boutique [ssd:33_the_green_boutique] | importKey | true | true | importer-owned: no change |  |
| `weedz-up-cannabis-club-barcelona` | Weed'z Up Cannabis Club [ssd:34_weeds_up_cannabis_club] | importKey | true | true | importer-owned: no change |  |
| `zkittlez-weed-club-barcelona` | Zkittlez Weed Club [ssd:35_zkittlez_weed_club] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +3 ClubPhoto, images, coverImageUrl, seoIndexable=true |  |
| `gusto-green-social-weed-club-barcelona` | Gusto Green [ssd:36_gusto_green] | importKey | true | false | importer-owned: no change | only 2 photos |
| `sweet-oil-cannabis-club-barcelona` | Sweet Oil Cannabis Club [ssd:37_sweet_oil_cannabis_club] | importKey | true | false | importer-owned: no change | only 2 photos |
| `zanzi-club-barcelona` | Zanzi Club [ssd:38_zanzi_club] | importKey | true | true | importer-owned: no change |  |
| `jungle-13-social-club-barcelona` | Jungle 13 Social Club [ssd:39_jungle_13_social_club] | importKey | true | true | importer-owned: no change |  |
| `mary-jane-weed-club-barcelona` | Mary Jane Weed Club [ssd:40_mary_jane_weed_club] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `dee-dee-cannabis-club-barcelona` | Dee Dee Cannabis Club [ssd:41_dee_dee_cannabis_club] | importKey | true | false | importer-owned: no change | in "Verify These" sheet |
| `chill-zone-cannabis-weed-club-barcelona` | ChillZone [ssd:42_chillzone] | placeId | true | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `the-hub-weed-club-barcelona` | The Hub Weed Club [ssd:43_the_hub_weed_club] | importKey | false | false | importer-owned: no change | no coordinates |
| `organic-barcelona` | Organic [ssd:44_organic] | importKey | true | true | importer-owned: no change |  |
| `social-club-the-gg-club-bcn-barcelona` | The GG Club BCN [ssd:45_the_gg_club_bcn] | importKey | true | true | importer-owned: no change |  |
| `eleve-social-club-barcelona` | Élevé Social Club [ssd:46_eleve_social_club] | importKey | true | true | importer-owned: no change |  |
| `friends-lounge-bcn-barcelona` | Friends Lounge BCN [ssd:47_friends_lounge_bcn] | importKey | true | false | importer-owned: no change | only 2 photos |
| `la-orquesta-barcelona` | La Orquesta [ssd:48_la_orquesta] | importKey | true | true | importer-owned: no change |  |
| `auc-weedoom-cannabis-club-weed-club-barcelona` | WEEDOM [ssd:49_weedom] | placeId | false | false | ENRICH: scmRank, scmScore, scmScoreBreakdown, languages, minAge, phoneNumber, amenities, localizedContent, dataProvenance, coordinates(was {}), isActive=true, verificationStatus=UNVERIFIED, takedownReason/Notes=null, +2 ClubPhoto, images, coverImageUrl | only 2 photos |
| `treechome-club-barcelona` | Treechome Club [ssd:50_treechome_club] | importKey | true | true | importer-owned: no change |  |
| `la-cultura-social-club-barcelona` | La Cultura [ssd-hm:la_cultura] | placeId | false | false | none | no coordinates |
| `uncles-farm-barcelona` | Uncle's Farm [ssd-hm:uncles_farm] | importKey | false | false | importer-owned: no change | no coordinates; no street address; no Google rating; no website or Instagram |
| `pengz-barcelona` | Pengz [ssd-hm:pengz] | importKey | true | false | importer-owned: no change | no street address; no website or Instagram |
| `sensi-social-club-barcelona` | Sensi Social Club [ssd-hm:sensi_social_club] | importKey | true | false | set seoIndexable=true |  |
| `green-monkey-barcelona-barcelona` | Green Monkey Barcelona [ssd-hm:green_monkey_barcelona] | importKey | false | false | importer-owned: no change | no coordinates; no street address; no Google rating; no website or Instagram |
| `la-maria-gracia-club-barcelona` | La Maria Gràcia Club [ssd-hm:la_maria_gracia_club] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `la-cima-club-gracia-barcelona` | La Cima Club Gràcia [ssd-hm:la_cima_club_gracia] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `alcatraz-barcelona-barcelona` | Alcatraz Barcelona [ssd-hm:alcatraz_barcelona] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `smoke-green-barcelona` | Smoke Green [ssd-hm:smoke_green] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `asociacion-senzi-barcelona` | Asociación Senzi [ssd-hm:asociacion_senzi] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `abcda-barcelona` | ABCDA [ssd-hm:abcda] | importKey | true | false | importer-owned: no change | no Google rating; no website or Instagram |
| `la-sagrada-maria-club-barcelona` | La Sagrada Maria Club [ssd-hm:la_sagrada_maria_club] | importKey | true | true | importer-owned: no change |  |
| `barceloca-barcelona` | Barceloca [ssd-hm:barceloca] | importKey | false | false | importer-owned: no change | no coordinates; no Google rating; no website or Instagram |
| `mariland-barcelona` | Mariland [ssd-hm:mariland] | importKey | false | false | importer-owned: no change | no coordinates; no Google rating; no website or Instagram |
| `hardala-barcelona` | Hardala [ssd-hm:hardala] | importKey | false | false | importer-owned: no change | no coordinates; no Google rating; no website or Instagram |
| `059-social-club-barcelona` | 059 Social Club [ssd-hm:059_social_club] | importKey | false | false | importer-owned: no change | no coordinates; no Google rating; no website or Instagram |
| `asociacion-bliss-barcelona` | Asociación Bliss [ssd-hm:asociacion_bliss] | importKey | false | false | importer-owned: no change | no coordinates; no Google rating; no website or Instagram |
| `el-kiff-barcelona` | El Kiff [ssd-hm:el_kiff] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `amnesia-haze-barcelona` | Amnesia Haze [ssd-hm:amnesia_haze] | importKey | false | false | importer-owned: no change | no coordinates; no street address; no Google rating; no website or Instagram |
| `botanik-barcelona` | Botanik [ssd-hm:botanik] | importKey | false | false | importer-owned: no change | no coordinates; no street address; no Google rating; no website or Instagram |
| `ice-tray-weed-club-barcelona` | Ice Tray Weed Club [ssd-hm:ice_tray_weed_club] | placeId | true | false | set seoIndexable=true |  |
| `atmosphere-social-club-barcelona` | Atmosphere Social Club [ssd-hm:atmosphere_social_club] | placeId | true | false | set seoIndexable=true |  |
| `cobra-cannabis-club-bcn-barcelona` | Cobra Cannabis Club BCN [ssd-hm:cobra_cannabis_club_bcn] | importKey | true | false | set seoIndexable=true |  |
| `free-time-club-barcelona` | Free Time Club [ssd-hm:free_time_club] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `high-sky-club-barcelona` | High Sky Club [ssd-hm:high_sky_club] | importKey | false | false | importer-owned: no change | no coordinates; no street address; no Google rating; no website or Instagram |
| `garden-csc-social-club-barcelona` | Garden CSC [ssd-hm:garden_csc] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `the-good-guyz-barcelona` | The Good Guyz [xlsx:ChIJo7YMRl2jpBIRioHqs6IFw-I] | placeId | true | false | set seoIndexable=true |  |
| `smoke-weed-barcelona` | Smoke Weed Barcelona [xlsx:ChIJFeNxuMqjpBIRMk_EUMgq2JQ] | placeId | true | false | set seoIndexable=true |  |
| `cannabis-club-barcelona` | Cannabis Club Barcelona [xlsx:ChIJRQn6Xx2ZpBIRc5Pxbee5zNE] | placeId | true | false | set seoIndexable=true |  |
| `la-canna-bcn-private-social-club-barcelona` | La Canna Bcn Private Social Club [xlsx:ChIJ54RsbSijpBIR2vWUZK15eCo] | placeId | false | false | none | no coordinates |
| `house-barcelona` | House [xlsx:ChIJ3_zNP9GjpBIRPg1J0J3zVx0] | placeId | true | false | none | no website or Instagram |
| `the-hasher-club-barcelona` | The Hasher Club [xlsx:ChIJu7B_q8-jpBIRZm56GUGEN9A] | placeId | true | false | set seoIndexable=true |  |
| `stone-age-barcelona` | Stone age [xlsx:ChIJC_kxb-uZpBIRcaScvEnWKgo] | placeId | true | false | set seoIndexable=true |  |
| `grasshopper-weed-club-barcelona` | Grasshopper Weed Club [xlsx:ChIJ1aihYAejpBIRV-zsoP8DiiY] | placeId | false | false | none | no coordinates; no website or Instagram |
| `green-garden-social-club-barcelona` | Green Garden Social Club [xlsx:ChIJ0XzpioGjpBIRjFrPiNHw5v0] | placeId | true | false | set seoIndexable=true |  |
| `stonerz-bcn-social-weed-club-barcelona` | Stonerz Bcn Social Weed Club [xlsx:ChIJrfh8XQCjpBIR6oSLKk2tvEM] | placeId | true | false | set seoIndexable=true |  |
| `weedy-wonka-barcelona` | Weedy Wonka [xlsx:ChIJawACCQGjpBIRwWXuguSHyUo] | placeId | true | false | none | possible duplicate |
| `nova-420-bcn-private-social-club-barcelona` | Nova 420 bcn private social club [xlsx:ChIJuzJqBKajpBIR6soxrhOnKoY] | placeId | false | false | none | no coordinates |
| `terps-social-club-barcelona` | Terps Social Club [xlsx:ChIJv_GpUeGjpBIRUmlsGTpIrEY] | placeId | false | false | none | possible duplicate; no coordinates |
| `highstreetbcn-barcelona` | HighstreetBCN [xlsx:ChIJa19vlk-jpBIRFi_Qkk5xKK4] | placeId | false | false | none | no coordinates |
| `hashtagbcn-social-club-barcelona` | Hashtagbcn Social Club [xlsx:ChIJ6056symjpBIR-S76QbncxVY] | placeId | true | false | set seoIndexable=true |  |
| `high-time-barcelona-private-social-club-barcelona` | High time Barcelona-Private social club [xlsx:ChIJIQsf4fujpBIRKW5zCVlQ1zM] | placeId | true | false | none | no website or Instagram |
| `coffeshop-weed-club-barcelona` | Coffeshop Weed Club Barcelona [xlsx:ChIJB8O0DwCjpBIRwuPz8SrmP00] | placeId | true | false | set seoIndexable=true |  |
| `the-corner-social-club-barcelona` | The Corner Social Club [xlsx:ChIJt3_a5OqjpBIRQEY7B_pp3uE] | placeId | true | false | none | possible duplicate |
| `house-of-flavours-barcelona` | House Of Flavours [xlsx:ChIJl6EyH0iZpBIRLKA01XY-tmQ] | placeId | true | false | set seoIndexable=true |  |
| `buds-tree-private-weed-club-barcelona` | Buds Tree Private Weed Club [xlsx:ChIJeaTrJwCjpBIRSUUzxg0A2y8] | placeId | false | false | none | no coordinates; no website or Instagram |
| `diagonal-social-club-barcelona` | DIAGONAL SOCIAL CLUB BARCELONA [xlsx:ChIJPS92SuGZpBIR2H1I9SL6oSo] | placeId | true | false | set seoIndexable=true |  |
| `zaza-social-club-barcelona` | Zaza social club [xlsx:ChIJb8_wYwCjpBIRRE5szcmGZf8] | placeId | true | false | none | no website or Instagram |
| `haze-social-club-barcelona` | Haze Social Club [xlsx:ChIJ54nt7rejpBIRbjqygnMnM_I] | placeId | true | false | none | possible duplicate |
| `sunrise-social-club-barcelona` | sunrise social club [xlsx:ChIJXTH4A16jpBIRGsTNYj_alMI] | placeId | true | false | set seoIndexable=true |  |
| `cali-dream-social-club-barcelona` | Cali Dream Social Club Barcelona [xlsx:ChIJVZAbPQCjpBIR2FZYAUC49rc] | placeId | true | false | none | only 39 Google reviews (<50) |
| `rolling-stoned-barcelona` | Rolling Stoned [xlsx:ChIJWXSxfqWjpBIRXrBNSEa4nfM] | placeId | false | false | none | no coordinates; only 31 Google reviews (<50) |
| `zeta-social-club-barcelona` | Zeta Social Club [xlsx:ChIJq_ctqqKjpBIRat8dD1UyKuM] | placeId | true | false | none | only 27 Google reviews (<50) |
| `bushi-club-barcelona` | BUSHI CLUB [xlsx:ChIJE3S7VgCZpBIRFWui5yRAp9k] | placeId | false | false | none | no coordinates; only 11 Google reviews (<50) |
| `cali-weed-barcelona` | Cali Weed Barcelona [xlsx:ChIJAZz-SrKjpBIR8d3kXwOFZGY] | placeId | true | false | none | possible duplicate |
| `kush-weed-coffeeshop-barcelona` | Kush Weed Coffeeshop [xlsx:ChIJ4YJUyfuipBIRrZz9TVSvhio] | importKey | true | false | set seoIndexable=true |  |
| `monoloco-social-club-bcn-barcelona` | Monoloco Social Club bcn [xlsx:ChIJjdkQhVmjpBIR5NtlDQh5P50] | importKey | true | false | set seoIndexable=true |  |
| `kintsugi-cannabis-club-barcelona` | Kintsugi Cannabis Club [xlsx:ChIJD-wFHWyjpBIR1Qu-rCU6oWA] | importKey | true | false | set seoIndexable=true |  |
| `marina-50-barcelona` | Marina 50 [xlsx:ChIJEcBVWeijpBIR_yUKK2_1q1I] | importKey | true | false | set seoIndexable=true |  |
| `weed-cannabis-club-barcelona` | Weed Cannabis Club [xlsx:ChIJTdVG8IqZpBIR9NFhEHZ1G9M] | importKey | true | false | set seoIndexable=true |  |
| `bulldog-barcelona` | Bulldog [xlsx:ChIJUyAvOdejpBIROH7mP28SGrU] | importKey | true | false | importer-owned: no change | possible duplicate; no website or Instagram |
| `woods-social-club-barcelona` | Woods Social Club [xlsx:ChIJSzg5SGqjpBIRotJPMi6Vn9E] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `social-club-la-casa-de-canja-barcelona` | SOCIAL CLUB LA CASA DE CANJA [xlsx:ChIJj1crvEGZpBIRlz7AyJ62dqQ] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `jungle-boys-weed-club-barcelona` | Jungle Boys Weed Club [xlsx:ChIJT39xew2jpBIRSbuwQaEfgNk] | importKey | true | false | set seoIndexable=true |  |
| `the-royal-bunker-barcelona` | The royal bunker [xlsx:ChIJ90g0kLyjpBIRC269wWOZqvc] | importKey | true | false | set seoIndexable=true |  |
| `calibis-barcelona` | Calibis [xlsx:ChIJYcedjEKjpBIRDReGZ_bG3Z0] | importKey | true | false | importer-owned: no change | possible duplicate |
| `grinder-weed-club-barcelona` | Grinder Weed Club [xlsx:ChIJv-Qse0-jpBIR4S2Eq4bdUy0] | importKey | true | false | set seoIndexable=true |  |
| `weed-shop-barcelona` | Weed Shop Barcelona [xlsx:ChIJVYrCfs2jpBIRg5kzlv-Maxo] | importKey | true | false | importer-owned: no change | possible duplicate |
| `hash-social-club-barcelona` | Hash Social Club [xlsx:ChIJA_-iNXKjpBIRVBdJZfbvqDk] | importKey | true | false | importer-owned: no change | possible duplicate |
| `belveda-barcelona` | Belveda [xlsx:ChIJD6CTIdKipBIRSO0ycdhHk88] | importKey | true | false | set seoIndexable=true |  |
| `organic-dream-barcelona` | Organic Dream [xlsx:ChIJ4wk6wseipBIRozwfeQr6HWU] | importKey | true | false | set seoIndexable=true |  |
| `social-club-bless-barcelona` | Social Club Bless [xlsx:ChIJAYETLZqjpBIR33k6yy7Zedw] | importKey | true | false | set seoIndexable=true |  |
| `three-monkeys-cannabis-club-barcelona` | Three Monkeys Cannabis Club [xlsx:ChIJoWB89a-jpBIRzci-O2mzeEM] | importKey | true | false | set seoIndexable=true |  |
| `dam-square-bcn-high-association-barcelona` | Dam Square BCN High Association [xlsx:ChIJ3_ejKMqjpBIRMoPseWmQ4BI] | importKey | true | false | set seoIndexable=true |  |
| `marieta-weed-club-barcelona` | Marieta Weed Club Barcelona [xlsx:ChIJkdZDtPCjpBIRxC1BnaRlbto] | importKey | true | false | set seoIndexable=true |  |
| `social-club-pixel-barcelona` | Social Club Pixel [xlsx:ChIJoScAW8WjpBIR0kdHclzBgnw] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `native-club-barcelona` | NATIVE CLUB [xlsx:ChIJkfPZSXCjpBIRY-0sa9wd8uY] | importKey | true | false | set seoIndexable=true |  |
| `the-paddy-plant-barcelona` | The Paddy Plant [xlsx:ChIJ85iH5SK9pBIRYALe9MqoAiE] | importKey | true | false | set seoIndexable=true |  |
| `phoenix-social-club-barcelona` | Phoenix Social Club Barcelona [xlsx:ChIJrR4RBGKZpBIR8yE9COtQwew] | importKey | false | false | importer-owned: no change | no coordinates |
| `jungle-haze-barcelona` | Jungle Haze [xlsx:ChIJHzDm5p2jpBIRbETsnmngwNY] | importKey | true | false | importer-owned: no change | possible duplicate |
| `jungle-haze-club-barcelona` | Jungle haze club [xlsx:ChIJf0lhq6ajpBIR87c-Q7ZlA1I] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `donutz-420-weed-club-barcelona` | Donutz 420 Weed Club [xlsx:ChIJh_L0jJCZpBIRDdG8BJVNiO4] | importKey | true | false | set seoIndexable=true |  |
| `house-of-terps-barcelona` | House of Terps [xlsx:ChIJJ-oHhEijpBIRNtEPoe_-iEw] | importKey | false | false | importer-owned: no change | no coordinates |
| `piramide-social-club-barcelona` | Piramide Social Club [xlsx:ChIJBQIXHACjpBIRcfbY1cF-E4Q] | importKey | false | false | importer-owned: no change | no coordinates |
| `ojo-social-club-barcelona` | Ojo Social Club [xlsx:ChIJExWxNQCjpBIRn9SrDzwvGZ8] | importKey | true | false | importer-owned: no change | no website or Instagram |
| `gelato-weed-club-barcelona` | Gelato Weed Club [xlsx:ChIJNxNLKyKjpBIRAaj0Sgh3H3I] | importKey | true | false | importer-owned: no change | possible duplicate |

DB rows not matched by any source (untouched): `the-green-lounge-madrid`, `club-311-barcelona`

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
- **Circulo BCN [ssd:07_circulo_bcn]**: merged xlsx #53 "CÍRCULO" via name; coordinates taken from existing SCM record (SSD address is area-level)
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
- **The Green Boutique [ssd:33_the_green_boutique]**: merged xlsx #75 "The Green Boutique Members Weed Club" via name; coordinates taken from existing SCM record (SSD address is area-level)
- **Weed'z Up Cannabis Club [ssd:34_weeds_up_cannabis_club]**: merged xlsx #52 "Weed'z Up Cannabis Club Barcelona" via name
- **Zkittlez Weed Club [ssd:35_zkittlez_weed_club]**: merged xlsx #18 "Zkittlez Weed Club" via name
- **Gusto Green [ssd:36_gusto_green]**: merged xlsx #71 "Gusto Green Social Weed Club" via name
- **Sweet Oil Cannabis Club [ssd:37_sweet_oil_cannabis_club]**: merged xlsx #42 "Sweet Oil Cannabis Club Barcelona" via name; merged xlsx #60 "Sweet Oil Cannabis Club" via name
- **Zanzi Club [ssd:38_zanzi_club]**: merged xlsx #62 "Zanzi Club" via name
- **Mary Jane Weed Club [ssd:40_mary_jane_weed_club]**: merged xlsx #27 "Mary Jane Weed Club" via name
- **Dee Dee Cannabis Club [ssd:41_dee_dee_cannabis_club]**: merged xlsx #85 "Dee Dee Cannabis Club" via name
- **ChillZone [ssd:42_chillzone]**: merged xlsx #31 "Chill Zone (Cannabis & Weed Club)" via address+similar name; coordinates taken from existing SCM record (SSD address is area-level)
- **The Hub Weed Club [ssd:43_the_hub_weed_club]**: merged xlsx #89 "The Hub Weed Club" via name
- **The GG Club BCN [ssd:45_the_gg_club_bcn]**: merged xlsx #86 "SOCIAL CLUB - The GG Club BCN" via name; coordinates taken from existing SCM record (SSD address is area-level)
- **Élevé Social Club [ssd:46_eleve_social_club]**: merged xlsx #87 "Élevé Social Club" via name; coordinates taken from existing SCM record (SSD address is area-level)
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
- Rich-tier gate: coordinates + ≥3 photos + club-content.json entry (or, without an entry, the listing gate). Listing gate: not suspicious, not a possible duplicate, coordinates, street address, Google rating with ≥50 reviews, and website or Instagram.
- Clubs without an address-level coordinate are inserted with `isActive=false`, `takedownReason=QUALITY_HOLD` (same policy as the June 2026 import).
