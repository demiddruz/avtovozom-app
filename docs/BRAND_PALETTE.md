# AVTOVOZOM palette

Demid requires the original brand colors, with no invented shades or gradients (11 December 2026).

The original app commit `4afbff9`, `src/theme/colors.ts`, and the live site's stylesheet `/_next/static/css/63de85798d239dd2.css` were compared on 11 December 2026. Their base tokens agree:

| Role | Original value |
| --- | --- |
| Accent | `#0ea5e9` |
| Accent hover | `#0284c7` |
| Soft accent | `#e0f2fe` |
| Accent border | `#bae6fd` |
| Page | `#f1f5f9` |
| Surface | `#ffffff` |
| Elevated surface | `#f8fafc` |
| Ink and original logo | `#0f172a` |
| Muted text | `#64748b` |
| Border | `#e2e8f0` |

The previous app change `0965efa` darkened `accentCta` to `#0369a1`. This update restores its original `#0ea5e9` value. New garage, attachment panel, chat and splash styles consume `colors` directly. The additional gradients and hand-picked tints from the first December 11 candidate were removed.

Use the existing `assets/images/logo.png` artwork. Its faint source edge stays outside the display viewport. Preserve the shape and the full outlined wordmark, including the final `m`.

The original PNG uses Ink. From iOS build 5 the launch mark and lettering use the existing blue `colors.accentHover` (#0284c7) on the page background. In light headers the truck stays blue and the text uses Ink. Dark headers use the existing light variant.
