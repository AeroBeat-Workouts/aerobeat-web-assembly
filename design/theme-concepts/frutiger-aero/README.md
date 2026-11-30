# Frutiger-aero theme concept images

These are concept images for the AeroBeat frutiger-aero menu scene. They are waiting for Derrick's approval. Each concept item has three candidate variants, labelled `a`, `b` and `c`. The items come from `projects/aerobeat/aerobeat-theme-frutiger-aero/ASSET-INVENTORY.md`.

The target look is a photoreal "future that was promised" Frutiger Aero style, not cartoon. Light is bright midday sun from the upper left.

## How to review

Open `index.html` in a browser, or open the two contact sheets directly:

- `contact-sheet-batch1.png` covers items 3, 4, 5, 6, 7 and 12 (the main scenery and the hero terrarium).
- `contact-sheet-batch2.png` covers items 9, 10, 11 and 18 (balloons, leaves, grass and fish).

Full-size images are in `batch1/` and `batch2/`. Each file is named by item number plus variant letter, so `4b.png` is variant b of item 4.

## How to approve

Reply with one label per item, separated by commas. For example:

```
4b, 6a, reject 3
```

- `4b`: use variant b of item 4 as the concept.
- `reject 3`: none of the item 3 variants work. Add a short reason if you can, such as "reject 3: too blue".
- `redo 18: more realistic`: generate a new set for that item with the stated direction.
- Items you leave out stay undecided.

## Items

| # | Item | Batch |
|---|---|---|
| 3 | Far mountains | 1 |
| 4 | Glass city towers with ring decks | 1 |
| 5 | Ribbed greenhouse dome + sister dome | 1 |
| 6 | Monorail bridge + train | 1 |
| 7 | Mossy cliff + waterfall | 1 |
| 12 | Terrarium contents (hero) | 1 |
| 9 | Hot-air balloons | 2 |
| 10 | Foreground leaves (dewy, framing) | 2 |
| 11 | Meadow grass / daisy clumps | 2 |
| 18 | Small lagoon fish (optional) | 2 |

## How these were made

The images come from FLUX.1-schnell (Q5_K_S GGUF build, 4 steps) running on dgx-spark-c. Each item had six first-round candidates (three prompts × two seeds), and the best three were kept.

The first round failed for some items, so they were regenerated with prompts that ask for a real photograph rather than a 3D render:

- Item 5: the domes looked like birdcages or close-up interiors.
- Item 6: the monorail bridges ran off the frame.
- Item 9: the balloons looked like plastic 3D renders.
- Item 18: the fish looked cartoon.

Variants from the second round have "(r2)" in their caption.

`prompts.json` records the full prompt, seed, size, source image id and round for every kept variant. The shared style suffix added to every prompt is stored once at the top.

Known weak spots:

- Item 18 (fish) still looks slightly illustrated.
- Item 9 (balloons) is better but still glossy.
- Items 3 and 4 are on blue-sky backgrounds, not white, because they are meant as horizon plates.
