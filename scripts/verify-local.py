"""Offline QA of an installed checkout. No deployments or external accounts."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys

root = Path(__file__).resolve().parents[1]

def run(*args):
    print('▶', *args, flush=True)
    subprocess.run(args, cwd=root, check=True)

def backup_test():
    with TemporaryDirectory() as tmp:
        archive = Path(tmp) / 'lessons.zip'
        restored = Path(tmp) / 'restore'
        run(sys.executable, 'scripts/content-backup.py', archive)
        run(sys.executable, 'scripts/content-backup.py', archive, '--restore-to', restored)
        files = [*root.glob('src/data/*.ts'), *root.glob('server/content/*.ts'), *(root / f for f in (
            'firestore.rules', 'storage.rules', 'supabase-schema.sql', 'firestore.indexes.json'))]
        for source in files:
            if source.read_bytes() != (restored/source.relative_to(root)).read_bytes():
                raise ValueError(f'Restore mismatch: {source.name}')
        print('Verified', len(files), 'files')

if __name__ == '__main__':
    run('npm','run','lint')
    run('npm','test')
    run('node','--import','tsx','scripts/audit-quizzes.mjs')
    backup_test()
    run('npm','run','build')
    run(sys.executable,'scripts/pilot-smoke.py')
    print('Local QA passed. External integrations and medical review remain separate.')
