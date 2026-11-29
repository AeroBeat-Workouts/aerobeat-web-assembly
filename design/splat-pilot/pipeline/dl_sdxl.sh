cd ~/aerobeat-splat-pilot/hf/models; D=~/aerobeat-splat-pilot/dl.sh; H=https://huggingface.co; B=$H/stabilityai/stable-diffusion-xl-base-1.0/resolve/main
for f in model_index.json scheduler/scheduler_config.json text_encoder_2/config.json tokenizer/merges.txt tokenizer/special_tokens_map.json tokenizer/tokenizer_config.json tokenizer/vocab.json tokenizer_2/merges.txt tokenizer_2/special_tokens_map.json tokenizer_2/tokenizer_config.json tokenizer_2/vocab.json vae/config.json; do mkdir -p sdxl/$(dirname $f); curl -sL --retry 5 -o sdxl/$f $B/$f; done
mkdir -p mvadapter sdxl/vae
$D $B/unet/diffusion_pytorch_model.fp16.safetensors sdxl/unet/diffusion_pytorch_model.fp16.safetensors 8 &
$D $H/huanngzh/mv-adapter/resolve/main/mvadapter_i2mv_sdxl.safetensors mvadapter/mvadapter_i2mv_sdxl.safetensors 6 &
$D $B/text_encoder_2/model.fp16.safetensors sdxl/text_encoder_2/model.fp16.safetensors 4 &
wait; echo STAGE sdxl all done $(date +%T)
