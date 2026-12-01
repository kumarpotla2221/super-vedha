from pathlib import Path
from zipfile import ZipFile
import re, json
root=Path(__file__).resolve().parents[1]
env=(root/'backend/.env').read_text()
secrets=[]
for name in ('GEMINI_API_KEY','BACKEND_ACCESS_TOKEN'):
    match=re.search(r'^'+name+r'=(.+)$',env,re.M)
    if match:
        secrets.append(match.group(1).strip().encode())
results=[]
for name in ('super-vedha-source.zip','Super-Vedha.apk'):
    file=root/'output'/name
    if not file.exists(): continue
    with ZipFile(file) as archive:
        names=archive.namelist()
        for entry in names:
            data=archive.read(entry)
            assert not any(secret and secret in data for secret in secrets), 'Private credential found in artifact'
        if name.endswith('.apk'):
            assert 'AndroidManifest.xml' in names and any(n.endswith('.dex') for n in names), 'Invalid Android package structure'
        else:
            assert not any(n.endswith('/.env') or '/node_modules/' in n for n in names)
        results.append({'artifact':name,'files':len(names),'privateCredentialsFound':False})
print(json.dumps(results))
