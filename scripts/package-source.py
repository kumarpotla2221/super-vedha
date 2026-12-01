from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, hashlib
root = Path(__file__).resolve().parents[1]
out = root / 'output'
out.mkdir(exist_ok=True)
ignored = {'node_modules','.npm-cache','.git','.expo','.claude','dist','dist-android','artifacts','output','README.m','__pycache__'}
target = out / 'super-vedha-source.zip'
def files(directory):
    for item in directory.iterdir():
        if item.name in ignored:
            continue
        if item.is_dir():
            yield from files(item)
        elif not (item.name.startswith('.env') and item.name != '.env.example') and item.name != 'credentials.json' and item.suffix not in {'.jks','.keystore','.p12','.pem','.key','.db','.log'}:
            yield item
with ZipFile(target,'w',ZIP_DEFLATED) as archive:
    count = 0
    for file in files(root):
        archive.write(file, 'super-vedha/' + file.relative_to(root).as_posix())
        count += 1
with ZipFile(target) as archive:
    assert not any(n.endswith('/.env') or '/node_modules/' in n for n in archive.namelist())
print(json.dumps({'archive':str(target),'files':count,'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}))
