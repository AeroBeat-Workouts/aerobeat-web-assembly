# CREATE and RECORDINGS: proposal for discussion

**Status:** mockup for discussion (Derrick, Dec 6 00:30). There is no backend. Every playlist, upload, strike, recording and score is a static fixture held in the page. Nothing is uploaded, saved, reported or replaced.

Open the review at `./?review=home-v2`, then use **More** in the bottom bar. Screenshot states 189–194 are listed in `gallery.html`.

## Legibility rules used

These screens follow Derrick's VR minimums (00:40). Sizes come from the shared kit tokens (`TEXT_MIN`, `BODY`, `H3`, `H2`, `TARGET_MIN`, `TARGET_GAP`):

- Text is at least 25 design px everywhere. Body text is 38 px.
- Section labels, sub-page tabs and bottom-bar labels are 40 px. Panel titles are 45 px.
- Every selectable item is at least 75 × 75 design px. Neighbouring items are at least 25 px apart.
- The flat-only narrow phone layout keeps the 25 px floor for its bar and tabs.

## Bottom bar: why "More"

**Decision:** three direct sections plus **More**, in the same 760-wide bar: **Home · Search · Settings · More**. More opens a small themed menu above the bar. It lists **Library**, **Create**, **Recordings** and **Lobby**, each row 40 px text, 75 px tall and 25 px apart.

**Why seven labelled items do not fit.** The bar has 712 px inside its padding. At 40 px bold, the seven labels alone measure about 1,000 px (Recordings is 218 px). Adding six 25 px gaps gives about 1,150 px. Five items do not fit either: Home, Search, Library, Settings and More need 631 px of text plus 100 px of gaps, which is 731 px. Four items fit, at 595 px with 75 px of gaps. Icons without labels would fit, but they are hard to read in VR. Labels below 40 px break the new minimum.

**Why these three stay direct.** Home and Search are the everyday paths into a workout. Settings is the fixed home for audio, calibration and account choices that other screens link to. Library is used often, but it is one tap away in More, and it is the next candidate to come back to the bar if a section leaves. Create and Recordings are occasional, owner-only tasks. Lobby is still Coming Soon.

**Measured fit.** The four items are 131–192 px wide and 92 px tall, with 25 px gaps. The bar keeps its 124 px height and position. When Library, Create, Recordings or Lobby is open, More is highlighted, and the menu marks the current section. Selecting More again, or any other item, closes the menu. While it is open, it is the only selectable layer, as the Demo picker already does. The E2E test checks the label size, target size and gaps for the bar and the menu rows.

## CREATE (`home-v2-create`)

A full-width strip under the header holds four sub-page tabs: **My playlists · New playlist · Upload music · DMCA strikes**. The panels sit under the strip, between it and the bottom bar.

| Sub-page | Panels | Why |
| --- | --- | --- |
| My playlists | Left 360: your playlists, three at a time with page arrows. Centre 760: the selected playlist's songs, each with up, down and remove. BeatSaver maps show the BeatSaver badge and "Mapped by <name>". Right 360: a preview (saved state, cover, name, sources) with Add songs, Rename and Undo changes. Add songs opens the catalog to add to this playlist. | Choosing a playlist and editing it are both frequent. Keeping both visible avoids going back and forth. The right panel shows the result of each edit. |
| New playlist | Left 360: catalog search and a source filter (All sources / AeroBeat / BeatSaver). Centre 760: results with Add, which becomes Remove once the song is added. Right 360: the new playlist, with its two latest songs, Rename and Save. | This is a "pick from a big list into a small list" task. Filters, results and the growing playlist need to be visible together, so the three-panel Search pattern fits. |
| Upload music | One centre panel, 760 wide: choose a file, confirm rights, upload and processing status, and one main action. | Upload is a single linear form. Side panels would only add things to read. The main action stays disabled until a file is chosen and the rights box is ticked. Then it shows Uploading with a percentage, Making your maps…, Ready, or Failed with Try again. |
| DMCA strikes | Left 360: the strikes on your playlists (open, or resolved with a tick). Centre 760: the affected song with three suggested replacements, each with one-tap Replace. Right 360: what a strike means and its status. | You must see which strike you are fixing and choose a replacement in one view. Replacements are similar songs already uploaded to AeroBeat. The explanation stays visible but out of the way. |

Demo → Create offers each upload state, a mixed new playlist and a reset.

### Mixing AeroBeat and BeatSaver songs (Derrick, 01:17)

One playlist can mix songs from the AeroBeat catalog with BeatSaver maps. This applies to New playlist, and to My playlists through Add songs.

- **Source filter.** The catalog panel offers **All sources**, **AeroBeat** and **BeatSaver**, one full-width row each. All interleaves both sources.
- **Badge and credit.** Every BeatSaver track shows a gold **BeatSaver** badge and **"Mapped by <name>"**. This holds in the results, the new playlist, and the My playlists editor. AeroBeat songs show artist, genre and length instead.
- **Mixed label.** Playlists that contain both sources say "mixed" (editor and draft) or "AeroBeat + BeatSaver" (preview).
- **One switch.** `export const ALLOW_BEATSAVER_MIX = true` in `src/screens-create-v2.js`. Setting it to `false` hides the source filter and every BeatSaver track. The catalog then shows AeroBeat only, with the original six genre chips. The seeded mixed playlist also goes back to your own songs only. A flag-off build was checked locally: no source chips, no BeatSaver tracks and no page errors.
- **Removed for space.** To fit the three source rows at 38 px, the genre chips are dropped while the mix is on. Search still finds songs by title or artist. Genre can come back as a second filter step if it is wanted.
- **Not designed here.** Licensing, availability and moderation of BeatSaver maps are out of scope for this mockup.


## RECORDINGS (`home-v2-recordings`)

The same strip holds two sub-page tabs: **Saved · Playback**. Saved avoids a clash with the Library section in More.

| Sub-page | Panels | Why |
| --- | --- | --- |
| Saved | Left 360: the three recording slots (two filled, one empty) and the count used. Centre 760: the selected recording's form summary, with a figure, form score and three feedback points marked Looking good or Work on this, plus Watch recording. Right 360: how the slots work and Delete. Delete swaps the panel to "Delete it?" with Keep it and Delete recording. | The slots are always visible, so you can tell at once what is stored and what is free. The centre gives a quick result per recording. Delete sits apart from Watch, and asking for confirmation in the same panel avoids an accidental tap. |
| Playback | Left 360: recording details and a way back to Saved. Centre 760: the player, with your figure in white and a gold ghost of your best run, a time bar with moment markers, and back 10 s, Play/Pause and forward 10 s. Right 360: form moments; tapping one jumps the playback there. | Playback needs the widest view, so the centre is the stage. The moments give the scrubber a purpose. The details stay to the side. |

The figure and ghost are drawn placeholders, not footage. Demo → Recordings offers "two filled, one empty" and "all slots empty".

## Narrow phones

Both screens keep the sub-page strip, using short labels (Mine · New · Upload · DMCA) at the 25 px floor. Above it, the shared kit `panelSwitcher` chooses one of the three panels. Upload has a single panel and needs no switcher.

## Gaps in the shared kit (`@aerobeat/web-ui/menu-kit`)

The new screens use kit parts, tokens and the panel switcher. These pieces are missing from the kit, so they are local to this mockup and should move to the kit if the design is kept:

1. **Bottom bar with an overflow item.** Kit `bottom()` uses fixed 128 px items with `TEXT_MIN` labels and no overflow item. It cannot fit 40 px labels. This review draws its own four-item bar with items sized to their labels, 40 px text, 75 px targets, 25 px gaps and the More menu (`navLayout`, `navBar` and `openMore` in `src/screens-home-v2.js`). The header still comes from the kit.
2. **Sub-page strip.** There is no kit control for a full-width tab strip under the header (`subPageStrip` in `src/v2-panels.js`).
3. **Legible control set.** Kit `button()` and `chevron()` meet 75 px, but they have no primary, icon or disabled-state variant, and no two-line row. `src/v2-panels.js` adds `btn`, `arrowBtn` and `listRow` on top of kit `part()`, sized from the kit tokens.
4. **Checkbox and progress bar.** There are no kit parts for these (they are drawn in `src/screens-create-v2.js`).
5. **Icons.** The kit `glyph()` set has no plus, record, upload or "more" icon. They are drawn locally.
6. **Popover menu.** There is no kit primitive for a small anchored menu that takes over input while it is open (More).

## Open questions for Derrick

1. Which section should return to the bar first if room appears: Library, or Lobby once it ships?
2. Can uploads replace a struck song automatically, or must the athlete always pick one?
3. Should BeatSaver maps also be offered as DMCA replacements, or only AeroBeat songs?
4. Should Recordings move under Settings → Form & Record instead of the bottom bar?
