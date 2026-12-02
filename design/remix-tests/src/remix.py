# ACE-Step 1.5 cover-mode sweep over the MIDI-rendered guide.
# Usage (from ~/aerobeat-remix/ace15 with its .venv): python ../remix.py jobs.json out_dir
# jobs.json: {"dit": "acestep-v15-xl-sft", "lm": "acestep-5Hz-lm-4B", "src": "...wav",
#             "jobs": [{"id":..., "caption":..., "strength":0.8, "seed":1, "bpm":140, "steps":..., "thinking":false}]}
import json, os, sys, time, shutil
from acestep.handler import AceStepHandler
from acestep.llm_inference import LLMHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music

cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
root = os.path.abspath(".")
t0 = time.time()
dit = AceStepHandler()
print(dit.initialize_service(project_root=root, config_path=cfg["dit"], device="cuda"), flush=True)
llm = LLMHandler()
if cfg.get("lm"):
    print(llm.initialize(checkpoint_dir=os.path.join(root, "checkpoints"), lm_model_path=cfg["lm"],
                         backend=cfg.get("backend", "pt"), device="cuda"), flush=True)
print("STAGE loaded", round(time.time() - t0), flush=True)
for j in cfg["jobs"]:
    t = time.time()
    p = GenerationParams(task_type=j.get("task", "cover"), src_audio=j.get("src", cfg["src"]), caption=j["caption"], lyrics=j.get("lyrics", "[Instrumental]"),
                         instrumental=True, bpm=j.get("bpm"), keyscale=j.get("key", ""), timesignature="4",
                         duration=j.get("duration", -1), audio_cover_strength=j["strength"], seed=j["seed"],
                         inference_steps=j.get("steps", 50), guidance_scale=j.get("cfg", 7.0),
                         thinking=j.get("thinking", False), use_cot_caption=False, use_cot_metas=False,
                         use_cot_language=False, **j.get("extra", {}))
    c = GenerationConfig(batch_size=1, use_random_seed=False, seeds=[j["seed"]], audio_format="flac")
    r = generate_music(dit, llm, p, c, save_dir=os.path.join(out, "raw"))
    if not r.success:
        print("FAIL", j["id"], r.error, flush=True); continue
    src = r.audios[0]["path"]; dst = os.path.join(out, j["id"] + os.path.splitext(src)[1])
    shutil.copy(src, dst)
    print("STAGE gen", j["id"], round(time.time() - t), dst, flush=True)
print("STAGE done", round(time.time() - t0), flush=True)
