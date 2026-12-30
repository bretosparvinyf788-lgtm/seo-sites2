"""Submit the site's public sitemap URLs once, in protocol-sized batches.

Dry run by default. Use --submit --state /private/path/receipt.json to send.
The state file is private operational output and must not be committed.
"""
from pathlib import Path
import argparse
import datetime
import hashlib
import json
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

D = Path(__file__).parent / 'dist'
HOST = 'lovegobuyfindsbook.com'
ENDPOINT = 'https://api.indexnow.org/indexnow'
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--submit', action='store_true')
    parser.add_argument('--state', type=Path)
    args = parser.parse_args()
    urls = []
    for sitemap in sorted(D.glob('sitemap-*.xml')):
        urls.extend(item.find('s:loc', NS).text for item in ET.parse(sitemap).getroot())
    assert len(urls) == len(set(urls)), 'Duplicate sitemap URL'
    paths = set()
    for url in urls:
        parts = urllib.parse.urlsplit(url)
        assert parts.scheme == 'https' and parts.netloc == HOST and not parts.fragment
        paths.add(parts.path)
    for public_path in paths:
        assert (D / public_path.lstrip('/') / 'index.html').is_file(), public_path
    keys = [file for file in D.glob('*.txt') if len(file.stem) == 32 and file.read_text().strip() == file.stem]
    assert len(keys) == 1, 'Expected one public IndexNow ownership file'
    key = keys[0].stem
    batches = [urls[start:start + 8000] for start in range(0, len(urls), 8000)]
    print(json.dumps({'urls': len(urls), 'languageSitemaps': len(list(D.glob('sitemap-*.xml'))), 'batches': len(batches), 'sending': args.submit}), flush=True)
    if not args.submit:
        return
    assert args.state, '--state is required for resumable submission'
    state = json.loads(args.state.read_text()) if args.state.exists() else {'host': HOST, 'endpoint': ENDPOINT, 'batches': {}}
    assert state['host'] == HOST and state['endpoint'] == ENDPOINT
    for index, batch in enumerate(batches, 1):
        digest = hashlib.sha256('\n'.join(batch).encode()).hexdigest()
        if state['batches'].get(digest, {}).get('status') in (200, 202):
            continue
        body = json.dumps({'host': HOST, 'key': key, 'keyLocation': f'https://{HOST}/{key}.txt', 'urlList': batch}).encode()
        request = urllib.request.Request(ENDPOINT, data=body, headers={'Content-Type': 'application/json; charset=utf-8'}, method='POST')
        try:
            with urllib.request.urlopen(request, timeout=45) as response:
                status, message = response.status, response.read(2000).decode(errors='replace')
        except urllib.error.HTTPError as error:
            status, message = error.code, error.read(2000).decode(errors='replace')
        record = {'batch': index, 'urls': len(batch), 'status': status, 'time': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'response': message}
        state['batches'][digest] = record
        args.state.parent.mkdir(parents=True, exist_ok=True)
        args.state.write_text(json.dumps(state, indent=2) + '\n')
        print(json.dumps(record), flush=True)
        if status not in (200, 202):
            raise SystemExit(f'Stopped after HTTP {status}; no further batches submitted.')
        time.sleep(0.5)
    print(json.dumps({'receivedURLs': sum(row['urls'] for row in state['batches'].values() if row['status'] in (200, 202)), 'pendingKeyValidationURLs': sum(row['urls'] for row in state['batches'].values() if row['status'] == 202)}), flush=True)

if __name__ == '__main__':
    main()
