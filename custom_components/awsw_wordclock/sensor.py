"""Polling sensors for the AWSW WordClock status API (:2023)."""
import logging

import aiohttp
from homeassistant.components.sensor import SensorEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_interval
from datetime import timedelta

from .const import DOMAIN, CONTROL_PORT, STATUS_SCAN_INTERVAL, COLOR_SCAN_INTERVAL

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(hass: HomeAssistant, entry, async_add_entities):
    data = hass.data[DOMAIN][entry.entry_id]
    ip = data["ip"]
    session = data["session"]
    base = f"http://{ip}:{CONTROL_PORT}"

    async def fetch(path):
        async with session.get(base + path, timeout=aiohttp.ClientTimeout(total=10)) as r:
            return await r.text()

    entities = [WordClockStatusSensor(fetch)]
    entities += [WordClockColorSensor(fetch, n) for n in range(1, 13)]
    async_add_entities(entities)


class WordClockStatusSensor(SensorEntity):
    _attr_name = "WordClock Status"
    _attr_unique_id = "awsw_wordclock_status"
    _attr_icon = "mdi:clock-outline"

    def __init__(self, fetch):
        self._fetch = fetch
        self._attr_native_value = None

    async def async_update(self):
        try:
            self._attr_native_value = (await self._fetch("/status")).strip()
        except Exception as e:
            _LOGGER.warning("WordClock status fetch failed: %s", e)


class WordClockColorSensor(SensorEntity):
    def __init__(self, fetch, n):
        self._fetch = fetch
        self._n = n
        self._attr_name = f"WordClock EW{n} Color"
        self._attr_unique_id = f"awsw_wordclock_ew{n}_color"
        self._attr_icon = "mdi:palette"
        self._attr_native_value = None

    async def async_update(self):
        try:
            self._attr_native_value = (await self._fetch(f"/ewrgb/?{self._n}")).strip()
        except Exception as e:
            _LOGGER.warning("WordClock ewrgb fetch failed: %s", e)
