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

This copy retains the source prototype's sample authorization, AI extraction, assistant answers and payment processes. It does not connect to real WeChat authorization, a model API, an insurer or a payment service. Existing program examples remain based in China and use CNY; the existing Asia/Shanghai business-date rules are retained. Dates and interface language are displayed in English.

No installation, account or build step is required. The English copy is published independently through GitHub Pages.
