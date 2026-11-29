import os, sys, time, json, glob, shutil
os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"; os.environ["PYTORCH_CUDA_ALLOC_CONF"]="expandable_segments:True"
sys.path.insert(0,"/w/src/TRELLIS.2")
def st(m): print(time.strftime("%H:%M:%S"), "STAGE trellis", m, flush=True)
import torch
from PIL import Image
st("import")
from trellis2.pipelines import Trellis2ImageTo3DPipeline
import o_voxel
snap=glob.glob("/w/hf/hub/models--microsoft--TRELLIS.2-4B/snapshots/*")[0]
local="/w/trellis_local"; os.makedirs(local,exist_ok=True)
cfg=json.load(open(f"{snap}/pipeline.json"))
cfg["args"]["models"]["sparse_structure_decoder"]=glob.glob("/w/hf/hub/models--microsoft--TRELLIS-image-large/snapshots/*")[0]+"/ckpts/ss_dec_conv3d_16l8_fp16"
for k,v in list(cfg["args"]["models"].items()):
    if v.startswith("ckpts/"): cfg["args"]["models"][k]=f"{snap}/{v}"
cfg["args"]["models"].pop("tex_slat_flow_model_512",None)
cfg["args"]["image_cond_model"]["args"]["model_name"]=glob.glob("/w/hf/hub/models--camenduru--dinov3-vitl16-pretrain-lvd1689m/snapshots/*")[0]
cfg["args"]["rembg_model"]["args"]["model_name"]="/w/models_local/BiRefNet"
json.dump(cfg,open(f"{local}/pipeline.json","w"),indent=1)
t0=time.time(); pipe=Trellis2ImageTo3DPipeline.from_pretrained(local); pipe.rembg_model.model.float(); pipe.cuda(); st(f"loaded {time.time()-t0:.1f}s")
inp=sys.argv[1]; outp=sys.argv[2]; seed=int(sys.argv[3]) if len(sys.argv)>3 else 0
ptype=sys.argv[4] if len(sys.argv)>4 else "1024_cascade"
img=Image.open(inp)
t=time.time(); pre=pipe.preprocess_image(img); pre.save(outp+"_preprocessed.png"); st(f"preprocess {time.time()-t:.1f}s")
t=time.time(); mesh=pipe.run(img, seed=seed, pipeline_type=ptype)[0]; st(f"generate {time.time()-t:.1f}s verts={mesh.vertices.shape[0]} faces={mesh.faces.shape[0]}")
mesh.simplify(16777216)
t=time.time()
glb=o_voxel.postprocess.to_glb(vertices=mesh.vertices, faces=mesh.faces, attr_volume=mesh.attrs, coords=mesh.coords,
    attr_layout=mesh.layout, voxel_size=mesh.voxel_size, aabb=[[-0.5,-0.5,-0.5],[0.5,0.5,0.5]],
    decimation_target=300000, texture_size=2048, remesh=True, remesh_band=1, remesh_project=0, verbose=True)
glb.export(outp+".glb"); st(f"to_glb {time.time()-t:.1f}s -> {outp}.glb")
st(f"peak_mem_GB {torch.cuda.max_memory_allocated()/1e9:.1f}")
