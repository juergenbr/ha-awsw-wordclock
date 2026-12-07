"""AWSW WordClock integration for Home Assistant.

Sets up the 12 extra-word switches, the status/color sensors and
registers the Lovelace preview card as a dashboard resource.
"""

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import aiohttp_client

from .const import DOMAIN, PLATFORMS

CARD_RESOURCE_URL = "/local/awsw-wordclock/wordclock-card.js"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = {
        "session": aiohttp_client.async_get_clientsession(hass),
        "ip": entry.data["ip_address"],
    }
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await _install_card_file(hass)
    await _register_card_resource(hass)
    return True


async def _install_card_file(hass: HomeAssistant) -> None:
    """Copy the card JS into config/www/awsw-wordclock/ so /local/ can serve it."""
    import os
    import shutil

    src = os.path.join(os.path.dirname(__file__), "wordclock-card.js")
    dst_dir = os.path.join(hass.config.path("www"), "awsw-wordclock")
    try:
        os.makedirs(dst_dir, exist_ok=True)
        shutil.copyfile(src, os.path.join(dst_dir, "wordclock-card.js"))
    except Exception:
        pass


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def _register_card_resource(hass: HomeAssistant) -> None:
    """Register the preview card JS as a Lovelace resource if not present."""
    try:
        resources = hass.data["lovelace"]["resources"]
        items = await resources.async_items()
        if any(getattr(i, "url", "") == CARD_RESOURCE_URL for i in items):
            return
        await resources.async_create({"type": "module", "url": CARD_RESOURCE_URL})
    except Exception:
        # Non-fatal: user can add the resource manually
        pass
