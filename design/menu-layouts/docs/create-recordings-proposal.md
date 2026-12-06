# CREATE and RECORDINGS: proposal for discussion

**Status:** mockup for discussion (Derrick, Dec 6 00:30). There is no backend. Every playlist, upload, strike, recording and score is a static fixture held in the page. Nothing is uploaded, saved, reported or replaced.

Open the review at `./?review=home-v2`, then use **More** in the bottom bar. Screenshot states 189–194 are listed in `gallery.html`.

## Legibility rules used

These screens follow Derrick's new VR minimums. Sizes come from the shared kit tokens (`TEXT_MIN`, `BODY`, `H2`, `TARGET_MIN`, `TARGET_GAP`), so they follow the kit when it changes:

- Text is at least 22 design px everywhere. The brief asks for 28 px body text and 38 px titles. At capture time, the kit tokens were larger: 25 px small text, 38 px body and 45 px titles. The screenshots therefore show the kit sizes, which are above the brief.
- Every selectable item is at least 75 × 75 design px. Neighbouring items are at least 25 px apart.
- Bottom-bar labels are 32 px (22 px on narrow phones).

## Bottom bar: why "More"

**Decision:** four direct sections plus **More**, in the same 760-wide bar: **Home · Search · Library · Settings · More**. More opens a small themed menu above the bar listing **Create**, **Recordings** and **Lobby**.

**Why seven labelled items do not fit.** The bar has 712 px inside its padding. At 32 px bold, the seven labels alone measure about 809 px (Recordings is about 178 px). Adding six 25 px gaps gives about 959 px. That is about 250 px too wide, before any padding inside each item. Icons without labels would fit, but they are hard to read in VR and the brief prefers labels. Shrinking the labels below 32 px breaks the new minimum.

**Why these four stay direct.** Home, Search and Library are the everyday paths into a workout. Settings is the fixed home for audio, calibration and account choices that other screens link to. Lobby is still Coming Soon. Create and Recordings are occasional, owner-only tasks, so one extra tap is acceptable.

**Measured fit.** The five items are 105–144 px wide and 76 px tall, with 25 px gaps. The E2E test checks the label size, target size and gaps. The bar keeps its 124 px height and position. When Create, Recordings or Lobby is open, More is highlighted, and the menu marks the current section. Selecting More again, or any other item, closes the menu. While it is open, it is the only selectable layer, as the Demo picker already does.

On narrow phones, the same five items use 22 px labels in the 600-wide bar, which is the phone layout's existing rule.

## CREATE (`home-v2-create`)

A full-width strip under the header holds four sub-page tabs: **My playlists · New playlist · Upload music · DMCA strikes**. The panels sit under the strip, between it and the bottom bar.

| Sub-page | Panels | Why |
| --- | --- | --- |
| My playlists | Left 360: your playlists, three at a time with page arrows. Centre 760: the selected playlist's songs, each with up, down and remove. Right 360: a preview (cover, name, length, saved state) with Rename and Undo changes. | Choosing a playlist and editing it are both frequent. Keeping both visible avoids going back and forth. The right panel shows the result of each edit. |
| New playlist | Left 360: catalog search and genre filters. Centre 760: catalog results with Add. Right 360: the new playlist, with name, latest songs and Save playlist. | This is a "pick from a big list into a small list" task. Filters, results and the growing playlist need to be visible together, so the three-panel Search pattern fits. |
| Upload music | One centre panel, 760 wide: choose a file, confirm rights, upload and processing status, and one main action. | Upload is a single linear form. Side panels would only add things to read. The main action stays disabled until a file is chosen and the rights box is ticked. Then it shows Uploading with a percentage, Making your maps…, Ready, or Failed with Try again. |
| DMCA strikes | Left 360: the strikes on your playlists (open, or resolved with a tick). Centre 760: the affected song with three suggested replacements, each with one-tap Replace. Right 360: what a strike means and its status. | You must see which strike you are fixing and choose a replacement in one view. Replacements are similar songs already uploaded to AeroBeat. The explanation stays visible but out of the way. |

Demo → Create offers each upload state and a reset.

## RECORDINGS (`home-v2-recordings`)

The same strip holds two sub-page tabs: **Library · Playback**.

| Sub-page | Panels | Why |
| --- | --- | --- |
| Library | Left 360: the three recording slots (two filled, one empty) and the count used. Centre 760: the selected recording's form summary, with a figure, form score and three feedback points marked Looking good or Work on this, plus Watch recording. Right 360: how the slots work and Delete. Delete swaps the panel to "Delete recording?" with Keep it and Delete recording. | The slots are always visible, so you can tell at once what is stored and what is free. The centre gives a quick result per recording. Delete sits apart from Watch, and asking for confirmation in the same panel avoids an accidental tap. |
| Playback | Left 360: recording details and a way back to Library. Centre 760: the player, with your figure in white and a gold ghost of your best run, a time bar with moment markers, and back 10 s, Play/Pause and forward 10 s. Right 360: form moments; tapping one jumps the playback there. | Playback needs the widest view, so the centre is the stage. The moments give the scrubber a purpose. The details stay to the side. |

The figure and ghost are drawn placeholders, not footage. Demo → Recordings offers "two filled, one empty" and "all slots empty".

## Narrow phones

Both screens keep the sub-page strip, using short labels (Mine · New · Upload · DMCA). Above it, the shared kit `panelSwitcher` chooses one of the three panels. Upload has a single panel and needs no switcher.

## Gaps in the shared kit (`@aerobeat/web-ui/menu-kit`)

The new screens use kit parts, tokens and the panel switcher. These pieces are missing from the kit, so they are local to this mockup and should move to the kit if the design is kept:

1. **Bottom bar with an overflow item.** Kit `bottom()` uses fixed 128 px items with `TEXT_MIN` labels and no overflow item. It cannot reach 32 px labels for five items. This review draws its own five-item bar with labels sized to fit, 32 px text, 75 px targets, 25 px gaps and the More menu (`navLayout`, `navBar` and `openMore` in `src/screens-home-v2.js`). The header still comes from the kit.
2. **Sub-page strip.** There is no kit control for a full-width tab strip under the header (`subPageStrip` in `src/v2-panels.js`).
3. **Legible control set.** Kit `button()` and `chevron()` meet 75 px, but they have no primary, icon or disabled-state variant, and no two-line row. `src/v2-panels.js` adds `btn`, `arrowBtn` and `listRow` on top of kit `part()`, sized from the kit tokens.
4. **Checkbox and progress bar.** There are no kit parts for these (they are drawn in `src/screens-create-v2.js`).
5. **Icons.** The kit `glyph()` set has no plus, record, upload or "more" icon. They are drawn locally.
6. **Popover menu.** There is no kit primitive for a small anchored menu that takes over input while it is open (More).

## Open questions for Derrick

1. Should Lobby stay in More once it ships, or swap places with Settings?
2. Can uploads replace a struck song automatically, or must the athlete always pick one?
3. Should Recordings move under Settings → Form & Record instead of the bottom bar?
