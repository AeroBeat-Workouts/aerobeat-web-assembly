"""One CPU voxel-volume reconstruction of raw TRELLIS; no model imports."""
import importlib.util
import json
from pathlib import Path
import sys
import numpy as np
import trimesh
from scipy import ndimage
from skimage.measure import marching_cubes


def main():
    source, output, writer = map(Path,sys.argv[1:])
    output.mkdir(parents=True,exist_ok=False)
    mesh = trimesh.load_mesh(source,process=False)
    raw_bounds = mesh.bounds.copy()
    scale = 3.42/(raw_bounds[1,2]-raw_bounds[0,2])
    x, y, z = mesh.vertices.T.copy()
    mesh.vertices = np.column_stack((-(x-raw_bounds[:,0].mean())*scale,
        (z-raw_bounds[0,2])*scale,(y-raw_bounds[:,1].mean())*scale))
    grid = mesh.voxelized(pitch=.007,method='subdivide')
    # Pad before closing so boundary voxels are not clipped by the array edge.
    volume = ndimage.binary_closing(np.pad(grid.matrix,1),
        structure=np.ones((3,3,3),dtype=bool),iterations=1)
    volume = ndimage.binary_fill_holes(volume)
    labels, components = ndimage.label(volume)
    sizes = np.bincount(labels.ravel()); sizes[0] = 0
    volume = labels == sizes.argmax()
    vertices, faces, _, _ = marching_cubes(np.pad(volume,1).astype(np.float32),
        level=.5,method='lewiner',allow_degenerate=False)
    # TWO index-space padding cells; grid transform supplies pitch AND origin.
    vertices = trimesh.transform_points(vertices-2,grid.transform)
    result = trimesh.Trimesh(vertices=vertices,faces=faces,process=False)
    if result.volume < 0:
        result.invert()  # Winding only; no coordinate reflection or geometry repair.
    spec = importlib.util.spec_from_file_location('existing_ply_writer',writer)
    ply = importlib.util.module_from_spec(spec); spec.loader.exec_module(ply)
    counts = ply.write_ply(output/'canonical-surface.ply',result.vertices,result.faces)
    report = dict(source=str(source),raw_bounds=raw_bounds.tolist(),uniform_scale=scale,
        rotation='(-x,z,y)',canonical_up='+Y',canonical_front='-Z',canonical_floor=0,
        canonical_height=3.42,pitch=.007,closing_iterations=1,closing_structure='3x3x3 full',
        fill_interior=True,occupied_components=int(components),largest_component_only=True,
        grid_transform=grid.transform.tolist(),index_padding=2,method='lewiner',
        allow_degenerate=False,counts=counts,bounds=result.bounds.tolist(),
        components=int(result.body_count),watertight=bool(result.is_watertight),
        consistent_winding=bool(result.is_winding_consistent),euler=int(result.euler_number))
    report['genus'] = (2-report['euler'])/2 if report['components']==1 and report['watertight'] and report['consistent_winding'] else None
    (output/'reconstruction.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report),flush=True)
    if report['components']!=1 or not report['watertight'] or not report['consistent_winding']:
        raise ValueError('Reconstructed surface rejected; actual PLY retained, no fallback')


if __name__ == '__main__':
    main()
