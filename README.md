# Hanzi Reader · 汉字中学

A cute, campus-themed website for learning to read and write simplified Mandarin.

- **Library:** public-domain stories, Tang poems, the Analects, the Tao Te Ching and Lu Xun excerpts, with pinyin above every character, English under every line, and sound for every character.
- **Watch shows with the add-on:** there's no Films tab. Videos play best on the sites that host them, so a page linked from Home (`#films`) has the Chrome extension download, suggested videos, and a player for your own video file with .srt/.vtt subtitles. The classic 1922–1937 film pages still exist for old links but aren't listed or recommended.
- **Notebook:** an exercise book that collects every character you read, with where you saw it. Decorate the cover with stickers.
- **Quizzes:** every story and film ends with an auto-graded quiz. A character is mastered after two correct quizzes in a row.
- **Campus shop:** spend coins earned by studying on stickers (placeholder art for now).

Everything is in one file, `index.html`. Progress is saved in the browser. The honor board (leaderboard) and account sync only work on the Claude-hosted version.

## Dictionary

Tapping any character shows its English meanings and the words it forms in that sentence, on the site and in the extension. The definitions come from [CC-CEDICT](https://cc-cedict.org/wiki/) (CC BY-SA 4.0), split into small files in `dict/` that load as needed; see `dict/README.md`. Built with `tools/makedict.py`.

## Classic novels

`books/` holds full public-domain novels split into one JSON file per chapter, which the site loads only when a chapter is opened. They're built with `tools/makebook.py` from a plain-text edition: it removes the e-book header and footer, splits the chapters, rejoins wrapped lines into paragraphs and converts traditional characters to simplified using the dictionaries from [OpenCC](https://github.com/BYVoid/OpenCC) (Apache License 2.0).

- 西游记 Journey to the West: 100 chapters

## Suggested videos

List YouTube videos in `videos/videos.json` and they appear on the add-on page with a button to watch them on YouTube, where the Chrome extension adds interactive subtitles. The site never stores anyone's subtitles. See [`videos/README.md`](videos/README.md).

## Chrome extension (YouTube, Netflix, iQIYI, Viki)

The `extension` folder is a Chrome extension that adds a Hanzi Reader panel to videos with Chinese subtitles on YouTube (under the player) and Netflix, iQIYI and Viki (floating in the corner): tap-to-hear characters with pinyin, English, auto-pause, line replay and a transcript. As soon as a video's subtitles load, the panel shows its level and how many of its characters you already know, and at the end it gives a graded quiz. Characters, videos and quiz results are passed to the notebook the next time you open the site, and each video shows up on the add-on page with its transcript.

To install: download `hanzi-reader-extension.zip` from the site's add-on page (Home → Get the add-on) (or this repo) and unzip it, open `chrome://extensions`, switch on **Developer mode**, click **Load unpacked**, and choose the `extension` folder. It works in desktop Chrome, Edge and Brave.

Pinyin data in `extension/pinyin-data.js` comes from [mozillazg/pinyin-data](https://github.com/mozillazg/pinyin-data) (MIT License).

## Publishing with GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**. The site will be at `https://ciizuu.github.io/gaoxingchineseschool/`.

## Voxel art

The desk, library and the book stack on the home page are drawn in voxels by `voxrt.js`. Each comes from an Asset Studio project file in `art/`:

- `art/desk.json`: the Desk page. Every desk item, plus the Wall and Desk.
- `art/library.json`: the bookcase. Book is one spine (its top and bottom 6 rows and 2 columns each side stay fixed; the middle stretches to fit). Flat book, Shelf board, Back panel, Case wood and Plaque work the same way. Flat book also makes the stack of books on the home page.
- `art/chalkboard.json` and `art/school.json` are not shown on the site at the moment (kept for later). `art/chalkboard.json`: the board. The outer 4 blocks at the top and sides and the bottom 8 rows (frame and ledge) are kept as drawn; the middle repeats to fit the text. Chalk sits on the ledge.
- `art/school.json`: the school scene. The whole Free scene is used as you arrange it, from the saved camera angle, centred on the school. The site sets the zoom so its blocks match the rest of the art, and keeps the school to the right of the board.

To change any of them, open the file in Asset Studio (Open in the top bar), edit, press Save and replace the file in `art/` with the same name. Keep each model's name as it is: the site finds models by name. After changing anything in `art/` or `voxrt.js`, raise `ART_V` in index.html (and the `?v=` on the voxrt.js script tag for voxrt.js) so browsers don't keep showing the old version. Colours 0 and 1 of the books, the first two wall colours and the first four desk colours are swapped for the shelf, wall and wood colours the site picks.
