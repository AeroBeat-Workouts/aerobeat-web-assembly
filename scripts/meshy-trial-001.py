#!/usr/bin/env python3
"""One private Meshy trial: two 30-credit tasks, no paid POST retries."""
import argparse
import base64
import datetime
import hashlib
import json
import os
from pathlib import Path
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/ghosts/evidence/meshy-trial-001/service'
API = 'https://api.meshy.ai/openapi/v2'
COST = 30
OPTIONS = dict(ai_model='meshy-7.5', geometry_resolution='standard',
               topology='triangle', should_remesh=True, should_texture=True,
               texture_model='meshy-7', texture_resolution='2k', enable_pbr=True,
               target_formats=['glb'], multi_view_thumbnails=True, add_low_poly=False)


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def clean(value):
    if isinstance(value, dict):
        return {k: clean(v) for k, v in value.items()}
    if isinstance(value, list):
        return [clean(v) for v in value]
    if isinstance(value, str):
        value = value.replace(os.environ['MESHY_API_KEY'], '[credential omitted]')
        if value.startswith('data:'):
            return '[input image bytes omitted]'
        if value.startswith('https://') and '?' in value:
            return value.split('?', 1)[0] + '?[signed query omitted]'
    return value


def save(path, value):
    path.write_text(json.dumps(clean(value), indent=2) + '\n')


def api(path, payload=None):
    body = None if payload is None else json.dumps(payload).encode()
    request = urllib.request.Request(API + path, data=body, headers={
        'Authorization': 'Bearer ' + os.environ['MESHY_API_KEY'],
        'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            return json.load(response), response.headers.get('Retry-After', '5')
    except urllib.error.HTTPError as error:
        # Never dump the request, headers, embedded inputs or signed output URLs.
        detail = clean(error.read().decode(errors='replace'))
        raise RuntimeError(f'Meshy HTTP {error.code}: {detail[:1200]}') from None


def submit(name, files):
    directory = OUT / name
    directory.mkdir(parents=True, exist_ok=True)
    marker = directory / 'attempt.json'
    if marker.exists():
        raise RuntimeError(f'{name}: attempt exists; reconcile it, NEVER repeat POST')
    if not 2 <= len(files) <= 4:
        raise ValueError('Need 2–4 ordered product views, front first')
    balance, _ = api('/balance')
    if min(balance['balance'], balance['monthly_credits']) < COST:
        raise RuntimeError('Insufficient included monthly credits; no paid request sent')
    metadata, urls = [], []
    for filename in files:
        p = Path(filename).resolve()
        p.relative_to(ROOT / 'design/ghosts/evidence/meshy-trial-001/inputs')
        data = p.read_bytes()
        if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data) > 20_000_000:
            raise ValueError('Expected a PNG product crop below20MB')
        metadata.append(dict(file=str(p.relative_to(ROOT)), bytes=len(data),
                             sha256=hashlib.sha256(data).hexdigest()))
        urls.append('data:image/png;base64,' + base64.b64encode(data).decode())
    options = {**OPTIONS, 'target_polycount': 1500 if name == 'saber' else 2000}
    record = dict(at=now(), name=name, expectedCredits=COST, monthlyOnly=True,
                  balanceBefore=balance, options=options, images=metadata,
                  status='POST_ATTEMPT_STARTED_NO_AUTOMATIC_RETRY')
    with marker.open('x') as stream:
        json.dump(record, stream, indent=2)
        stream.write('\n')
    task, _ = api('/multi-image-to-3d', {**options, 'image_urls': urls})
    if not isinstance(task.get('id'), str):
        raise RuntimeError('Unexpected receipt; reconcile account tasks before any POST')
    save(directory / 'receipt.json', task)
    record.update(taskId=task['id'], receiptAt=now(), status='RECEIVED')
    save(marker, record)
    after, _ = api('/balance')
    save(directory / 'balance-after-submit.json', {'at': now(), **after})
    print(json.dumps(dict(name=name, id=task['id'], status=task['status'],
                          expectedCredits=COST, monthlyCredits=after['monthly_credits'])), flush=True)


def download(url, destination):
    if destination.exists():
        return
    if urllib.parse.urlsplit(url).scheme != 'https':
        raise RuntimeError('Expected an HTTPS Meshy output URL')
    partial = destination.with_suffix(destination.suffix + '.part')
    if partial.exists():
        partial.unlink()  # Only this task's incomplete download.
    # Signed download URL is the capability: do NOT forward the API credential.
    with urllib.request.urlopen(url, timeout=90) as response, partial.open('xb') as stream:
        while block := response.read(1024 * 1024):
            stream.write(block)
    partial.replace(destination)


def watch(names):
    pending = set(names)
    deadline = time.monotonic() + 1800
    while pending:
        if time.monotonic() > deadline:
            raise RuntimeError('30-minute observation ended; task IDs retained, no new POST')
        delay = 30
        for name in sorted(pending):
            directory = OUT / name
            receipt = json.loads((directory / 'receipt.json').read_text())
            task, retry = api('/tasks/' + receipt['id'])
            delay = max(delay, int(retry))
            save(directory / 'task.json', task)
            print(json.dumps({k: task.get(k) for k in
                              ['id', 'status', 'progress', 'consumed_credits']}), flush=True)
            if task['status'] == 'FAILED':
                raise RuntimeError('Service task failed; see sanitized task.json, no paid retry')
            if task['status'] == 'SUCCEEDED':
                download(task['output']['model_urls']['glb'], directory / 'model.glb')
                for view, url in (task['output'].get('thumbnail_urls') or {}).items():
                    if view not in {'front', 'right', 'back', 'left'}:
                        raise RuntimeError('Unexpected thumbnail view name')
                    if url:
                        download(url, directory / f'preview-{view}.png')
                charged = task.get('consumed_credits')
                if charged is None:
                    continue  # Documented null: query the same task again, no new POST.
                if charged > COST:
                    raise RuntimeError('Unexpected credit cost; stop before further paid actions')
                balance, _ = api('/balance')
                save(directory / 'balance-after-completion.json', {'at': now(), **balance})
                pending.remove(name)
        if pending:
            time.sleep(delay)  # Official task polling; no paid retries.


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['submit', 'watch'])
    parser.add_argument('names', nargs='+')
    args = parser.parse_args()
    if not os.environ.get('MESHY_API_KEY'):
        parser.error('MESHY_API_KEY missing from environment')
    if args.action == 'submit':
        if args.names[0] not in {'saber', 'glove'}:
            parser.error('Only the two approved equipment names are allowed')
        submit(args.names[0], args.names[1:])
    else:
        if not set(args.names) <= {'saber', 'glove'}:
            parser.error('Only approved equipment tasks may be observed')
        watch(args.names)
