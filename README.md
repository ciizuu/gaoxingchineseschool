# Hanzi Reader · 汉字中学

A cute, campus-themed website for learning to read and write simplified Mandarin.

- **Library:** public-domain stories, Tang poems, the Analects, the Tao Te Ching and Lu Xun excerpts, with pinyin above every character, English under every line, and sound for every character.
- **Screening room:** an interactive subtitle player (in the style of Language Reactor) for classic 1922–1937 Shanghai films streamed from the Internet Archive, YouTube links, any .mp4 link, or a local file, with your own .srt/.vtt subtitles.
- **Notebook:** an exercise book that collects every character you read, with where you saw it. Decorate the cover with stickers.
- **Quizzes:** every story and film ends with an auto-graded quiz. A character is mastered after two correct quizzes in a row.
- **Campus shop:** spend coins earned by studying on stickers (placeholder art for now).

Everything is in one file, `index.html`. Progress is saved in the browser. The honor board (leaderboard) and account sync only work on the Claude-hosted version.

## Publishing with GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**. The site will be at `https://ciizuu.github.io/gaoxingchineseschool/`.
