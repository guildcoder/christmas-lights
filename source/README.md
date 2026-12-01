# Cross Lights

A Christmas light studio for a 50-bulb Hello Fairy BMSL20 strand. Cream paper, red lettering, fir green, a snowy house preview, and four simple destinations: Light Show, Color Wheel, Light Design, Connect.

## iPhone

Open the GitHub Pages site in **Bluefy**, then Connect and identify your strand. Once verified, color, HEX, warm-white presets, brightness, power and Play send automatically. There is no separate Send Color step. Bluetooth permission must be granted in that browser.

For a standalone studio, open the site in Safari → Share → Add to Home Screen. The app includes 180/192/512 pixel icons, a scoped manifest, safe-area layout and a versioned offline shell. Visit once online to cache it. Installing from Safari does not add Bluetooth support: use Bluefy for live control. Browser storage and audio are separate between Bluefy, Safari and Home Screen installs. Updates activate after all old app tabs close; they do not interrupt a running show.

## Shows

16 whole-strand effects work through the recovered color/brightness protocol. Play starts a built-in rhythm without a song; choose audio to follow analyzed onsets and coarse bass/mid/treble energy. This is not exact musical-note transcription. Audio stays on the device. The file chooser accepts any file, but decoding depends on the browser's codecs; 60 MB / 15 minute limits protect phone memory.

13 spatial previews include Notes apart, Piano keys, Comet trail, Center burst, Split harmony, Ribbon wave, Garland chase and Snow sparkles. Music playback still sends whole-strand color cues. Light Design writes static per-bulb RGB ranges through the recovered Hello Fairy DIY1 command `0x0D` to slot 1 on the identified BMSL20. This replaces that slot's previous pattern; check the physical strand after writing and disconnecting.

The existing single-show music schedule still requires Bluefy visible, the iPad awake, retained audio and schedules enabled. Multi-show offline playlist scheduling is not yet wired into the UI. Strand timers use recovered controller on/off records, with readback verification, and are separate from music schedules. Wi-Fi transport, autonomous uploaded shows and Shortcuts are not implemented. The physical color gamut and any dedicated white LEDs depend on the strand; RGB warm-white approximations cannot add hardware channels.

## Repository

The root contains the ready-to-serve GitHub Pages build. `source/` contains editable React/TypeScript source. Pages should deploy from main / root. No paid backend or API is used.

To rebuild: `cd source`, `npm install`, `npm run build`; copy `source/dist/` contents into the repository root. Keep relative paths for repository-subpath hosting. Tests use Node 22+ `node --experimental-strip-types phone.test.mjs` (and `device-timers.test.mjs`, `schedule.test.mjs`, `show.test.mjs`, `effects.test.mjs`).

Do not publish raw house photos, addresses, device identifiers or private Bluetooth logs. The shipped house is an illustration. Noindex is a crawler request, not privacy or access control: a public repository and Pages site remain publicly accessible.


## Current rebuild branch

Branch: `feature/offline-playlists-designs-dark-mode`

- Added a light/dark appearance toggle. Dark mode dims the house image to a nightfall scene and updates the app chrome.
- Added a Light Design preset library with repeating red/green/white, peppermint, grouped candy-cane bands, warm/gold, winter blue, scarlet/black, rainbow and evergreen patterns. Group size, offset and direction are adjustable.
- Added beat-motion preview effects: Beat chase, Beat sweep, Beat strobe, Double flash and Beat bounce.
- Added an IndexedDB data layer for a multi-show offline library, playlists and schedules.
- Added a repository show catalog and offline/iPad scheduling design notes.

Important limitations still apply:
- DIY1 static pattern transfer follows the `SetDiy1SettingCmd` and `SetDiy1ColorCmd` serializers recovered from Hello Fairy 3.3.3. Visual output and persistence still need physical confirmation. Spatial chase effects and music shows remain whole-strand cues, not animated per-bulb transfers. See `research/PHONE-ONLY.md` for the decoded fields.
- The offline library data layer is in place, but the playlist manager UI, GitHub catalog downloader, local preflight checks, and dedicated iPad playback scheduler still need to be connected.
- The catalog references the existing Christmas Time Is Here MP3, but the MP3 binary is not yet present in the repository. Upload it to `source/shows/audio/` using the exact filename listed in `catalog.json`.
- iOS Shortcuts cannot be silently installed or have a Time of Day automation created by a website. A user must import/approve a shortcut and create/authorize the personal automation in Apple's Shortcuts app.
- Reliable unattended operation requires the dedicated iPad player to remain awake and active. The browser cannot guarantee start times after iOS suspends or closes the page.
