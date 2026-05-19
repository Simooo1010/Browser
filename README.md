# Browser

A lightweight single-page browser app implemented with vanilla HTML/CSS/JS.

## Features
- Multi-tab browsing
- Address bar with URL/search parsing
- Back/forward navigation per tab
- Reload + home
- Persistent bookmarks
- Persistent local history

## Run
From this directory:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Notes
Because browsers enforce cross-origin protections, some embedded sites may block being loaded in iframes. This is expected behavior.
