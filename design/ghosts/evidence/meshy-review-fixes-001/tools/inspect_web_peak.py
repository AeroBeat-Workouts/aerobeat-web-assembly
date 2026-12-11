"""READ ONLY scene inspection; run by exec(compile(source, path, 'exec'), globals()).
Requires only BODIES, HAND_FITS and optionally PRE_RING_BODIES for analytical
pre-fairing reconstruction. Never changes datablocks, shape values or scene.
Writes only R/out/v46kl/web-peak-localization.json (R has a fixed fallback).
All geometry measurements are world-space. IDs are CURRENT mesh vertex IDs.
Peak candidates are XY projection envelopes, not an occlusion-certified contour.
"""

def inspect_web_peak(bodies, fits, originals=None, output_root=None):
    import json
    import heapq
    from pathlib import Path
    from math import sin, cos, radians
    from mathutils import Vector, Matrix
    from mathutils.bvhtree import BVHTree
    from mathutils.kdtree import KDTree

    def blend(a, b, value):
        t = max(0., min(1., (value-a)/(b-a)))
        return t*t*(3.-2.*t)

    def distances(adj, points, seeds, allowed):
        ds = {i: 0. for i in seeds}
        queue = [(0., i) for i in seeds]
        heapq.heapify(queue)
        while queue:
            dist, i = heapq.heappop(queue)
            if dist > ds[i]:
                continue
            for j in sorted(adj[i]):
                if j not in allowed:
                    continue
                nd = dist+(points[i]-points[j]).length
                if nd < ds.get(j, float('inf')):
                    ds[j] = nd
                    heapq.heappush(queue, (nd, j))
        return ds

    report = {'schema': 'web-peak-localization-1', 'coordinateSpace': 'world',
              'notes': ['Basis is read from CURRENT shape keys, never BASE_WORLD.',
                        'XY envelope candidates can include back-facing vertices.',
                        'preFairing is analytical reconstruction, not a saved pass5 mesh.',
                        'Replay mismatch makes preFairing causal attribution uncertain.',
                        'No scene/mesh/shape-value mutation.'], 'bodies': {}}
    for sex in ('male', 'female'):
        m = bodies[sex]['mesh']
        blocks = m.data.shape_keys.key_blocks
        rest = [m.matrix_world @ v.co for v in blocks['Basis'].data]
        posed_all = {kind: [m.matrix_world @ v.co for v in blocks[kind].data]
                      for kind in ('grip', 'fist')}
        bykey, canonical, members, ids = {}, [], [], []
        for vi, p in enumerate(rest):
            key = tuple(round(v, 6) for v in p)
            if key not in bykey:
                bykey[key] = len(canonical)
                canonical.append(p.copy())
                members.append([])
            ci = bykey[key]
            ids.append(ci)
            members[ci].append(vi)
        adj = [set() for _ in canonical]
        vedges = [[] for _ in rest]
        vfaces = [[] for _ in rest]
        edge_ids = [tuple(e.vertices) for e in m.data.edges]
        for ei, (a, b) in enumerate(edge_ids):
            vedges[a].append(ei)
            vedges[b].append(ei)
            ca, cb = ids[a], ids[b]
            if ca != cb:
                adj[ca].add(cb)
                adj[cb].add(ca)
        for face in m.data.polygons:
            for vi in face.vertices:
                vfaces[vi].append(face.index)
        bvh = None
        if originals is not None and sex in originals:
            old = originals[sex]['mesh']
            src = (old.data.shape_keys.key_blocks['Basis'].data
                   if old.data.shape_keys else old.data.vertices)
            oldrest = [old.matrix_world @ v.co for v in src]
            bvh = BVHTree.FromPolygons(oldrest, [list(f.vertices) for f in old.data.polygons],
                                      all_triangles=True)
        kd = KDTree(len(rest))
        for vi, p in enumerate(rest):
            kd.insert(p, vi)
        kd.balance()
        near_pairs = [(a, b, dist) for a, p in enumerate(rest)
                      for _, b, dist in kd.find_range(p, 1e-5) if b > a]
        body = {'mesh': m.name, 'vertices': len(rest),
                'triangles': sum(len(f.vertices)-2 for f in m.data.polygons),
                'shapeValuesReadOnly': {k.name: k.value for k in blocks},
                'canonicalGroups': len(canonical), 'nearRestTolerance': 1e-5,
                'nearRestPairs': len(near_pairs), 'hands': {}}
        report['bodies'][sex] = body
        for side in ('Right', 'Left'):
            fit = fits[sex][side]
            w = Vector(fit['joint'])
            sgn = 1 if w.x > 0 else -1
            outx = lambda p: sgn*(p.x-w.x)
            allowed = {i for i, p in enumerate(canonical)
                       if outx(p) > .025 and abs(p.z-w.z) < .23}
            distal = {i for i in allowed if outx(canonical[i]) > .17}
            groups = []
            while distal:
                seed = min(distal)
                distal.remove(seed)
                stack, group = [seed], {seed}
                while stack:
                    for j in sorted(adj[stack.pop()]):
                        if j in distal:
                            distal.remove(j)
                            stack.append(j)
                            group.add(j)
                groups.append(group)
            if len(groups) < 2:
                body['hands'][side] = {'error': 'Cannot reconstruct >=2 distal seed groups'}
                continue
            thumb = max(groups, key=lambda g: sum(canonical[i].y for i in g)/len(g))
            fingers = set.union(*(g for g in groups if g is not thumb))
            dt = distances(adj, canonical, thumb, allowed)
            df = distances(adj, canonical, fingers, allowed)
            ty = min(canonical[i].y for i in thumb)
            fy = max(canonical[i].y for i in fingers)
            mask = {i: blend(-.025, .025, df.get(i, 1e9)-dt.get(i, 1e9))
                    * blend(.085, .15, outx(canonical[i]))
                    * blend(fy-.005, ty+.005, canonical[i].y) for i in allowed}
            for i in fingers:
                mask[i] = 0.
            fair = {i: blend(.065, .10, outx(canonical[i]))
                    * (1-blend(.14, .17, outx(canonical[i])))
                    * blend(fy-.02, ty, canonical[i].y)
                    for i in allowed if .065 < outx(canonical[i]) < .17 and i not in fingers}
            section = [p for p in canonical if abs(outx(p)-.12) < 2e-5
                       and p.y > (ty+fy)*.5-.012 and abs(p.z-w.z) < .18]
            pivot = None
            if section:
                pivot = Vector([(min(p[k] for p in section)+max(p[k] for p in section))*.5
                                for k in range(3)])
                pivot.x *= sgn

            def center_z(x, y, fallback):
                for dy in (0., .001, -.001):
                    top = bvh.ray_cast(Vector((x, y+dy, w.z+.3)), Vector((0, 0, -1)), .6)[0]
                    bottom = bvh.ray_cast(Vector((x, y+dy, w.z-.3)), Vector((0, 0, 1)), .6)[0]
                    if top is not None and bottom is not None:
                        return (top.z+bottom.z)*.5
                return fallback

            handids = {vi for vi, p in enumerate(rest) if .025 < outx(p) < .6
                       and abs(p.z-w.z) < .23}
            hand = {'wrist': list(w), 'seedComponents': [len(g) for g in groups],
                    'thumbSeeds': len(thumb), 'fingerSeeds': len(fingers),
                    'fingerMaxY': fy, 'thumbMinY': ty,
                    'rootSectionCount': len(section),
                    'pivotMirroredX': list(pivot) if pivot is not None else None,
                    'fairingMemberGroups': len(fair), 'morphs': {}}
            body['hands'][side] = hand
            for kind, posed in posed_all.items():
                pre, replay = None, None
                if bvh is not None and pivot is not None:
                    r = fit['radius']*(1. if kind == 'grip' else .88)
                    rot = (Matrix.Rotation(radians(35 if kind == 'grip' else 48), 3, 'Y')
                           @ Matrix.Rotation(radians(-45 if kind == 'grip' else -65), 3, 'Z'))
                    pre = [p.copy() for p in rest]
                    for vi, p in enumerate(rest):
                        ci = ids[vi]
                        if ci not in allowed:
                            continue
                        fp = p.copy()
                        u = sgn*p.x-fit['hinge']
                        if u > 0:
                            root = center_z(sgn*fit['hinge'], p.y, fit['z'])
                            mid = center_z(p.x, p.y, root)
                            dz = p.z-mid
                            fp.x = sgn*(fit['hinge']+(r+dz)*sin(u/r))
                            fp.z = root-r+(r+dz)*cos(u/r)
                        opposed = pivot+rot@(Vector((sgn*p.x, p.y, p.z))-pivot)
                        opposed.x *= sgn
                        pre[vi] = fp.lerp(opposed, mask[ci])
                    # Reproduce pass7's canonical last-wins initial q, on Python copies only.
                    q = {ids[vi]: p.copy() for vi, p in enumerate(pre)}
                    for _ in range(4):
                        for strength in (.5, -.53):
                            changes = {i: q[i]+strength*weight*(
                                sum((q[j] for j in adj[i]), Vector())/len(adj[i])-q[i])
                                for i, weight in fair.items() if adj[i]}
                            q.update(changes)
                    replay = [q[ids[vi]].copy() if ids[vi] in fair else p.copy()
                              for vi, p in enumerate(pre)]

                def vertex(vi):
                    ci, p = ids[vi], rest[vi]
                    rec = {'id': vi, 'canonical': ci, 'canonicalMembers': members[ci],
                           'rest': list(p), 'posed': list(posed[vi]),
                           'restOutX': outx(p), 'posedOutX': outx(posed[vi]),
                           'allowed': ci in allowed,
                           'seed': 'thumb' if ci in thumb else 'finger' if ci in fingers else 'transition',
                           'thumbWeight': mask.get(ci, 0.),
                           'thumbYGate': blend(fy-.005, ty+.005, p.y),
                           'fairingMember': ci in fair, 'fairingWeight': fair.get(ci, 0.),
                           'distanceToThumb': dt.get(ci), 'distanceToFingers': df.get(ci),
                           'adjacentEdgeIDs': vedges[vi], 'adjacentFaceIDs': vfaces[vi]}
                    if pre is not None:
                        rec.update(preFairing=list(pre[vi]),
                                   currentMinusPreFairing=(posed[vi]-pre[vi]).length,
                                   replayResidual=(posed[vi]-replay[vi]).length)
                    return rec

                def edge(ei):
                    a, b = edge_ids[ei]
                    before, after = (rest[a]-rest[b]).length, (posed[a]-posed[b]).length
                    rec = {'id': ei, 'ids': [a, b], 'restLength': before,
                           'posedLength': after, 'extraLength': after-before,
                           'ratio': after/before if before > 1e-7 else None,
                           'sameCanonical': ids[a] == ids[b],
                           'endpoints': [vertex(a), vertex(b)]}
                    if pre is not None:
                        prelen = (pre[a]-pre[b]).length
                        rec.update(preFairingLength=prelen,
                                   preFairingRatio=prelen/before if before > 1e-7 else None,
                                   fairingAddedLength=after-prelen)
                    return rec

                # The actual palm camera looks from -Z. Highest Y over XY bins
                # exposes the thumb-side outer ridge without guessing rest support.
                candidates = sorted(handids, key=lambda vi: posed[vi].y, reverse=True)[:8]
                bins = []
                for n in range(12):
                    lo, hi = .08+n*.01, .09+n*.01
                    pool = [vi for vi in handids if lo <= outx(posed[vi]) < hi]
                    winners = sorted(pool, key=lambda vi: posed[vi].y, reverse=True)[:2]
                    bins.append({'posedOutX': [lo, hi], 'vertexIDs': winners})
                    candidates.extend(winners)
                candidates = list(dict.fromkeys(candidates))
                he = [ei for ei, (a, b) in enumerate(edge_ids) if a in handids and b in handids]
                absolute = sorted(he, key=lambda ei: (posed[edge_ids[ei][0]]-posed[edge_ids[ei][1]]).length
                                  -(rest[edge_ids[ei][0]]-rest[edge_ids[ei][1]]).length, reverse=True)[:8]
                valid = [ei for ei in he if (rest[edge_ids[ei][0]]-rest[edge_ids[ei][1]]).length > 1e-7]
                ratio = sorted(valid, key=lambda ei: (posed[edge_ids[ei][0]]-posed[edge_ids[ei][1]]).length
                               /(rest[edge_ids[ei][0]]-rest[edge_ids[ei][1]]).length, reverse=True)[:8]
                pairs = [(a, b, dist, (posed[a]-posed[b]).length) for a, b, dist in near_pairs
                         if a in handids or b in handids]
                pairs.sort(key=lambda p: p[3], reverse=True)
                selected = set(candidates)
                for ei in absolute+ratio:
                    selected.update(edge_ids[ei])
                localfaces = sorted({fi for vi in selected for fi in vfaces[vi]})
                result = {'highestYVertexIDs': candidates[:8], 'envelopeBins': bins,
                          'peakCandidates': [vertex(vi) for vi in candidates],
                          'greatestAbsoluteStretch': [edge(ei) for ei in absolute],
                          'greatestRatioStretch': [edge(ei) for ei in ratio],
                          'nearRestPairsSeparatingOver1mm': sum(p[3] > .001 for p in pairs),
                          'largestNearRestSeparations': [dict(ids=[a, b], restDistance=d,
                               posedDistance=pd, endpoints=[vertex(a), vertex(b)])
                               for a, b, d, pd in pairs[:8]],
                          'adjoiningFaces': [{'id': fi, 'vertices': list(m.data.polygons[fi].vertices)}
                                             for fi in localfaces],
                          'adjoiningEdges': [{'id': ei, 'vertices': list(edge_ids[ei])}
                                            for ei in sorted({ei for vi in selected for ei in vedges[vi]})]}
                if replay is not None:
                    residuals = [(posed[vi]-replay[vi]).length for vi in handids]
                    result['analyticalReplayMaxResidual'] = max(residuals, default=0.)
                    result['analyticalReplayTrustedWithin1eMinus5'] = max(residuals, default=0.) < 1e-5
                hand['morphs'][kind] = result
    root = Path(output_root) if output_root is not None else Path('/home/derrick/aerobeat-solo-equipment-001')
    destination = root/'out'/'v46kl'/'web-peak-localization.json'
    # The existing persistent output directory must already exist; no extra files.
    destination.write_text(json.dumps(report, indent=2, allow_nan=False)+'\n')
    summary = {sex: {side: {kind: {
        'peak': value['peakCandidates'][0] if value['peakCandidates'] else None,
        'largestRatio': value['greatestRatioStretch'][0] if value['greatestRatioStretch'] else None,
        'largestAbsolute': value['greatestAbsoluteStretch'][0] if value['greatestAbsoluteStretch'] else None,
        'separatedNearPairs': value['nearRestPairsSeparatingOver1mm'],
        'replayMaxResidual': value.get('analyticalReplayMaxResidual')}
        for kind, value in hand.get('morphs', {}).items()}
        for side, hand in body['hands'].items()} for sex, body in report['bodies'].items()}
    print(json.dumps({'output': str(destination), 'summary': summary}, indent=2, allow_nan=False))
    return report


# No dependency on prior scripts' mask/q/keys/rest/adjacency or overwritten imports.
inspect_web_peak(BODIES, HAND_FITS, globals().get('PRE_RING_BODIES'), globals().get('R'))
