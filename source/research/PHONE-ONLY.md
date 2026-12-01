# Hello Fairy DIY1 transfer notes

Decoded from the uploaded Hello Fairy 3.3.3 APK (`com.lenzetech.hellofairy.apk`). Cross Lights restricts writes to the identified 50-bulb BMSL20.

## Static DIY1 color writes

`SetDiy1ColorCmd` uses outer command `0x0D` and this payload:

| Payload byte | Meaning |
| --- | --- |
| 0 | DIY1 slot number; the first entry resolves to slot `1` |
| 1 | Segment command `0x0F` |
| 2 | First bulb, one-based |
| 3 | Last bulb, one-based and inclusive |
| 4–6 | Red, green, blue bytes |

`SetDiy1SettingCmd` uses command `0x0D` with `[slot, 0x01, speed, direction, brightness, changingMode, enabledStatus]`. The default values are speed `50`, direction `1`, brightness `100`, changing mode `1`, status `0`. Cross Lights sends this setting first, then one RGB range for each consecutive run of matching colors. The outer BLE frame is `0xAA`, command, payload length, payload, and the sum of preceding bytes modulo 256.

The APK does not provide a visual readback for the stored bulb colors. A successful GATT write therefore still needs a physical check on the strand, including whether the pattern remains after disconnecting. The UI identifies slot 1 because each write replaces that slot's current pattern.

## Scope

This is the DIY1 static pattern path. It does not use the separate 400-pixel curtain scene protocol, and it does not turn music shows into per-bulb animation frames. Live music shows continue to send whole-strand color cues.
