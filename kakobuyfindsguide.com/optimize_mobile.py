"""Keep the lead product image inside its assigned mobile grid column."""
from pathlib import Path

root = Path(__file__).resolve().parent / 'dist'
style = root / 'style.css'
style.write_text(style.read_text() + '''
/* The media item's intrinsic square must not overlap the adjacent copy. */
.discover-lead-media{min-width:0;width:100%;max-width:100%}
@media(max-width:600px){
 .discover-lead-media{aspect-ratio:auto;min-height:0}
 .discover-lead-media img{min-width:0;width:100%;max-width:100%;object-fit:contain}
}
''')
for page in root.rglob('*.html'):
    html = page.read_text()
    import re
    html = re.sub(r'href="/style\.css(?:\?[^"<>]*)?"', 'href="/style.css?v=20261229-lead"', html)
    page.write_text(html)
print('Lead product card stays within its mobile grid column')
