# Ghost athlete concept generation

These six PNGs are actual December 4 Spark-generated concepts, not rendered production models or approved gameplay evidence. The public choice bundle contains only `index.html` and the six PNGs; this source note is not part of that frozen seven-file bundle.

Model: cached FLUX.2-klein-4B distilled, revision `e7b7dc27f91deacad38e78976d1f2b499d76a294`, Apache 2.0 model license. Existing AeroBeat `cover.py` ran offline on the assigned Spark B GPU. Each image is 1024×1024, four inference steps, guidance 1.0. The prompts requested one full-body faceless cyan athlete on a charcoal studio background, with Flow sabers or Boxing gloves.

| Published candidate | Seed | Generation batch |
| --- | ---: | --- |
| A Streamline Flow | 4201 | r1 |
| A Streamline Boxing | 4202 | r1 |
| B Contour Flow | 4301 | r1 |
| B Contour Boxing | 4311 | r2 correction |
| C Scanform Flow | 4401 | r1 |
| C Scanform Boxing | 4402 | r1 |

The original B Boxing seed4302 had extra arms and was rejected; never publish it. The selected seed4311 was visually inspected and has two normal arms/gloves. Seed4312 is an unused alternative. Every published PNG was inspected. Generated pose imperfections are disclosed on the page; final athletic stances and saber details must be tuned in the actual chosen model.

Exact prompts, runner wrappers and actual logs remain in the task-owned local `.tmp/round3-concepts-r1/` and `.tmp/round3-concepts-r2/` directories and corresponding retained Spark job roots. CPU/thread and process cleanup results are in the active R3 plan. Human choice and later production-model approval remain separate mandatory gates.
