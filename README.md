# Kalenda ya Mjue Jirani Yako

Kalenda ya mezani (desktop) na simu (Android) yenye:

- **Saa kubwa na tarehe ya leo** kwa Kiswahili, salamu kulingana na muda, na sikukuu za Tanzania (Pasaka inakokotolewa yenyewe).
- **Picha nzuri zinazozunguka** (Ken Burns), na picha zako mwenyewe kutoka Instagram ya Mjue Jirani Yako.
- **Kazi, Vikumbusho na Alarm** zenye kurudia (kila siku, Jumatatu hadi Ijumaa, kila wiki, kila mwezi), ahirisha dakika 5, na sauti 3.
- **Mjue Jirani Yako**: kanuni 8 za kampeni, zinazozunguka kwenye skrini.
- **Tips 28 za elimu ya uhamiaji** (fupi, nyepesi) pamoja na **quiz** ya maswali 9.
- **Screen saver ya Windows** (Mjue Jirani Yako.scr) na hali ya **skrini nzima** kwenye simu.
- Data yote inahifadhiwa ndani ya kifaa (hakuna server). Kuna backup ya JSON kwenye Mipangilio.

## Windows

1. Endesha `MjueJiraniYako-Setup-1.4.0.exe`. Haihitaji ruhusa ya admin.
2. Installer inaweka:
   - Shortcut kwenye Desktop na Start Menu.
   - Screen saver: inaweka "Mjue Jirani Yako" kuwa screen saver yako (baada ya dakika 5 kama hukuwa na muda uliowekwa).
   - Kuanza pamoja na Windows kimya kimya (tray) ili alarm zilie hata dirisha likiwa limefungwa.
3. Kubadilisha muda wa screen saver: Mipangilio ya app > "Fungua mipangilio ya Screen Saver ya Windows".
4. Ukifunga dirisha, app inabaki kwenye tray (karibu na saa ya Windows). "Funga kabisa" iko kwenye menu ya tray.

> Windows SmartScreen inaweza kusema "Windows protected your PC" kwa sababu installer haijasainiwa (code signing). Bonyeza **More info > Run anyway**.

## Android

APK inajengwa kutoka folda ya `android/` (Capacitor). Njia mbili:

- **GitHub Actions (rahisi):** weka mradi huu kwenye repo ya GitHub. Workflow `.github/workflows/build.yml` itajenga APK na installer ya Windows; zipakue kwenye tab ya **Actions > Artifacts**.
- **Android Studio:** `npm install`, `npx cap sync android`, kisha fungua folda `android/` kwenye Android Studio na ubonyeze **Build > Build APK(s)**.

Kwenye simu: ruhusu taarifa (notifications) app inapoomba, ili alarm na vikumbusho vilie hata app ikiwa imefungwa.

## Picha kutoka Instagram ya Mjue Jirani Yako

Instagram haitoi njia ya bure ya app kuchukua picha moja kwa moja. Kwa hiyo:

1. Pakua picha unazopenda kutoka ukurasa wa Instagram wa Uhamiaji (au pata faili halisi kutoka kitengo cha mawasiliano).
2. Kwenye app: **Mipangilio > Picha za mandhari**, kisha chagua:
   - **Folda ya picha** (Windows): chagua folda yenye picha. Picha mpya ukiziongeza kwenye folda zitaonekana app ikifunguliwa tena. Hii ndiyo njia bora kwa screen saver.
   - **Picha nilizopakia**: chagua picha moja moja (inafaa simu).
   - **Viungo (URL)**: bandika viungo vya picha (vinahitaji intaneti).
3. Mpaka uweke picha zako, app inaonyesha mandhari 6 za Tanzania zilizochorwa (Kilimanjaro, Serengeti, Zanzibar, usiku wa nyota, rangi za Taifa, Ziwa Victoria).

Nembo: nembo ya Mjue Jirani Yako imewekwa tayari. Ukitaka nembo nyingine, iweke kwenye **Mipangilio > Nembo yangu**.

## Muundo wa mradi

```
www/            app yenyewe (HTML, CSS, JS) inayotumika kote
  js/data.js    tips, Mjue Jirani Yako, quiz, sikukuu  <- hariri maudhui hapa
  js/scenes.js  picha za msingi (SVG)
  js/app.js     mantiki: saa, kalenda, alarm, screen saver
electron/       Windows: dirisha, tray, screen saver (/s /c /p)
launcher/       msimbo wa Go wa Mjue Jirani Yako.scr
build/          ikoni, installer (kalenda.nsi), .scr iliyojengwa
android/        mradi wa Android (Capacitor)
```

## Kujenga upya

```bash
npm install
npm start                 # jaribu desktop
npm run saver             # jaribu screen saver
npm run dist:win          # installer ya Windows (kwenye Windows)
npm run apk               # APK (inahitaji Android SDK)
```

Maudhui ni elimu ya jumla. Ada, muda na masharti yanayobadilika hayajawekwa; kwa taarifa za sasa: www.immigration.go.tz

**Mjue Jirani Yako**
