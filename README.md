# analyze_txt.js — usage

- File: `Random1/analyze_txt.js`
- Sample: `Random1/example.txt`

Prerequisite: Node.js installed (`node -v`).

Run from the workspace root:

```powershell
node Random1/analyze_txt.js Random1/example.txt
```

Expected output (example):

```
File: E:\MyProjects\Web\JS Learning\Playground\Random1\example.txt
Total words: 34

Top 10 words:
1. hello — 3
2. world — 3
3. testing — 2
4. the — 2
5. this — 1
6. is — 1
7. a — 1
8. sample — 1
9. text — 1
10. file — 1
```

Notes:

- The analyzer lowercases text and treats contractions (e.g., don't) correctly.
- Only English words are supported; non-letter characters are ignored.

Electron UI (drag & drop)

1. Change directory to the app folder and install deps:

```powershell
cd Random1
npm install
```

2. Start the app (a window will open). Drag a `.txt` file into the drop area.

```powershell
npm start
```

3. Reports are written into `Random1/reports` with names like:
`analysis_2026-06-13T12-00-00-000Z_filename.txt` and `summary_...`.

Double-click launcher (no terminal)

- After `npm install`, a user can start the app by double-clicking `Random1/run-app.bat`.
- If you prefer a real installer (single EXE), run `npm run dist` but note building an installer may require additional tools or admin rights on Windows.

Web version (recommended)

I converted the app into a static web app under `Random1/web`. It works in the browser and can run offline (PWA/service worker). Features:
- Drag & drop a `.txt` file to analyze.
- Download a full `analysis_... .txt` report and a `summary_... .txt` file.
- Optional: in Chromium-based browsers you can "Save Report To Folder" using the File System Access API.

How to run locally (recommended):

```powershell
# from workspace root
cd Random1/web
npx serve .    # or: npx http-server .
# open the shown URL (usually http://localhost:5000)
```

Or open `Random1/web/index.html` directly in the browser (works for reading files and downloading reports, but service worker offline caching requires serving over HTTP/HTTPS).

Deployment: upload the `Random1/web` folder to any static host (GitHub Pages, Netlify) to make it available online.


