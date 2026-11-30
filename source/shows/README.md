# Saved shows

This folder is the version-controlled show library for Cross Lights.

## Add a show

1. Export a show from the Music tab as a `christmas-glow-show/1` JSON file.
2. Add the JSON file to this folder using a short, URL-safe filename.
3. Add the matching MP3 to `source/shows/audio/`. The audio filename must exactly match the JSON `song` value.
4. Keep the show JSON and its audio file together in the same commit.

The show JSON contains the detected accent timestamps and effect settings. The MP3 provides the audio playback. A JSON without its matching audio file can be listed as a saved preset, but cannot play as part of a schedule.

## Current library

- `christmas-time-is-here.json` — Vince Guaraldi Trio, “Christmas Time Is Here” (Vocal).

Audio files are intentionally kept out of this initial change because the matching MP3 was not included with the uploaded show JSON.
