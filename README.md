# Narcolepsy Home — English Demo

An independent English copy of the warm orange Mianbao patient-service prototype, created on 1 December 2026. The Chinese project and existing GitHub deployments have not been changed.

Public preview: https://lieberhuang.github.io/narcolepsy-home-en/

Repository: https://github.com/lieberHuang/narcolepsy-home-en

## Preview

Open http://127.0.0.1:8894/?v=english-wrap-20261201 while the local server is running.

To start it yourself, run this command in this folder:

```sh
python3 -m http.server 8894 --bind 127.0.0.1
```

This is a buildless static HTML/CSS/JavaScript project. Serve it over HTTP so the embedded assistant and native record panels share the correct origin.

## Included

- English pages, forms, dialogs, buttons, articles, assistant replies, sample voice transcription, extraction results, validation and error messages.
- The same red-hat Mianbao illustrations and warm orange design as the source demo.
- Login with both consent checkboxes required, phone authorization illustration, health profile, mood check-in, services, symptom records, medication, questionnaires, knowledge articles, account and benefit flows.
- Image and voice input, processing states, editable extracted details, drafts and record history.
- A single centered application viewport. Page-requirement and feedback panels and their data have been removed, including the embedded assistant's review panels.
- Independent browser storage keys prefixed with `narcolepsy-english-`, including the media database. This copy does not import Chinese-version records.

## English layout

`english-layout.css` adapts headings, cards, buttons, articles, dialogs and chat actions to English word lengths. Text wraps at word boundaries, text buttons can grow vertically, and illustrations have separate space. Native select values use a wrapping visible label while retaining the real select for keyboard and form behavior. Empty date fields and file controls have English labels. `english-display.js` performs these rendering adjustments without rewriting user-entered content or business values.

Verified at 320px and 390px widths and in a desktop viewport. Pages and dialogs were checked for horizontal overflow, text clipping and script errors. Login, profile selection rules, English voice extraction, images, save/review, assistant recommendations, articles, benefits and embedded record panels were exercised.

## Demo behavior

This copy retains the source prototype's sample authorization, image/voice extraction and payment processes. Free-text assistant chat now uses the live DeepSeek backend on Aliyun. It does not connect to real WeChat authorization, live OCR/ASR, an insurer or a payment service. Existing program examples remain based in China and use CNY; the existing Asia/Shanghai business-date rules are retained. Dates and interface language are displayed in English.

No installation, account or build step is required. The English copy is published independently through GitHub Pages.

## Local carousel illustration update — 1 December 2026

The three home carousel slides now use `assets/mianbao-banner-notebook-v2.png`, regenerated with the built-in image tool from the existing red-cap Mianbao references. The character holds a health notebook and waves, with transparent background and compact framing. The original home hero, account image and floating assistant keep their existing assets. The full prompt is saved in `assets/mianbao-banner-notebook-v2.prompt.txt`.

Checked at 320px and 390px: all three images load with transparency, carousel controls work, and each CTA opens its original destination. Transparent control-container space no longer blocks the CTA when its English copy wraps. Included in the 1 December 2026 GitHub Pages release.

## Mascot illustrations — 1 December 2026

Only the lower-right home companion uses the enlarged, transparent `assets/mianbao-floating-wave-v3.gif` animation. Home and Ask Mianbao illustrations, mood faces, chat avatars and record dialogs use their original static assets. The home carousel retains the regenerated static notebook illustration. Uploaded 11.gif and 22.gif are no longer displayed.

The floating animation remains 104px (94px on narrow screens), with the same recording action. DeepSeek chat and all existing workflows remain connected.

## Aliyun DeepSeek chat — 1 December 2026

Ask Mianbao free-text chat is connected to `https://101.132.38.176/api/mianbao/chat`, using a dedicated service on the existing Aliyun ECS. The model key remains in the server-managed credential file. The frontend sends recent free-chat text only and never sends health profiles, images, recordings or benefit forms automatically. The existing record and benefit workflows remain separate.

Live responses are labeled AI-generated. Multi-turn context, safe plain-text rendering, request timeout, visible failure/retry, interrupted-turn recovery and cancellation when chats are cleared are included. A failed model call does not silently fall back to a canned answer. Three local navigation suggestions remain below each successful reply.

Verified through the actual Aliyun HTTPS API with a two-turn synthetic conversation: the second reply correctly recalled the test name from the first. The provider returned DeepSeek responses with model `deepseek-flash`. Local tests also covered input validation, access/origin checks, per-client/global limits, concurrency, timeout, credential isolation, reply escaping, retry and stale-response cancellation. The doctor and RWD service health checks still pass after deployment.

The backend project and deployment files are in the sibling `mianbao-deepseek-backend/` folder. Frontend configuration is `mianbao-service/ai-config.js`; it contains the public endpoint only, never a provider key. The backend is deployed on Aliyun and this frontend is published on GitHub Pages.

## Published release — 1 December 2026

English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=static-mascots-20261201

This release includes static home/assistant illustrations, only the enlarged lower-right home animation, and the live Aliyun DeepSeek chat connection, with multi-turn context, AI labeling, timeout and retry. The independent English interface has no requirement or feedback sidebars. The backend model credential remains on Aliyun.

## Local feedback update — 1 December 2026

Preview: http://127.0.0.1:8894/?v=english-feedback-20261201

This update is included in the GitHub Pages release at https://lieberhuang.github.io/narcolepsy-home-en/?v=patient-updates-20261201 .

- Diagnosis date: one visible English date value with a transparent native date input. The native picker, keyboard input, maximum date, required validation and persisted value remain available; no native/custom text overlap.
- Pharmacy Map: the default search center is Jinqiao Metro Station, Shanghai Line 9 (OSM node 4250052750, WGS84 31.2630973 / 121.6072301). The included road map and pharmacy snapshot were retrieved on 1 December 2026 from the [OpenStreetMap API](https://api.openstreetmap.org/api/0.6/map?bbox=121.578,31.237,121.638,31.290). Nearby pharmacies are filtered to 3 km and sorted by straight-line distance, with matching numbered markers, selected-place highlighting, external directions and recentering. The app does not request device location on entry. A live Overpass refresh retains the included records if unavailable. No medication stock or unverified opening hours are invented. OSM attribution and source links remain visible.
- The Buy Medication home entry is now Patient Education. The latest session supports reservation, cancellation and an iCalendar file with a 15-minute alarm. This is a local demo reminder, not a real livestream booking service. Three past sessions open playable, captioned 18-second locally authored previews with chapters and saved playback position. Real broadcast/replay URLs can replace the files in `educationSessions`; no real stream was provided. The example upcoming session is 8 December 2026 at 19:00 Shanghai time.
- Patient Benefits follows the supplied `申请理赔.png`: hero, three service shortcuts, introduction, eligibility, benefit table, enrollment and claim steps, document requirements, rules, hotline and fixed apply button. English content retains the reference amounts CNY 2,941 / 5,000 / 8,500 per box; these are reference-image content, not a live policy feed. The shared view is used on Home and Ask Mianbao. Apply and order buttons enter the existing enrollment / application / progress flow; the pharmacy shortcut opens the same Jinqiao map. Pending applications remain subject to existing duplicate-submission checks.
- Later tucks Mianbao into the right edge without moving any home content. Tapping the peek reveals guidance, with a 30-second auto-tuck timer; explicit recording actions still open their existing controls. Tucked state persists. CSS warms the GIF colors to match the orange theme; only the lower-right Mianbao remains animated.
- Ask Mianbao's top-right plus starts a new session, keeps earlier sessions, and preserves the selected empty session after reload. Existing pending-reply / saving checks and DeepSeek integration remain intact.

Asset: `assets/patient-benefits-hero-v1.png`, generated with the built-in image_gen tool using the uploaded benefit-page banner as style reference. Full prompt and tool details: `assets/patient-benefits-hero-v1.prompt.txt`. Source illustration is a static asset; the heading is HTML text.

Replay authoring uses browser Canvas / MediaRecorder. Duration metadata was repaired during authoring with the [MIT-licensed fix-webm-duration project](https://github.com/yusitnikov/fix-webm-duration); this is not a runtime dependency. Replays load via object URLs to support seeking on local servers without HTTP Range support. Generated road geometry is in `assets/jinqiao-pharmacy-map.svg`; source records and ODbL attribution are in `pharmacy-data.js`.

Validated at 320px and 390px: date picker and save/reopen, tuck/reveal and 30-second timeout with unchanged home geometry, fixed map center and pharmacy distance ordering, map selection/reset, reservation/cancel/calendar export, actual video decode/play/seek, fixed benefit CTA, application/back navigation, plus-button history preservation, and no horizontal page overflow or local asset/script errors. Aliyun DeepSeek health remains configured and healthy. Chinese projects are unchanged.

## Local thumbnail / floating preview refinement — 1 December 2026

- The tucked home companion has a transparent background, no border and no panel shadow; its existing wave, expand and auto-tuck actions remain unchanged.
- All six Knowledge articles now have static thumbnails drawn from existing Mianbao / program artwork, with responsive image frames and lazy loading. Category filtering and article detail navigation are preserved.
- Checked at 320px and 390px: all six image assets decode, no horizontal overflow, no script errors, and the tucked button computes to transparent background / zero border / no shadow. This is included in the 1 December 2026 GitHub Pages release.

## Published feedback release — 1 December 2026

English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=patient-updates-20261201

Includes all current English updates: the date control, Jinqiao pharmacy map, Patient Education reservations and replay previews, reference-based Patient Benefits, transparent tucked Mianbao with 30-second auto-tuck, Knowledge article thumbnails, and the new-conversation plus button. The live Aliyun DeepSeek connection remains configured.

## Local peeking pose and auto-tuck correction — 1 December 2026

Preview: http://127.0.0.1:8894/?v=mianbao-peek-20261201

First entry now starts the 30-second idle timer, as does manual expansion. Companion pointer/keyboard interactions reset it. Opening a sheet or the home voice overlay stops the timer; closing starts a fresh 30 seconds. Leaving Home or hiding the document clears the timer; returning starts a fresh interval. Clicking Later still tucks immediately, with the tucked state preserved.

The tucked mascot uses a dedicated complete-head-and-hooves pose in `assets/mianbao-peek-wave-v1.gif` (256×256, nine timed frames, transparent, infinitely looping), instead of moving and clipping the full-body GIF. Its coral-orange scarf matches the app. The entire head and waving hoof remain within the 92px viewport (84px on narrow screens), with no background panel, border or panel shadow. Expanded Mianbao keeps its original full-body waving GIF. Reduced-motion mode uses the corresponding static poster. Home geometry and record actions are unchanged.

Generated with the built-in image_gen tool from the existing Mianbao poster as identity reference. Sprite source: `assets/mianbao-peek-wave-v1-sprites.png`; poster: `assets/mianbao-peek-wave-v1-poster.png`; full generation prompt and tool details: `assets/mianbao-peek-wave-v1.prompt.txt`. Sharp performed fixed-grid frame extraction and GIF encoding, preserving head alignment.

Verification: first entry, repeated expansion, interaction timer reset, medication-sheet pause, voice-overlay pause, navigation, document visibility, 320px/390px complete framing, GIF transparency, reduced-motion poster, and unchanged home-card geometry. This correction is included in the 1 December 2026 five-second companion release below.

## Local 5-second timer and unified character — 1 December 2026

Preview: http://127.0.0.1:8894/?v=mianbao-peek-5s-20261201

This supersedes the 30-second local timer above. First display and every manual expansion now auto-tuck after 5 seconds of inactivity. Companion interaction restarts the timer; existing sheet/voice, navigation and background-tab suspension rules remain.

Expanded and tucked states now reuse the identical `mianbao-peek-wave-v1.gif` (and identical static poster for reduced motion), the same color rendering without filters, and the same artwork dimensions: 92×92px at standard mobile widths and 84×84px on narrow screens. Only the guidance bubble, caption and right-edge docking change; character identity and scale stay constant. No new image generation was needed. Both states remain transparent and preserve the complete face and waving hoof.

Validated the 5-second initial/reveal/interaction triggers, sheet and voice pause/resume, navigation and visibility behavior, plus identical source, color treatment and measured image dimensions between states at 390px and 320px. No page errors or home-layout changes. This is included in the published five-second companion release below.

## Published five-second companion release — 1 December 2026

English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=mianbao-peek-5s-20261201

Includes the dedicated transparent peeking/waving animation, identical character artwork and display proportions in both states, five-second auto-tuck on first display and manual expansion, and timer suspension for open sheets, voice recording, navigation and hidden tabs. The existing profile, medication and voice-popup interactions and save rules are preserved and were verified by source comparison and browser flows.

## Mobile and large-screen release — 2 December 2026

English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=mobile-large-20261202

Adds full-width landscape/tablet presentation, centered tablet reading widths and larger desktop previews, safe-area handling, 16px mobile text controls, 44px chat touch targets, reduced-keyboard viewport sizing and a chat footer that no longer overlays service buttons. Existing record, popup and five-second companion behavior remains unchanged. See `MOBILE_COMPATIBILITY.md` for the device sizes, browser-engine checks and their limits.


## Ask Mianbao streaming and contextual questions — 2 December 2026

Preview: http://127.0.0.1:8894/?v=stream-context-20261202

Ask Mianbao now displays the real DeepSeek response incrementally, with Connecting/Generating feedback and Stop generating. DeepSeek judges whether the current question is complete using prior turns; genuinely missing information prompts a focused clarification. Three follow-up questions are generated from the conversation and answer, rather than selected from fixed keyword lists. Prior displayed suggestions travel with assistant context so “the second one” can refer to them. Assistant context preserves the structured reply/completeness/questions format to stabilize multi-turn JSON output.

Only complete free-chat pairs from the current conversation are included. New conversations are isolated; health profiles, uploaded images, voice files and application forms are not silently added. Recent context is bounded to 29 messages / 24,000 characters / a 31 KiB payload budget; older long replies may be shortened. Failed/stopped replies retain their partial text and are excluded from subsequent context. Retry replaces the same failed reply without duplicating the user's question. Refresh recovers partial turns as interrupted, without automatically calling the model again. Clearing chats and leaving the page cancel pending requests. A reader who scrolls up is not pulled to the bottom by every token.

The Aliyun backend supports both the new SSE contract and the older JSON clients. Existing symptom, medication, benefit, voice/image demo, mobile layout and five-second companion flows are preserved. Backend tests: 20 passed; browser fault-path tests include partial delivery, metadata, context, stop/retry/clear and refresh recovery. Real DeepSeek streaming and clarification verified through the deployed backend in Chrome and WebKit. JSON-mode empty/incomplete output may retry once before any text is shown, within the original timeout; visible partial replies are never silently replaced.

Streaming release: https://lieberhuang.github.io/narcolepsy-home-en/?v=stream-context-20261202

The frontend uses this existing public repository. Backend source and deployment instructions are maintained separately in the private repository https://github.com/lieberHuang/mianbao-deepseek-backend . The runtime remains on Aliyun; GitHub Pages serves the frontend only.


## Local suggestion-scope update — 2 December 2026

Preview: http://127.0.0.1:8894/?v=suggestion-scope-20261202

“You may want to ask” now excludes feature-operation guides except for patient-benefit applications. This affects recommendation cards, not answers to directly asked feature questions. The Aliyun model prompt produces contextual health/benefit questions; server-side filtering retains valid questions and uses prewritten topic-related knowledge questions if needed to preserve three choices. The local frontend additionally filters historical cards, excludes hidden recommendations from future conversation context and removes support-navigation questions from demo fallback. Included in the UI and recommendation release below. New backend replies follow the updated rule.


## Local simulated status-bar removal — 2 December 2026

Preview: http://127.0.0.1:8894/?v=no-statusbar-20261202

Removed the simulated time, signal, Wi-Fi and battery row and its reserved height across the app. The back button, WeChat capsule, navigation, native safe-area spacing and business interactions remain. Checked Home, Knowledge, Me, profile and Ask Mianbao at 390px, 1024px touch and 1440px desktop widths: no status row, no extra top gap, correct footer clearance and no page errors. Simulated 37px device safe area is retained without doubling on login. Included in the UI and recommendation release below.


Local follow-up: the Home top-left back button is removed. The top-right capsule and secondary-page return navigation are preserved. Preview: http://127.0.0.1:8894/?v=no-home-back-20261202 . Included in the UI and recommendation release below.


## UI and recommendation release — 2 December 2026

Preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=ui-recommendations-20261202

Includes patient-benefit-only feature guidance in suggested questions, historical recommendation filtering, removal of the simulated phone status row and its reserved space, and removal of the Home back button. Real device safe areas, the WeChat capsule, secondary-page return buttons, streaming conversation, records and companion behavior remain intact. Backend source is maintained in the private `lieberHuang/mianbao-deepseek-backend` repository and runs on Aliyun. No model credential is included in the frontend or source repository.


## Coordinator QR release — 2 December 2026

Preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=coordinator-qr-20261202

My Coordinator displays the user-supplied WeCom QR image in place of the text placeholder. The original 396×396 PNG is copied byte-for-byte to `assets/wecom-coordinator-qr.png`; no QR content is regenerated or cropped. A responsive white frame preserves a square aspect ratio and padding around the complete code. Native image long-press is retained. Other support entries are unchanged.


## Health Records defaults — 2 December 2026

Preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=health-records-20261202

On the first authenticated Health Records visit, empty categories receive 18 example cataplexy event entries over the past 14 days, seven ESS assessments and seven SRSS score-only assessments. Dates are relative to initialization and no entry is future-dated. Each event is a separate record so weekly/monthly counts and record lists use the same source. ESS/SRSS histories drive the existing latest-seven charts and show the latest score explicitly. Scores are illustrative data, not clinical conclusions.

Categories with existing events or scored assessments are preserved. An initialization version prevents repeat insertion on reload or restoring entries after they are individually deleted. New user entries continue through existing flows. All defaults carry a source marker and remain within the main browser account storage, so account deletion removes them. SRSS defaults are separate score records and never pretend an image was uploaded; the photo workflow is unchanged. No default medication, symptom-folder, login/profile or benefit data is added.

Health Record charts display individual counts/scores above each bar. A separate plotting track prevents date labels from shrinking tall bars out of proportion.


## In-chat Pharmacy Map card — 2 December 2026

Preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=chat-pharmacy-20261202

Sending `pharmacy` (case/whitespace insensitive, also `pharmacy map` or `pharmacies`) in Ask Mianbao adds a service card inside the conversation. It shows the fixed Jinqiao Metro Station search center, a cropped street-map preview with the correctly positioned station marker, and up to five pharmacies sorted by straight-line distance within 3 km. The bundled map data contains five matching locations. The card and Pharmacy Map share the same normalization, distance calculation and location source; a previously refreshed parent map is reused when available. Map date and OpenStreetMap attribution are retained, with no invented stock or opening-hour claims.

The entire card's main area opens the existing Pharmacy Map module. Back restores the conversation and scrolls to that card. Cards persist on refresh, are removed with chat clearing and stay within their conversation. Their public location details join the text context for follow-up questions such as “How far is the first one?”; this does not add private health records or change the recommendation-scope restriction. The keyword does not call DeepSeek. Existing active form handling keeps priority, and a busy generation is handled by the existing wait/stop behavior. Empty map data shows a refresh direction rather than invented locations.

`pharmacy-shared.js` is a shared read-only data utility; `window.getMianbaoPharmacyPreview()` exposes only public map data from the host. Navigation uses the existing same-origin/source-checked message handler. The standalone assistant opens the authenticated root `?entry=pharmacy` route.
