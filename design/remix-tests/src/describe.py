# "Blind listener": ACE-Step 1.5's 5Hz LM describes each file from its audio codes (caption, BPM, key).
# Usage (in ace15/ with .venv): python ../describe.py file1 [file2 ...]
import os, sys
from acestep.handler import AceStepHandler
from acestep.llm_inference import LLMHandler
from acestep.inference import understand_music
root = os.path.abspath(".")
dit = AceStepHandler(); dit.initialize_service(project_root=root, config_path="acestep-v15-turbo", device="cuda")
llm = LLMHandler(); print(llm.initialize(checkpoint_dir=os.path.join(root, "checkpoints"), lm_model_path="acestep-5Hz-lm-1.7B", backend="pt", device="cuda"))
for f in sys.argv[1:]:
    codes = dit.convert_src_audio_to_codes(f)
    r = understand_music(llm, codes, temperature=0.3)
    print("DESC", os.path.basename(f), "|", getattr(r, "bpm", ""), getattr(r, "keyscale", ""), "|", getattr(r, "caption", r), flush=True)
