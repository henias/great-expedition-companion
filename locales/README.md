# Localization / Lokalizacja GEC Companion

## Architecture

- `i18n.js`: locale registry, text and template interpolation, display-only catalogue binding, language preference, DOM localization and fallback.
- `locales/en.js`: English pack. Polish is the canonical source language and built-in fallback. The game rules and save IDs are not translated.
- A language is a UI preference stored in its own localStorage key (`great-expedition-language-v1`), not a campaign setting.
- A supported `?lang=en` or `?lang=pl` URL selects the language. Otherwise use the saved preference or browser language; English is the fallback for unsupported browser languages.
- Player-entered notes are never translated. Text report uses the chosen language; JSON reports and save schema retain canonical values for Balance Lab compatibility.

## Adding a language

1. Copy `locales/en.js` to a new file, e.g. `locales/de.js`. Set the registered language code, label and locale.
2. Keep the Polish keys in `messages` and source patterns; translate their values. Preserve all numbered placeholders in pattern targets.
3. Translate `catalog.technologies` (branch IDs and level order), `catalog.events` (event IDs), `catalog.missions` (mission IDs and goal order), and `catalog.corporations` (mission IDs). Do not alter numbers, mechanics, IDs or the original DATA.
4. Include the new pack script after `i18n.js` and before the main script in index.html. Add it to the service worker ASSETS and change the cache version.
5. The selector populates automatically from the registry; no new game logic or separate application needed. Missing translations fall back to Polish.
6. Check all mission phases, event cards, technology previews, notifications, inputs, prompts, reports and offline update. Verify switching languages preserves saves, free text, pending events and expanded cards.

## Release 0.7.1

PL/EN; 5 missions, 10 branches/50 levels, 30 events. English terminology uses VP, TR and RP. Tested in isolated JS with a mock DOM and the actual icon atlas: 88 rendered screens, 10 scheduled events, all 5 missions through gold, all event descriptions and technology levels, translated text report, unchanged canonical game state and JSON report, preserved notes and select values, and simulated third language registration/fallback. Real mobile/browser UI still needs manual verification; no gameplay or balance changes.

## Release 0.7.2

French (`fr.js`) and German (`de.js`) are now registered alongside Polish and English. Each new pack covers 371 messages, 80 patterns and the 267 catalogue text fields. Both scripts are cached offline. Tests verified numeric parity with English, 600 rendered views and 100 language switches across five missions with unchanged state and reports. Native-speaker review and actual device verification remain pending.
