# Infinite Mage Archive

A static private reader built around the 1,277 locally prepared **Infinite Mage Asura-Normalized** chapter files. It takes inspiration from ORV-Reader's reader-first information architecture, while using an original Spirit Zone / arcane-academy visual system.

## Generate local content

Run this from the website directory in PowerShell:

```powershell
& .\scripts\build-content.ps1 -ProjectRoot 'D:\Curated Projects\Infinite Mage\InfinityMageNovel-main\InfinityMageNovel-main' -SiteRoot (Get-Location).Path
```

Serve the folder with any static web server, such as VS Code Live Server or `python -m http.server`. Opening `index.html` directly will not load chapter files in most browsers because of local fetch restrictions.

The script copies the 1,277 normalized chapter files into `content/chapters/` and generates `content/chapters.json`. It will not overwrite an existing generated-content folder.
