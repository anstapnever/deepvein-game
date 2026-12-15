"""Check and package the public Deepvein build for static hosting."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
root = Path(__file__).resolve().parents[1]
build = root / 'dist'
out = root / 'deliverables' / 'playtest' / 'Deepvein.zip'
out.parent.mkdir(parents=True,exist_ok=True)
files = {}
for p in sorted(build.rglob('*')):
    if p.is_dir():
        continue
    relative = p.relative_to(build)
    if not p.resolve().is_relative_to(build) or p.is_symlink():
        raise ValueError(relative)
    if relative.parts[0] not in {'assets','generated','index.html','gallery.webp'} or p.suffix not in {'.js','.json','.wasm','.css','.ktx2','.mp3','.webp','.html','.glb','.gz','.jpg','.svg'}:
        raise ValueError(relative)
    if p.suffix in {'.jpg','.svg'} and relative.as_posix() not in {'assets/gem.svg','assets/deepvein.jpg'}:
        raise ValueError(relative)
    if p.stat().st_size>25*1024**2:
        raise ValueError('Oversize asset: '+str(relative))
    files[relative.as_posix()] = p
assert len(files)<1000
assert {'index.html','gallery.webp','assets/gem.svg','assets/deepvein.jpg','generated/character.glb','generated/audio/pain0.mp3','generated/quarry.glb'} <= set(files)
for asset in re.findall(r'(?:src|href)="/([^"]+)"',files['index.html'].read_text(encoding='utf-8')):
    assert asset in files,asset
tmp=out.with_suffix('.zip.tmp')
with ZipFile(tmp,'w',ZIP_DEFLATED,compresslevel=1) as z:
    for name,p in files.items():
        z.write(p, name)
    z.writestr('_headers','/*\n  X-Robots-Tag: noindex, nofollow\n')
with ZipFile(tmp) as z:
    assert set(z.namelist())==set(files)|{'_headers'}
    assert z.testzip() is None
    for name,p in files.items():
        assert z.read(name)==p.read_bytes(),name
tmp.replace(out)
print(len(files),'verified game files and _headers,',out.stat().st_size,'bytes',out)
