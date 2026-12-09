# Class videos

YouTube videos listed here show up on the site's Films page under **Class videos**. Each one plays on the site with tap-to-hear Chinese subtitles (pinyin above every character), English underneath, auto-pause, a transcript and an end quiz, and every line watched goes into the notebook.

YouTube doesn't let other websites read its subtitles, so each video needs a subtitle file you put here yourself.

## Adding a video

1. Make a Chinese subtitle file for the video in `.srt` or `.vtt` format and upload it to this folder. A file with Chinese and English on separate lines in each subtitle works too. Simple file names work best, e.g. `dQw4w9WgXcQ.zh.srt`.
2. Optionally upload an English subtitle file with matching times, e.g. `dQw4w9WgXcQ.en.srt`.
3. Add an entry to `videos.json`. With two videos it looks like this:

```json
[
  {
    "youtube": "https://www.youtube.com/watch?v=VIDEO_ID",
    "title": "中文标题",
    "english_title": "English title",
    "by": "Channel name",
    "description": "One line about the video.",
    "level": 2,
    "chinese": "VIDEO_ID.zh.srt",
    "english": "VIDEO_ID.en.srt"
  },
  {
    "youtube": "https://youtu.be/ANOTHER_ID",
    "title": "第二个视频",
    "chinese": "ANOTHER_ID.zh.srt"
  }
]
```

Only `youtube` and `chinese` are required. `level` is 1 (Beginner) to 6 (Classical Chinese); leave it out to have the site estimate it from the subtitles. The site picks up changes a minute or two after you commit them.

### Making subtitle files

- Type them yourself in a free subtitle editor such as Subtitle Edit or Aegisub, or on subtitle-editor websites that export `.srt`.
- If you own the YouTube channel, you can download its captions from YouTube Studio.
- Only add subtitles you wrote yourself or have permission to use, because this repo and site are public.

A `.srt` file looks like this:

```
1
00:00:01,000 --> 00:00:03,500
你好，欢迎来到我的频道。

2
00:00:04,000 --> 00:00:06,000
今天我们去吃火锅。
```
