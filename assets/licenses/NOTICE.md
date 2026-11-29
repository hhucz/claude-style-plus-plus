# Notices

This is an unofficial CodexHost Web adaptation of DSH Claude Style 0.22.1:
https://github.com/Nwflower/dsh-claude-style

Theme/composer/sidebar stylesheets, token and palette generators, preference vocabulary, original home views and chart/heat-tooltip helpers, settings rows and previews, selected chat animation algorithms and price/peak-rate contracts are reused or adapted from the upstream MIT-licensed portions. Copyright (c) 2026 Nwflower. The MIT terms are retained in `LICENSE` and relevant source headers.

CodexHost-specific integration, host API adapters, history/usage views and workspace checkpoint integration are supplied by the adaptation contributors under MIT. The composer model picker, effort slider, context ring, mascot player/state machine and their CSS are unchanged upstream copies in `src/original/`; `original-source-lock.json` records their hashes. Build-time aliases replace host-service bindings, not view code.

The focused Tooltip, ShortcutKeys, Modal, Button, Toast and outside-pointer hook are from CodexHost's MIT `ui-primitives` package. React, React DOM, clsx, culori and Bowser are bundled without network imports; their licenses are included under `assets/licenses/`.

Inter, Noto Serif, JetBrains Mono and the PoxiaoPixel subset are bundled under SIL Open Font License 1.1. Copyright and font notices travel with the files in `assets/fonts/OFL.txt`; the pixel font credits DWNfonts (diaowinner).

The unchanged upstream Sodium rendering engine and sheet-rewrite helper are included under PolyForm Shield 1.0.0. Required Notice: Copyright (c) 2026 Nwflower (https://github.com/Nwflower). Its full license is retained at `src/original/features/sodium/LICENSE` in the source and `assets/licenses/sodium.txt` in every installable package. This license applies to Sodium and sheet-rewrite, separately from the MIT portions. Original Clawd, Deepy and whale-girl frame artwork is retained from upstream. Clawd artwork is not MIT: all rights in the character remain with Anthropic; see the full original notice in `assets/licenses/UPSTREAM-LICENSE.txt`. Original sheets remain in `assets/original/`; derived `assets/compat/` sheets add the same transparent frame gutters as the upstream build and do not redraw the artwork. Anthropic font files are not redistributed. Uploaded fonts remain local in the Host extension data directory.

Brand names belong to their respective owners. No affiliation with Anthropic, DeepSeek or the upstream plugin author is claimed.

## Claude Style -- (formerly Claude Style++) — local community derivative

Sources: [Claude Style by @Solren-zhen](https://github.com/Solren-zhen/codexhost-claude-style), the local Claude Style 1.3.2 installation derived from it, [Nwflower/dsh-claude-style v0.22.1](https://github.com/Nwflower/dsh-claude-style/tree/v0.22.1), and hhucz's local Claude Logo 1.2.0.

Changes: separate manifest ID and theme selectors; retained the local pet perch offset and CH Web settings suppression; merged Web-only inline SVG branding, dark-mode wordmark, and phone floating-button transition rules; adapted the browser harness. Windows wallpaper and phone composer compatibility extensions are not included.

Version 1.0.1 also incorporates the local Claude Style 1.3.3 behavior: the CH Web turn outline is hidden while Settings is open and restored when it closes.

Version 1.0.2 incorporates selected changes from [Claude Style 1.3.1](https://github.com/Solren-zhen/codexhost-claude-style/releases/tag/v1.3.1), [1.4.0](https://github.com/Solren-zhen/codexhost-claude-style/releases/tag/v1.4.0), and [1.4.2](https://github.com/Solren-zhen/codexhost-claude-style/releases/tag/v1.4.2). It removes the legacy timer capsule and keeps the local pet offset and Web branding.

The notice above is reproduced as received: its `src/original/`, Sodium, JavaScript dependencies and asset-layout references do not describe this 1.3.2 directory. This derivative contains no identified Sodium engine or sheet-rewrite files, or proprietary Anthropic fonts. Verify provenance against the upstream source before any redistribution; do not apply the MIT notice to separately licensed or unverified components. Fonts remain under the bundled SIL OFL 1.1.

The inline Claude spark and wordmark in `web/style.css` came via Claude Logo and the local `ppt-master` skill installed under CC Switch. The two local source SVGs match the [`ppt-master` Anthropic template at commit `4f7419e`](https://github.com/hugohe3/ppt-master/tree/4f7419ecbfbdac71f7d65317543aba8101a08a5a/skills/ppt-master/templates/brands/anthropic). That establishes provenance, not permission to redistribute Anthropic artwork or use its marks in this extension. The Clawd art is explicitly excluded from MIT in `UPSTREAM-LICENSE.txt`. Check bundled Deepy and Whale Girl art, the inherited icon and preview images, and any artwork in test fixtures before sharing. Claude Logo code and local changes have no separate published license in the supplied directories.

Claude Style -- is independent. It is not affiliated with or endorsed by Anthropic, CodexHost or the upstream authors. Claude and Anthropic marks remain the property of their respective rights holders. This notice is not a grant to use or redistribute those marks or artwork.
