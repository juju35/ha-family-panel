"""Sidebar panel and its WebSocket commands.

The panel (``frontend/family-panel.js``) has eight tabs: Today, School, Library, Agenda, Meals, Chores, Screens and
Settings. It shows the Library one only when a library is found.
It reads the states of the entities of other integrations and acts through their services, so it only needs:

- ``family_panel/inventory``: the children and the sources (which entity is which), with the settings;
- ``family_panel/update_settings``: the settings of the Settings tab (administrators only);
- ``family_panel/vote/…``: the family's vote (``vote.py``).

Every user may open the panel unless the "administrators only" setting is on.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback, valid_entity_id
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .const import (
    CONF_ADMIN_ONLY,
    CONF_EVENT_CALENDAR,
    CONF_ILLUSTRATION_THEME,
    CONF_PHONE_HEADER,
    DEFAULTS,
    DOMAIN,
    PANEL_ICON,
    PANEL_PATH,
    PANEL_TITLE,
    PANEL_URL,
    PHONE_HEADERS,
    THEMES,
    VERSION,
)
from .discovery import async_inventory
from .vote import async_register_vote_commands


def settings(entry: ConfigEntry | None) -> dict[str, Any]:
    """The settings, defaults filled in (an option no longer offered is left out)."""
    options = entry.options if entry else {}
    return {key: options.get(key, default) for key, default in DEFAULTS.items()}


def _entry(hass: HomeAssistant) -> ConfigEntry | None:
    entries = hass.config_entries.async_entries(DOMAIN)
    return entries[0] if entries else None


async def async_register_panel(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Add Family to the sidebar, for every user unless the setting keeps it to administrators."""
    if PANEL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
        frontend.async_remove_panel(hass, PANEL_PATH)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="family-panel",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{PANEL_URL}?v={VERSION}",
        require_admin=settings(entry)[CONF_ADMIN_ONLY],
        config={"version": VERSION},
    )


# The last inventory, kept until the device or entity registry changes or the options change
INVENTORY_CACHE = f"{DOMAIN}_inventory"


@callback
def cached_inventory(hass: HomeAssistant) -> dict[str, Any]:
    """The inventory, scanned again only when something it reads may have changed."""
    entry = _entry(hass)
    key = (entry.entry_id, tuple(sorted((k, str(v)) for k, v in entry.options.items()))) if entry else None
    cache = hass.data.get(INVENTORY_CACHE)
    if cache is None or cache[0] != key:
        cache = hass.data[INVENTORY_CACHE] = (key, async_inventory(hass, dict(entry.options) if entry else {}))
    return cache[1]


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """The panel's WebSocket commands, and the inventory dropped when the registries change."""
    for command in (_ws_inventory, _ws_update_settings):
        websocket_api.async_register_command(hass, command)
    async_register_vote_commands(hass, _check_open, lambda hass: cached_inventory(hass)["persons"])

    @callback
    def _drop(_: Event) -> None:
        hass.data.pop(INVENTORY_CACHE, None)

    hass.bus.async_listen(dr.EVENT_DEVICE_REGISTRY_UPDATED, _drop)
    hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, _drop)


# What names a child or a source, never an entity
NAMES = ("id", "name", "source", "child_id")


def visible(value: Any, may_read: Callable[[str], bool]) -> Any:
    """The inventory without the entities a user may not read (None in their place, left out of the lists)."""
    if isinstance(value, str):
        return value if not valid_entity_id(value) or may_read(value) else None
    if isinstance(value, list):
        return [kept for item in value if (kept := visible(item, may_read)) is not None]
    if isinstance(value, dict):
        return {
            key: item if key in NAMES else visible(item, may_read)
            for key, item in value.items()
            if not valid_entity_id(key) or may_read(key)
        }
    return value


def _seen_by(connection: websocket_api.ActiveConnection, inventory: dict[str, Any]) -> dict[str, Any]:
    permissions = connection.user.permissions
    if permissions.access_all_entities(POLICY_READ):
        return inventory
    out = visible(inventory, lambda entity_id: permissions.check_entity(entity_id, POLICY_READ))
    for child in out["children"]:
        for part in ("school", "family_link"):
            if child[part]:
                child[part]["entities"] = {role: e for role, e in child[part]["entities"].items() if e}
                child[part] = child[part] if child[part]["entities"] else None
    out["children"] = [child for child in out["children"] if child["school"] or child["family_link"]]
    return out


@callback
def _check_open(hass: HomeAssistant, connection: websocket_api.ActiveConnection) -> None:
    """Refuse the users the panel is closed to ("administrators only")."""
    if settings(_entry(hass))[CONF_ADMIN_ONLY] and not connection.user.is_admin:
        raise Unauthorized


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/inventory"})
@callback
def _ws_inventory(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    _check_open(hass, connection)
    current = settings(_entry(hass))
    # The calendar the outings and the films go to, for the users who may write in it
    calendar = current[CONF_EVENT_CALENDAR]
    may_add = calendar and connection.user.permissions.check_entity(calendar, POLICY_CONTROL)
    connection.send_result(
        msg["id"],
        {
            **_seen_by(connection, cached_inventory(hass)),
            "event_calendar": calendar if may_add else None,
            "settings": current,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_settings",
        vol.Optional(CONF_ADMIN_ONLY): bool,
        vol.Optional(CONF_ILLUSTRATION_THEME): vol.In(THEMES),
        vol.Optional(CONF_PHONE_HEADER): vol.In(PHONE_HEADERS),
        vol.Optional(CONF_EVENT_CALENDAR): vol.Any("", cv.entity_domain("calendar")),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def _ws_update_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entry = _entry(hass)
    if entry is None:
        connection.send_error(msg["id"], "not_found", "Family Panel is not set up")
        return
    changes = {key: msg[key] for key in DEFAULTS if key in msg}
    hass.config_entries.async_update_entry(entry, options={**entry.options, **changes})
    if CONF_ADMIN_ONLY in changes:
        await async_register_panel(hass, entry)
    connection.send_result(msg["id"], {"settings": settings(entry)})
