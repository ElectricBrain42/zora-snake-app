#!/usr/bin/env python3
"""Build index.html: one self-contained file from src/ (needs only Python 3)."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
text = lambda name: (src / name).read_text(encoding='utf-8')
images = {p.stem: 'data:image/webp;base64,' + base64.b64encode(p.read_bytes()).decode()
          for p in sorted((src / 'assets').glob('*.webp'))}
script = '\n'.join(['const IMAGES=' + json.dumps(images) + ';', text('music.js'), text('levels.js'), text('game.js')])
(root / 'index.html').write_text(
    text('head.html') + '<style>\n' + text('style.css') + '</style>\n</head>\n<body>\n' + text('body.html')
    + '<script>\n' + script + '</script>\n</body>\n</html>\n', encoding='utf-8')
print('index.html', (root / 'index.html').stat().st_size // 1024, 'KB,', len(images), 'images')
