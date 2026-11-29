#!/bin/bash
# run a command in the pilot container (removed on exit)
exec docker run --rm --name aerobeat-pilot-$1 --gpus all --ipc=host --ulimit memlock=-1 \
  -v $HOME/aerobeat-asset-pilot:/w -v /usr/local/cuda-13.0:/usr/local/cuda:ro -w /w \
  -e HF_HOME=/w/hf -e HF_HUB_OFFLINE=1 -e HOME=/w/home \
  lmsysorg/sglang:nightly-dev-cu13-20260918-20518d85 bash -c "$2"
