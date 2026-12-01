# Hello Fairy DIY1 transfer notes

Decoded from the uploaded Hello Fairy 3.3.3 APK (`com.lenzetech.hellofairy.apk`). Cross Lights restricts writes to the identified 50-bulb BMSL20.

## DIY1 RGB range writes

`SetDiy1ColorCmd` uses outer command `0x0D` and this payload:

| Payload byte | Meaning |
| --- | --- |
| 0 | DIY1 slot number; the app exposes slots `1` through `6` |
| 1 | Segment command `0x0F` |
| 2 | First bulb, one-based |
| 3 | Last bulb, one-based and inclusive |
| 4–6 | Red, green, blue bytes |

`SetDiy1SettingCmd` uses command `0x0D` with `[slot, 0x01, speed, direction, brightness, changingMode, enabledStatus]`. The default values are speed `50`, direction `1`, brightness `100`, changing mode `1`, status `0`. The outer BLE frame is `0xAA`, command, payload length, payload, and the sum of preceding bytes modulo 256.

## Static designs

Light Design uses DIY1 slot 1. Cross Lights sends the setting followed by one RGB range for each consecutive run of matching colors. Each transfer replaces the current contents of slot 1.

## Live shows

Light Show reserves DIY1 slot 6. The first song frame sends the slot setting and a complete compressed frame. Later frames compare all 50 bulbs with the last transmitted frame and send only changed consecutive RGB ranges. Playback targets an update every 160 ms, skips a frame while Bluetooth is busy, and plays the MP3 locally so the device can feed an FM transmitter.

## Scope

The APK does not provide visual readback for DIY1 colors. Successful GATT writes still need physical confirmation on the strand, including live timing and long-run stability. This path does not use the separate 400-pixel curtain scene protocol.
