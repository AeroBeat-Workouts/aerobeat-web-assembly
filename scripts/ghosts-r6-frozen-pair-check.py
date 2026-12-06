#!/usr/bin/env python3
"""Compare an R6 candidate against frozen005; only rotation sample values may differ.

Usage: python3 -B scripts/ghosts-r6-frozen-pair-check.py BASELINE005 CANDIDATE006
Prints human-readable JSON to stdout; nonzero exit means rejection. Writes no files.
Frozen data use decoded numeric equality with NO tolerance. Quaternion validity uses
immutable005's existing float32 validation, not a relaxed freeze comparison.
"""
import argparse
import importlib.util
import json
import math
from pathlib import Path
import sys

sys.dont_write_bytecode = True


class FreezeError(ValueError):
    pass


def equal(label, before, after):
    if before != after:
        raise FreezeError(label + ': frozen decoded data differ')


def load_decoder(baseline):
    path = baseline / 'rig-stage.py'
    spec = importlib.util.spec_from_file_location('frozen005_rig', path)
    if spec is None or spec.loader is None:
        raise FreezeError('Cannot load immutable005 decoder')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if len(module.bone_spec()) != 31:
        raise FreezeError('Baseline decoder must describe standard31')
    return module


def descriptor(doc, index):
    """Decoded shape/type, excluding buffer layout and value-derived min/max."""
    accessor = doc['accessors'][index]
    return {k: accessor[k] for k in ('componentType', 'count', 'type', 'normalized')
            if k in accessor}


def accessor_equal(module, label, before, after, bi, ai):
    bd, bc = before
    ad, ac = after
    equal(label + '.shape', descriptor(bd, bi), descriptor(ad, ai))
    equal(label, module._accessor(bd, bc, bi), module._accessor(ad, ac, ai))


def static_samples(label, values):
    if not values:
        raise FreezeError(label + ': no quaternion samples')
    for q in values:
        if len(q) != 4 or not all(math.isfinite(v) for v in q):
            raise FreezeError(label + ': invalid quaternion')
        if abs(sum(v*v for v in q)-1) > 1e-4:
            raise FreezeError(label + ': non-unit quaternion')
        # Static clips must repeat the same decoded XYZW values, not merely
        # remain within a motion tolerance. Frozen005 uses identical samples.
        equal(label + '.static', values[0], q)


def without(mapping, *keys):
    return {k: v for k, v in mapping.items() if k not in keys}


def compare_lod(module, baseline, candidate, lod):
    before = module._read_glb(baseline / (lod + '.glb'))
    after = module._read_glb(candidate / (lod + '.glb'))
    bd, bc = before
    ad, ac = after
    label = lod
    # All non-payload document metadata is frozen. Buffer packing/accessor
    # indices are compared through their decoded fields below, not byte offsets.
    ignored = ('buffers', 'bufferViews', 'accessors', 'meshes', 'skins', 'animations')
    equal(label + '.document', without(bd, *ignored), without(ad, *ignored))
    if ad.get('asset', {}).get('extras', {}).get('aerobeatRig') != 'standard-v1':
        raise FreezeError(label + ': missing standard-v1 flag')
    equal(label + '.meshCount', len(bd['meshes']), len(ad['meshes']))
    required = {'POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'}
    for mi, (bm, am) in enumerate(zip(bd['meshes'], ad['meshes'])):
        prefix = f'{label}.mesh[{mi}]'
        equal(prefix, without(bm, 'primitives'), without(am, 'primitives'))
        equal(prefix + '.primitiveCount', len(bm['primitives']), len(am['primitives']))
        for pi, (bp, ap) in enumerate(zip(bm['primitives'], am['primitives'])):
            prefix = f'{label}.mesh[{mi}].primitive[{pi}]'
            equal(prefix + '.metadata', without(bp, 'attributes', 'indices'),
                  without(ap, 'attributes', 'indices'))
            equal(prefix + '.attributeSet', set(bp['attributes']), set(ap['attributes']))
            if not required <= set(ap['attributes']):
                raise FreezeError(prefix + ': missing required skin geometry attributes')
            for name, bi in bp['attributes'].items():
                accessor_equal(module, prefix + '.' + name, before, after,
                               bi, ap['attributes'][name])
            equal(prefix + '.indexed', 'indices' in bp, 'indices' in ap)
            if 'indices' in bp:
                accessor_equal(module, prefix + '.indices', before, after,
                               bp['indices'], ap['indices'])
    equal(label + '.skinCount', len(bd['skins']), len(ad['skins']))
    for si, (bs, ass) in enumerate(zip(bd['skins'], ad['skins'])):
        equal(f'{label}.skin[{si}]', without(bs, 'inverseBindMatrices'),
              without(ass, 'inverseBindMatrices'))
        accessor_equal(module, label + '.inverseBinds', before, after,
                       bs['inverseBindMatrices'], ass['inverseBindMatrices'])
    # Exact document comparison above includes every node, parent child-list,
    # local rest T/R/S, matrix, mesh attachment, name, scene root and extras.
    # Rest scales are frozen EXACTLY above; float32 unit-scale validity is
    # checked by immutable005 validate_pair (exported005 has roundoff at one).
    root = next(i for i, n in enumerate(ad['nodes']) if n.get('name') == 'Root')
    equal(label + '.Root.restRotation', ad['nodes'][root].get('rotation', [0, 0, 0, 1]),
          [0, 0, 0, 1])
    equal(label + '.clipOrder', [a['name'] for a in bd['animations']],
          [a['name'] for a in ad['animations']])
    equal(label + '.clipNames', {a['name'] for a in ad['animations']}, {'Flow', 'Boxing'})
    changed = {}
    for ba, aa in zip(bd['animations'], ad['animations']):
        clip = aa['name']
        prefix = label + '.' + clip
        equal(prefix + '.metadata', without(ba, 'channels', 'samplers'),
              without(aa, 'channels', 'samplers'))
        equal(prefix + '.placement', aa.get('extras', {}).get('rootTranslation'),
              [0, -.16 if clip == 'Flow' else -.21, 0])
        equal(prefix + '.channels', ba['channels'], aa['channels'])
        equal(prefix + '.samplerCount', len(ba['samplers']), len(aa['samplers']))
        # Exporter may retain unreferenced constant T/S samplers. Those payloads
        # are frozen exactly too; only USED rotation outputs may change.
        used = {c['sampler'] for c in aa['channels']}
        outputs = {}
        for si, (bs, ass) in enumerate(zip(ba['samplers'], aa['samplers'])):
            equal(prefix + '.samplerMetadata', without(bs, 'input', 'output'),
                  without(ass, 'input', 'output'))
            accessor_equal(module, prefix + '.times', before, after, bs['input'], ass['input'])
            equal(prefix + '.rotationLayout', descriptor(bd, bs['output']),
                  descriptor(ad, ass['output']))
            bv = module._accessor(bd, bc, bs['output'])
            av = module._accessor(ad, ac, ass['output'])
            if si in used:
                static_samples(prefix + '.baselineRotation', bv)
                static_samples(prefix + '.candidateRotation', av)
                outputs[si] = (bv, av)
            else:
                equal(prefix + '.unusedSamplerOutput', bv, av)
        changes = []
        seen = set()
        for channel in aa['channels']:
            target = channel['target']
            if target['path'] != 'rotation' or target['node'] not in ad['skins'][0]['joints']:
                raise FreezeError(prefix + ': non-joint rotation or T/S channel')
            name = ad['nodes'][target['node']]['name']
            if name in seen:
                raise FreezeError(prefix + ': duplicate joint channel ' + name)
            seen.add(name)
            bv, av = outputs[channel['sampler']]
            if name == 'Root':
                for q in av:
                    equal(prefix + '.Root.identity', q, (0, 0, 0, 1))
            if bv != av:
                changes.append({'joint': name, 'beforeXYZW': bv, 'afterXYZW': av})
        changed[clip] = changes
    return {'frozenFields': 'exact decoded equality', 'changedRotations': changed}


def quaternion_product(a, b):
    x, y, z, w = a
    X, Y, Z, W = b
    return (w*X+x*W+y*Z-z*Y, w*Y-x*Z+y*W+z*X,
            w*Z+x*Y-y*X+z*W, w*W-x*X-y*Y-z*Z)


def authored_check(module, path, authored=None):
    """Detect output alias overwrites against the independent Blender basis log.

    The 1e-6 sign-equivalent quaternion tolerance applies ONLY to authored-pose
    agreement, never frozen fields. Also report shared underlying byte spans,
    including distinct accessor IDs that alias the same storage.
    """
    doc, chunks = module._read_glb(path)
    accessors, spans = {}, {}
    compared, max_error = 0, 0.0
    for animation in doc['animations']:
        clip = animation['name']
        for channel in animation['channels']:
            node = doc['nodes'][channel['target']['node']]
            joint = node['name']
            index = animation['samplers'][channel['sampler']]['output']
            label = clip + '/' + joint
            accessors.setdefault(index, []).append(label)
            accessor = doc['accessors'][index]
            view = doc['bufferViews'][accessor['bufferView']]
            span = (view.get('buffer', 0),
                    view.get('byteOffset', 0)+accessor.get('byteOffset', 0),
                    view.get('byteStride', 16), accessor['count'])
            spans.setdefault(span, []).append(label)
            if authored is None:
                continue
            w, x, y, z = authored[clip][joint]
            expected = quaternion_product(node.get('rotation', [0, 0, 0, 1]), (x, y, z, w))
            for actual in module._accessor(doc, chunks, index):
                error = min(max(abs(a-b) for a, b in zip(actual, expected)),
                            max(abs(a+b) for a, b in zip(actual, expected)))
                if not math.isfinite(error) or error > 1e-6:
                    raise FreezeError(f'{path.name}.{label}: authored quaternion mismatch '
                                      f'error={error}; expectedXYZW={expected}; actualXYZW={actual}; '
                                      f'outputAccessor={index}; possible alias overwrite')
                max_error = max(max_error, error)
                compared += 1
    result = {
        'sharedUsedOutputAccessors': [{'accessor': i, 'channels': labels}
                                     for i, labels in accessors.items() if len(labels) > 1],
        'sharedUsedOutputStorage': [{'bufferOffsetStrideCount': span, 'channels': labels}
                                   for span, labels in spans.items() if len(labels) > 1]}
    if authored is not None:
        expected_channels = {clip+'/'+joint for clip, joints in authored.items() for joint in joints}
        actual_channels = {label for labels in accessors.values() for label in labels}
        equal(path.name + '.authoredChannelSet', expected_channels, actual_channels)
        result['authoredAgreement'] = {'pass': True, 'samplesChecked': compared,
                                       'maxSignEquivalentComponentError': max_error}
    return result


def check(baseline, candidate, authored_build=None):
    module = load_decoder(baseline)
    # Existing immutable005 checks retain strict31 names/roles, actual parents,
    # rest inverse binds, Trest-only/rotation-only channels and unit quaternion rules.
    module.validate_pair(baseline / 'high.glb', baseline / 'low.glb')
    module.validate_pair(candidate / 'high.glb', candidate / 'low.glb')
    authored = None
    if authored_build is not None:
        authored = json.loads(authored_build.read_text())['basisQuaternionWXYZ']
    lods = {}
    for lod in ('high', 'low'):
        row = compare_lod(module, baseline, candidate, lod)
        row['baselineOutputAliases'] = authored_check(module, baseline / (lod + '.glb'))
        row['candidateOutputAliases'] = authored_check(module, candidate / (lod + '.glb'), authored)
        lods[lod] = row
    return {'pass': True, 'baseline': str(baseline), 'candidate': str(candidate), 'lods': lods}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline005', type=Path)
    parser.add_argument('candidate006', type=Path)
    parser.add_argument('--authored-build', type=Path,
                        help='Independent006 build.json basisQuaternionWXYZ agreement check')
    args = parser.parse_args()
    try:
        result = check(args.baseline005.resolve(), args.candidate006.resolve(), args.authored_build)
    except (ValueError, KeyError, IndexError, OSError, StopIteration, TypeError) as exc:
        print(json.dumps({'pass': False, 'error': str(exc)}, indent=2))
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
