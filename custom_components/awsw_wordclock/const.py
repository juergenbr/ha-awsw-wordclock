from homeassistant.const import Platform

DOMAIN = "awsw_wordclock"
CONF_IP_ADDRESS = "ip_address"
DEFAULT_LANGUAGE = "German"
CONTROL_PORT = 2023
STATUS_SCAN_INTERVAL = 15
COLOR_SCAN_INTERVAL = 30

PLATFORMS = [Platform.SWITCH, Platform.SENSOR]
