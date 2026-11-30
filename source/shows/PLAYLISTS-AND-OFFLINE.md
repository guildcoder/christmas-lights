# Offline show library and scheduled playback

Cross Lights is moving toward a local playback library. Each catalog entry pairs one show JSON file with one audio file. The playback iPad must download both files before it is taken offline. The app should store the pair and playlist metadata in IndexedDB, then verify every playlist item is available locally before arming a schedule.

## Repository layout

- `catalog.json`: published library index
- `<show>.json`: beat map and show settings
- `audio/<matching-name>.mp3`: matching music file

The current catalog includes the existing "Christmas Time Is Here" show JSON. Its MP3 still needs to be uploaded to `source/shows/audio/` with the exact filename in the catalog. A JSON reference is not a copy of the audio file.

## Scheduling model

The iPad is the dedicated show player. It downloads show JSON and MP3 assets while online, stores playlists locally, and then plays from local storage without a phone or internet connection. Keep the iPad powered, disable Auto-Lock for the show session, and leave Cross Lights in the foreground. Browser/iOS background suspension means a web app cannot promise unattended start times after the app is closed or suspended.

Schedule times are interpreted in the iPad's local time zone. The player should calculate the next target using the wall clock (not accumulated intervals), start each item from its saved beat map, and log actual start time versus scheduled time. Playlist transitions should use audio ended events and a preloaded next track to avoid timer drift.

## iOS Shortcuts

A website cannot silently install a Shortcut or create a personal automation. The user must import/approve a Shortcut and configure its Time of Day automation in Apple's Shortcuts app. A future export feature may generate a setup file or step-by-step automation package, but it must not claim to create the automation automatically. The dedicated iPad player remains the reliable local scheduler.
