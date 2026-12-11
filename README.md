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

## The desk

The Desk page is drawn in voxels by `voxrt.js`. The models come from `desk/hanzi-desk.json`, an Asset Studio project file. To change how the desk items look, open that file in Asset Studio (Export > Project file > Open project file), edit the models, save the project file and replace `desk/hanzi-desk.json`. Keep each model's name the same as the item's name in the shop (Desk lamp, Study plant, Notebook and so on): that is how the site finds it. The scene in the project sets where things go on a new desk. The assets named Wall and Desk are the room itself: edit them like any other model. Their first two colours (the wall stripes) and first four (the desk wood) are swapped for the colours people pick in the shop.
