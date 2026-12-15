from pathlib import Path
import requests

for j, number in enumerate([847351, 847350]):
    src = Path(f'assets/raw/audio/{number}.mp3')
    if not src.exists():
        result = requests.get(f'https://cdn.freesound.org/previews/847/{number}_18549149-hq.mp3', timeout=20)
        result.raise_for_status()
        assert result.headers['content-type'].startswith('audio/')
        src.parent.mkdir(parents=True, exist_ok=True)
        src.write_bytes(result.content)
    dest = Path(f'public/generated/audio/coins{j}.mp3')
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(src.read_bytes())
