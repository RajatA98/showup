# Showup design

Only motion is settled so far. Colour, type and layout are still being decided, so the current look is not a rule.

## Motion

**Profile:** phone-first app. Navigation carries the meaning; everything else stays quiet.

**Rules**
1. Motion starts within about 100ms of the tap, before data arrives.
2. Entrances and moves ease out. Nothing bounces.
3. Animate transform and opacity only, so nothing shifts the layout.
4. Exits are faster than entrances.
5. Things done many times a day appear instantly or fade in 150ms or less. They never stagger.
6. One entrance per container. Its contents do not animate again.
7. Slow screens show skeletons shaped like the content, never a stretched animation.
8. The navigation bar stays mounted. It rises once when the app opens and never replays between pages.
9. With reduced motion turned on, nothing moves.

**Tokens** (in `app/globals.css`; components use these, never one-off numbers)

| Token | Value | Use |
|---|---|---|
| `--motion-instant` | 100ms | Press down |
| `--motion-fast` | 180ms | Release, small swaps, fades, exits |
| `--motion-base` | 260ms | Navigation pill, page or panel entering |
| `--motion-sheet` | 360ms | Sheets, dialogs, the bar's first rise |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances and the pill |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Moves that start and end on screen |

**Patterns**
- **Tabs:** one glass droplet slides to the tapped tab and its icon fills in. A thumb can scrub across the bar, including the check-in plus; the droplet follows, then settles on the item under the finger. Pages never slide sideways between tabs.
- **Check-in:** the droplet morphs onto the plus and the plus makes a quarter turn.
- **List to detail** (opening a group): the new page may slide in from the right; back is the mirror.
- **Quick tasks:** a bottom sheet over a dimmed page, dragged down to close.

**Blur:** backdrop blur is for the navigation bar only, because it costs frame rate on phones. The blur itself is never animated.

**Check before shipping**
- [ ] The pill starts moving within about 100ms on a slow connection.
- [ ] Only transform and opacity animate, using the tokens.
- [ ] Reduced motion stops all movement.
- [ ] The bar does not replay its entrance between pages.
- [ ] Navigation labels stay at 4.5:1 or better over white and over black.
