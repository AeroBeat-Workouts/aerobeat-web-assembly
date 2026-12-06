"""Exact candidate coverage and unchanged contact semantics; stdlib unittest."""
import importlib.util
import json
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
SCRIPT=ROOT/'scripts/rasterize-ghosts-silhouette.py'
spec=importlib.util.spec_from_file_location('rasterize_ghosts',SCRIPT)
raster=importlib.util.module_from_spec(spec)
spec.loader.exec_module(raster)


def overlaps(a,b):
    # Exhaustive ORIGINAL broadphase predicate, not the new implementation.
    return not any(x[1]<y[0]-1e-6 or y[1]<x[0]-1e-6 for x,y in zip(a,b))


class CandidateCompleteness(unittest.TestCase):
    def check_boxes(self,boxes,queries):
        grid=raster.contact_grid([(None,None,box) for box in boxes])
        for query in queries:
            actual=raster.contact_candidates(query,grid)
            expected={i for i,box in enumerate(boxes) if overlaps(query,box)}
            self.assertTrue(expected.issubset(actual),(query,expected-set(actual)))
            self.assertEqual(actual,sorted(set(actual)))

    def test_negative_grid_epsilon_and_zero_width_boundaries(self):
        boxes=[]
        for edge in [-1.,-.2,-.1,0.,.1,.2,1.]:
            for gap in [0.,1e-6,math.nextafter(1e-6,0.),math.nextafter(1e-6,math.inf),.999e-6,1.001e-6,2e-6]:
                boxes.extend([((edge,edge),(0.,.1),(-.1,.1)),
                              ((edge+gap,edge+.03+gap),(0.,.1),(-.1,.1)),
                              ((edge-.03-gap,edge-gap),(0.,.1),(-.1,.1))])
        # All permutations expose each grid axis to the same edge cases.
        for axis in range(3):
            permuted=[box[axis:]+box[:axis] for box in boxes]
            self.check_boxes(permuted,permuted)

    def test_seeded_varied_boxes(self):
        rng=random.Random(7438)
        boxes=[]
        for _ in range(300):
            lo=[rng.uniform(-.7,.7) for _ in range(3)]
            boxes.append(tuple((x,x+rng.uniform(0.,.23)) for x in lo))
        self.check_boxes(boxes,boxes)

    def test_multicell_pairs_are_deduplicated_sorted_and_empty_safe(self):
        box=((- .21,.21),)*3
        grid=raster.contact_grid([(None,None,box)]*3)
        self.assertEqual(raster.contact_candidates(box,grid),[0,1,2])
        self.assertEqual(raster.contact_candidates(box,{}),[])


class OriginalContactSemantics(unittest.TestCase):
    def test_actual_triangle_crossing_is_not_skipped(self):
        vertices=[(-.5,0,0),(.5,0,0),(.5,.5,0),(0,-1,-1),(0,1,-1),(0,0,1)]
        result=raster.contacts(vertices,[0,1,2,3,4,5],[11]*3+[2]*3)
        self.assertEqual(result['findings'],[{'limb_joint':11,'torso_joint':2,
            'nonadjacent_triangle_crossings':1,'centroid_ray_containment_candidate':False}])
        self.assertFalse(result['no_detected_unintended_contacts'])

    def test_shared_vertex_faces_remain_excluded(self):
        vertices=[(-.5,0,0),(.5,0,0),(.5,.5,0),(0,-1,-1),(0,1,-1)]
        result=raster.contacts(vertices,[0,1,2,0,3,4],[11]*3+[2]*2)
        self.assertEqual(result['findings'],[])

    def test_containment_still_runs_without_surface_crossings(self):
        vertices=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                  (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),
                  (0,.1,.1),(.1,.2,.1),(0,.1,.2)]
        faces=[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,5,1),(0,4,5),
               (3,2,6),(3,6,7),(0,3,7),(0,7,4),(1,5,6),(1,6,2),(8,9,10)]
        result=raster.contacts(vertices,[i for face in faces for i in face],[2]*8+[11]*3)
        self.assertEqual(result['findings'],[{'limb_joint':11,'torso_joint':2,
            'nonadjacent_triangle_crossings':0,'centroid_ray_containment_candidate':True}])


class RetainedActualLowParity(unittest.TestCase):
    def check_mode(self,mode):
        folder=ROOT/'design/ghosts/evidence/round5-low009-fixed-gpu-001'/mode
        if not (folder/'uploaded-mesh.json').exists():
            self.skipTest('Retained actual LOW009 upload not present in this checkout')
        original=(folder/'contacts.json').read_bytes()
        with tempfile.TemporaryDirectory(prefix='ghost-contact-parity-') as output:
            subprocess.run([sys.executable,str(SCRIPT),'--mesh',str(folder/'uploaded-mesh.json'),
                            '--contacts-only','--out',output],check=True,capture_output=True,timeout=30)
            actual=(Path(output)/'contacts.json').read_bytes()
        self.assertEqual(json.loads(actual),json.loads(original))
        self.assertEqual(actual,original,'Actual contact JSON must remain byte-for-byte identical')

    def test_flow_original_contact_json_exact(self):
        self.check_mode('flow')

    def test_boxing_original_contact_json_exact(self):
        self.check_mode('boxing')


if __name__=='__main__':
    unittest.main()
