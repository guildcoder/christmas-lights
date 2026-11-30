# Cross Lights

A Christmas light studio for a 100-bulb Hello Fairy strand. Cream paper, red lettering, fir green, a snowy house preview, and four simple destinations: Light Show, Color Wheel, Light Design, Connect.

## iPhone

Open the GitHub Pages site in **Bluefy**, then Connect and identify your strand. Once verified, color, HEX, warm-white presets, brightness, power and Play send automatically. There is no separate Send Color step. Bluetooth permission must be granted in that browser.

For a standalone studio, open the site in Safari → Share → Add to Home Screen. The app includes 180/192/512 pixel icons, a scoped manifest, safe-area layout and a versioned offline shell. Visit once online to cache it. Installing from Safari does not add Bluetooth support: use Bluefy for live control. Browser storage and audio are separate between Bluefy, Safari and Home Screen installs. Updates activate after all old app tabs close; they do not interrupt a running show.

## Shows

16 whole-strand effects work through the recovered color/brightness protocol. Play starts a built-in rhythm without a song; choose audio to follow analyzed onsets and coarse bass/mid/treble energy. This is not exact musical-note transcription. Audio stays on the device. The file chooser accepts any file, but decoding depends on the browser's codecs; 60 MB / 15 minute limits protect phone memory.

13 spatial previews include Notes apart, Piano keys, Comet trail, Center burst, Split harmony, Ribbon wave, Garland chase and Snow sparkles. **Individual-bulb writes are not implemented**: these use a whole-strand pulse fallback on hardware. The roofline editor and individual bulb colors are previews, not claims of verified per-pixel output.

The existing single-show music schedule still requires Bluefy visible, the iPad awake, retained audio and schedules enabled. Multi-show offline playlist scheduling is not yet wired into the UI. Strand timers use recovered controller on/off records, with readback verification, and are separate from music schedules. A direct WebRTC local-Wi-Fi remote is now included on the feature branch. Open Remote on the iPad, open the site on the iPhone with `?remote=1`, and exchange the generated offer/answer text to pair them. No cloud signaling service is used; the devices connect directly using local network candidates. Pairing must be repeated after either page is closed or reloaded. Both pages must remain open, and the router must allow device-to-device traffic (AP/client isolation must be off). The iPad remains the Bluetooth master. Wi-Fi control is limited to the commands currently exposed in the remote panel. Autonomous uploaded shows and Shortcuts are not implemented. The physical color gamut and any dedicated white LEDs depend on the strand; RGB warm-white approximations cannot add hardware channels.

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
- Added a repository show catalog and offline/iPad scheduling design notes.\n- Added a direct WebRTC remote-control panel for iPhone-to-iPad commands over the same Wi-Fi, with manual offer/answer pairing and state synchronization.

Important limitations still apply:
- The current recovered Hello Fairy BLE protocol only exposes whole-strand power and HSV color. Spatial chase effects and per-bulb design presets are presently preview effects, not verified physical bulb commands.
- The offline library data layer is in place, but the playlist manager UI, GitHub catalog downloader, local preflight checks, and dedicated iPad playback scheduler still need to be connected.
- The catalog references the existing Christmas Time Is Here MP3, but the MP3 binary is not yet present in the repository. Upload it to `source/shows/audio/` using the exact filename listed in `catalog.json`.
- iOS Shortcuts cannot be silently installed or have a Time of Day automation created by a website. A user must import/approve a shortcut and create/authorize the personal automation in Apple's Shortcuts app.
- Reliable unattended operation requires the dedicated iPad player to remain awake and active. The browser cannot guarantee start times after iOS suspends or closes the page.
\n\n## Local Wi-Fi remote\n\n1. Open Cross Lights on the iPad in the browser that supports the Hello Fairy Bluetooth connection (Bluefy). Connect the strand and keep the app open.\n2. Open the **Remote** tab on the iPad and create a pairing offer. Copy the full offer text.\n3. Open `https://guildcoder.github.io/christmas-lights/?remote=1` on the iPhone, paste the offer, and create the answer. Copy the answer text back to the iPad.\n4. Paste the answer on the iPad and complete pairing. The iPhone remote can then control power, whole-strand color, brightness, and show playback.\n\nThis first version uses a direct WebRTC data channel with no cloud relay or signaling server. It requires both devices to remain on the same Wi-Fi network with local device-to-device traffic permitted. Pairing is manual and temporary; repeat it after either page is closed or reloaded. Keep both pages in the foreground. A router with wireless client isolation enabled will prevent the connection. The remote design tiles are previews only because the recovered controller protocol still supports one whole-strand color, not individual bulb colors.\n