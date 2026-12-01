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

## Local uploaded-GIF update — 1 December 2026

The home welcome illustration, carousel, mood thumbnails, floating guide and inline voice overlay now use the supplied `11.gif`, stored as `assets/mianbao-home-user-11.gif`. Ask Mianbao welcome, header/chat avatars and companion cards use the supplied `22.gif`, stored as `assets/mianbao-assistant-user-22.gif`; native record sheets opened inside the assistant use the same assistant asset. Other top-level pages retain their existing illustrations. The home carousel notebook illustration from the previous update is retained as an unused source asset.

Both GIFs are exact byte-for-byte copies: 640 by 640 pixels, 51 frames / 5.1 seconds and 101 frames / 10.1 seconds respectively, both looping. No frames were removed or re-encoded. Rounded display frames and face crops for small avatars are CSS only. Checked the 320px and 390px home and assistant views, mood saving, carousel navigation, voice overlay and embedded record repaint without page errors. Included in the 1 December 2026 GitHub Pages release.

## Local floating animation update — 1 December 2026

The lower-right home companion now uses the newly generated `assets/mianbao-floating-wave-v3.gif`: a transparent, no-hat Mianbao with red scarf, waving and blinking. Six keyframes were generated with the built-in image tool from the uploaded character reference and assembled into an 11-frame, 2.86-second looping GIF at 256 by 256 pixels. The prompt, sprite source and poster are stored alongside the GIF. Only the floating button uses this new asset; the other home images still use 11.gif, and Ask Mianbao still uses 22.gif.

The floating image is 104px on standard mobile/desktop preview and 94px on narrow screens, up from 78px and 70px (about one-third larger). The lower-right anchoring, page layout and recording action remain the same; the speech-bubble pointer is aligned to the larger figure. Verified at 320px and 390px: animation loads, no horizontal overflow or script errors, tapping still opens the home voice overlay without navigation. Included in the 1 December 2026 GitHub Pages release.

## Aliyun DeepSeek chat — 1 December 2026

Ask Mianbao free-text chat is connected to `https://101.132.38.176/api/mianbao/chat`, using a dedicated service on the existing Aliyun ECS. The model key remains in the server-managed credential file. The frontend sends recent free-chat text only and never sends health profiles, images, recordings or benefit forms automatically. The existing record and benefit workflows remain separate.

Live responses are labeled AI-generated. Multi-turn context, safe plain-text rendering, request timeout, visible failure/retry, interrupted-turn recovery and cancellation when chats are cleared are included. A failed model call does not silently fall back to a canned answer. Three local navigation suggestions remain below each successful reply.

Verified through the actual Aliyun HTTPS API with a two-turn synthetic conversation: the second reply correctly recalled the test name from the first. The provider returned DeepSeek responses with model `deepseek-flash`. Local tests also covered input validation, access/origin checks, per-client/global limits, concurrency, timeout, credential isolation, reply escaping, retry and stale-response cancellation. The doctor and RWD service health checks still pass after deployment.

The backend project and deployment files are in the sibling `mianbao-deepseek-backend/` folder. Frontend configuration is `mianbao-service/ai-config.js`; it contains the public endpoint only, never a provider key. The backend is deployed on Aliyun and this frontend is published on GitHub Pages.

## Published release — 1 December 2026

English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=deepseek-gif-20261201

This release includes the uploaded home/assistant GIFs, the enlarged regenerated floating animation and the live Aliyun DeepSeek chat connection, with multi-turn context, AI labeling, timeout and retry. The independent English interface has no requirement or feedback sidebars. The backend model credential remains on Aliyun.
