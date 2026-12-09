# Suggested videos

YouTube videos listed in `videos.json` show up on the site's Films page under **Suggested videos**, with a thumbnail and a **Watch on YouTube** button.

The video plays on YouTube itself. Viewers who have the Hanzi Reader Chrome extension get tap-to-hear Chinese subtitles with pinyin and English right on YouTube, read from YouTube in their own browser. When they come back to the site, the video appears under "Your videos" with its transcript and quiz. This site never stores or publishes anyone's subtitles, so pick videos that have Chinese subtitles (CC) on YouTube.

## Adding a video

Edit `videos.json` on GitHub and add an entry. With two videos it looks like this:

```json
[
  {
    "youtube": "https://www.youtube.com/watch?v=VIDEO_ID",
    "title": "中文标题",
    "english_title": "English title",
    "by": "Channel name",
    "description": "One line about the video.",
    "level": 2
  },
  {
    "youtube": "https://youtu.be/ANOTHER_ID",
    "title": "第二个视频"
  }
]
```

Only `youtube` is required. `level` is 1 (Beginner) to 6 (Classical Chinese). Mind the commas between entries. The site picks up changes a minute or two after you commit them.
