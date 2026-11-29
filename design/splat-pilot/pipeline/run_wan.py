# Drive ComfyUI (already running on :8199) to make a 360 turntable video from the concept with Wan2.1-I2V-14B + Rotate LoRA + lightx2v 4-step distill.
import json, sys, time, urllib.request, argparse
ap=argparse.ArgumentParser()
ap.add_argument("--image", default="concept_pick.png"); ap.add_argument("--seed", type=int, default=1)
ap.add_argument("--w", type=int, default=720); ap.add_argument("--h", type=int, default=720); ap.add_argument("--len", type=int, default=81)
ap.add_argument("--steps", type=int, default=4); ap.add_argument("--rot", type=float, default=1.0); ap.add_argument("--shift", type=float, default=5.0)
ap.add_argument("--prefix", default="wan_turn"); ap.add_argument("--prompt", default=None)
a=ap.parse_args()
pos=a.prompt or ("The video shows a miniature moss garden with bright green ferns in a white ceramic ring on a moss cushion, on a plain white background. "
     "The object performs a r0t4tion 360 degrees rotation, the camera orbits smoothly all the way around it at a constant speed, the object stays centered and in focus, studio lighting.")
neg="camera shake, zoom, cut, blur, deformation, changing object, extra objects, text, watermark, low quality"
g={
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":"wan2.1_i2v_480p_14B_fp8_e4m3fn.safetensors","weight_dtype":"default"}},
 "2":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"lightx2v_i2v_rank64.safetensors","strength_model":1.0}},
 "3":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["2",0],"lora_name":"rotate_20_epochs.safetensors","strength_model":a.rot}},
 "4":{"class_type":"ModelSamplingSD3","inputs":{"model":["3",0],"shift":a.shift}},
 "5":{"class_type":"CLIPLoader","inputs":{"clip_name":"umt5_xxl_fp8_e4m3fn_scaled.safetensors","type":"wan","device":"default"}},
 "6":{"class_type":"CLIPTextEncode","inputs":{"clip":["5",0],"text":pos}},
 "7":{"class_type":"CLIPTextEncode","inputs":{"clip":["5",0],"text":neg}},
 "8":{"class_type":"VAELoader","inputs":{"vae_name":"wan_2.1_vae.safetensors"}},
 "9":{"class_type":"CLIPVisionLoader","inputs":{"clip_name":"clip_vision_h.safetensors"}},
 "10":{"class_type":"LoadImage","inputs":{"image":a.image}},
 "11":{"class_type":"CLIPVisionEncode","inputs":{"clip_vision":["9",0],"image":["10",0],"crop":"none"}},
 "12":{"class_type":"WanImageToVideo","inputs":{"positive":["6",0],"negative":["7",0],"vae":["8",0],"width":a.w,"height":a.h,"length":a.len,"batch_size":1,"clip_vision_output":["11",0],"start_image":["10",0]}},
 "13":{"class_type":"KSampler","inputs":{"model":["4",0],"seed":a.seed,"steps":a.steps,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["12",0],"negative":["12",1],"latent_image":["12",2],"denoise":1.0}},
 "14":{"class_type":"VAEDecode","inputs":{"samples":["13",0],"vae":["8",0]}},
 "15":{"class_type":"SaveImage","inputs":{"images":["14",0],"filename_prefix":a.prefix}},
}
t0=time.time()
r=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8199/prompt",data=json.dumps({"prompt":g}).encode(),headers={"content-type":"application/json"})))
pid=r["prompt_id"]; print("STAGE wan queued",pid,vars(a),flush=True)
while True:
  time.sleep(5)
  h=json.load(urllib.request.urlopen(f"http://127.0.0.1:8199/history/{pid}"))
  if pid in h:
    st=h[pid]["status"]; print("STAGE wan done",st.get("status_str"),round(time.time()-t0,1),flush=True)
    if st.get("status_str")!="success": print(json.dumps(st)[:3000])
    break
