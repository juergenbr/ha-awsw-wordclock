# AWSW WordClock — Home Assistant (HACS)

Custom integration + Lovelace card for the **AWSW WordClock 16x16** (ESP32, firmware V5.x).
Everything runs locally — no cloud.

## Features

- **12 extra-word switches** (ALARM, GEBURTSTAG, MÜLL RAUS BRINGEN, AUTO, FEIERTAG, FORMEL1, GELBER SACK, URLAUB, WERKSTATT, ZEIT ZUM ZOCKEN, FRISEUR, TERMIN) via the clock's `:2023/ew/?ewN=` API
- **Status + color sensors** (`sensor.awsw_wordclock_status`, `sensor.awsw_wordclock_ewN_color`) polled server-side from `:2023/status` / `:2023/ewrgb/?N` — no browser CORS issues
- **Live matrix preview card** (`custom:wordclock-card`) that renders the 16x16 German plate exactly like the clock's own web preview, driven by the sensors
- **Config flow**: just enter the clock's IP address (Settings → Devices & Services → Add Integration → "AWSW WordClock")
- Works with calendar automations, e.g. GEBURTSTAG on all-day birthday events, TERMIN on appointments

## Install (HACS)

1. HACS → ⋮ → Custom repositories → add `https://github.com/juergenbr/ha-awsw-wordclock`, category **Integration**
2. Install "AWSW WordClock", restart Home Assistant
3. Settings → Devices & Services → Add Integration → **AWSW WordClock** → enter the clock IP (e.g. `192.168.20.252`)
4. Add the card to a dashboard:

   ```yaml
   type: custom:wordclock-card
   status_sensor: sensor.awsw_wordclock_status
   refresh: 5
   ```

## Requirements

- WordClock flashed and connected to the same network as Home Assistant (IoT VLAN intra-zone traffic must be allowed)
- HA core 2024.1+

## Credits

- Hardware/firmware: [AWSW](https://www.printables.com/model/768062-wordclock-16x16-2024)
- Switch integration based on [bluenazgul/HA_AWSW_Wordclock](https://github.com/bluenazgul/HA_AWSW_Wordclock) (MIT)

## License

MIT — see [LICENSE](LICENSE)
