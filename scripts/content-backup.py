"""Archive only versioned lesson sources and schema files. Never connect to a service."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parents[1]
schemas = {'firestore.rules', 'storage.rules', 'supabase-schema.sql'}
optional = {'firestore.indexes.json'}
lessons = (Path('src/data'), Path('server/content'))
def allowed(name):
    p = Path(name)
    return name in schemas or name in optional or (p.parent in lessons and p.suffix == '.ts' and name == p.as_posix())

def digest(blob):
    return hashlib.sha256(blob).hexdigest()

def backup(path):
    names = sorted(schemas | optional | {p.relative_to(root).as_posix() for d in lessons for p in (root/d).glob('*.ts')})
    manifest = {}
    with zipfile.ZipFile(path, 'x', zipfile.ZIP_DEFLATED) as archive:
        for name in names:
            source = root / name
            if source.resolve() != source or not allowed(name):
                raise ValueError(name)
            data = source.read_bytes()
            archive.writestr(name, data)
            manifest[name] = digest(data)
        archive.writestr('manifest.json', json.dumps(manifest, sort_keys=True))
    print(len(names), 'files archived')

def restore(path, dest):
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)) or sum(f.file_size for f in archive.infolist()) > 64 * 1024**2:
            raise ValueError('Unexpected size or duplicate paths')
        hashes = json.loads(archive.read('manifest.json'))
        if not schemas.issubset(hashes) or set(names) != set(hashes) | {'manifest.json'}:
            raise ValueError('Incomplete archive')
        for name, checksum in hashes.items():
            if not allowed(name) or digest(archive.read(name)) != checksum:
                raise ValueError(name)
        dest.mkdir(exist_ok=False)
        for name in hashes:
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open('xb') as output:
                output.write(archive.read(name))
        print(len(hashes), 'files verified and restored')

args = argparse.ArgumentParser()
args.add_argument('archive', type=Path)
args.add_argument('--restore-to', type=Path)
opts = args.parse_args()
if opts.restore_to:
    restore(opts.archive, opts.restore_to)
else:
    backup(opts.archive)
