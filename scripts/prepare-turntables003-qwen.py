#!/usr/bin/env python3
"""Fetch one justified pose editor after the actual Klein edit failed T-pose.
Public weights only, no credentials or GPU initialization; run in the capped B unit.
"""
import inspect
import json
from pathlib import Path
import shutil
import sys
from huggingface_hub import HfApi, snapshot_download
from diffusers import QwenImageEditPlusPipeline

repo = 'Qwen/Qwen-Image-Edit-2511'
revision = '6f3ccc0b56e431dc6a0c2b2039706d7d26f22cb9'
parameters = inspect.signature(QwenImageEditPlusPipeline.__call__).parameters
assert {'image', 'prompt', 'true_cfg_scale', 'num_inference_steps'} <= set(parameters)
metadata = HfApi(token=False).model_info(repo, revision=revision, files_metadata=True)
assert getattr(metadata.card_data, 'license', None) == 'apache-2.0'
required = sum(f.size or 0 for f in metadata.siblings)
assert shutil.disk_usage('/home/derrick').free >= required + 20 * 2**30
print(json.dumps({'stage': 'dependency-and-license-preflight-pass', 'repo': repo,
                  'revision': revision, 'downloadBytes': required}), flush=True)
cache = snapshot_download(repo, revision=revision, token=False, max_workers=4)
result = {'repo': repo, 'revision': revision, 'license': 'apache-2.0',
          'cache': cache, 'downloadBytes': required,
          'purpose': 'Original-B-only pose edit; not a mesh or API submission'}
Path(sys.argv[1]).write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'stage': 'download-complete', **result}), flush=True)
