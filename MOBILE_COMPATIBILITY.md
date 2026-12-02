# Mobile and large-screen compatibility — 2 December 2026

Published English preview: https://lieberhuang.github.io/narcolepsy-home-en/?v=mobile-large-20261202

## Coverage

| Form factor | CSS viewport sizes |
| --- | --- |
| Phones, including large phones | 320×568, 360×800, 375×667, 390×844, 414×896, 430×932, 480×960 |
| Tablets | 768×1024, 1024×1366 |
| Mobile landscape | 844×390 |
| Desktop and wide screens | 1024×768, 1440×900, 1920×1080 |

Mobile checks run in Chromium and WebKit with touch/mobile emulation: 410 page/dialog cases per engine, covering 35 routes and six dialog types at ten viewport sizes. Desktop layout checks cover 123 page/dialog cases. Interaction checks cover five mobile/tablet/landscape sizes in both engines.

## Changes

- Wide touch screens and landscape use the full viewport rather than the centered desktop phone frame. Tablet content is centered with a 720px reading limit; benefit content uses a 680px limit.
- Desktop previews use 460–500px application widths, with height based on available screen space.
- Header, tab bar, fixed benefit actions and floating Mianbao account for safe-area insets. Tested simulated 44px top and 34px bottom insets.
- Text-entry controls use at least 16px on mobile to avoid small-input focus zoom. Chat icons and the new-conversation button have 44px touch targets.
- VisualViewport sizing handles a reduced keyboard viewport, including focus in same-origin assistant iframes; pinch zoom retains normal page sizing. Checked a simulated 280px keyboard viewport reduction.
- Chat controls reserve their own layout space so the composer no longer overlays feature buttons. Short landscape screens use compact header/cards and keep the voice hold control reachable.
- Knowledge thumbnails load eagerly to avoid delayed placeholders in internally scrolling mobile pages.
- Root, assistant and embedded record URLs have updated cache versions, so GitHub Pages loads the revised layouts together.

## Verification

The local layout checks found no horizontal page overflow, content clipping, script errors or missing site resources in the covered viewports. Decorative icons deliberately cropped at the bottom of the benefit shortcut cards were visually reviewed and excluded from text-clipping results.

Interaction checks cover login consent/phone authorization, profile creation, medication entry and save, chat input/response layout, non-overlapping voice/image/send controls, reduced keyboard viewport, native record/medication sheets, benefit application navigation, replay decoding/seeking and safe areas. Layout chat responses use a fixed test reply; the existing Aliyun DeepSeek integration is unchanged.

The five-second Mianbao timer and the profile/medication/voice-popup business logic are unchanged by this adaptation work.

These are browser-engine and viewport simulations. Physical iPhone/iPad/Android hardware and the WeChat in-app browser were not connected for this check.
