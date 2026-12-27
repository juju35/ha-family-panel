"""Setup, the config and options flows, the sidebar panel and the WebSocket commands."""

from unittest.mock import patch

from homeassistant.components import frontend
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.family_panel.const import DEFAULTS, DOMAIN, PANEL_ICON, PANEL_PATH
from custom_components.family_panel.panel import visible


async def _setup(hass: HomeAssistant, options=None) -> MockConfigEntry:
    assert await async_setup_component(hass, "http", {})
    entry = MockConfigEntry(domain=DOMAIN, title="Family Panel", data={}, options=options or dict(DEFAULTS))
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_config_flow_single_entry(hass: HomeAssistant):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] == "form"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] == "create_entry"
    assert result["options"] == DEFAULTS
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] == "abort"
    assert result["reason"] == "single_instance_allowed"


async def test_options_flow_picks_sources(hass: HomeAssistant):
    entry = await _setup(hass)
    hass.states.async_set("calendar.family", "off")
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] == "form"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"calendars": ["calendar.family"]})
    assert result["type"] == "create_entry"
    assert entry.options["calendars"] == ["calendar.family"]
    # The settings of the Settings tab are kept
    assert entry.options["admin_only"] is False


async def test_panel_for_every_user_then_admins_only(hass: HomeAssistant, hass_ws_client):
    entry = await _setup(hass)
    panel = hass.data[frontend.DATA_PANELS][PANEL_PATH]
    assert panel.sidebar_icon == PANEL_ICON
    assert panel.require_admin is False
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "admin_only": True})
    res = await client.receive_json()
    assert res["success"]
    assert res["result"]["settings"]["admin_only"] is True
    assert hass.data[frontend.DATA_PANELS][PANEL_PATH].require_admin is True
    await hass.config_entries.async_unload(entry.entry_id)
    assert PANEL_PATH not in hass.data[frontend.DATA_PANELS]


async def test_update_settings_checks_values(hass: HomeAssistant, hass_ws_client):
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "illustration_theme": "sunset"})
    res = await client.receive_json()
    assert not res["success"]
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "phone_header": "huge"})
    assert not (await client.receive_json())["success"]
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "phone_header": "tall"})
    assert (await client.receive_json())["result"]["settings"]["phone_header"] == "tall"


async def test_inventory_command(hass: HomeAssistant, hass_ws_client):
    await _setup(hass)
    hass.states.async_set("person.parent", "home")
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    res = await client.receive_json()
    assert res["success"]
    assert res["result"]["children"] == []
    assert res["result"]["persons"] == ["person.parent"]
    assert res["result"]["settings"] == DEFAULTS


async def test_inventory_follows_the_users_rights(hass: HomeAssistant, hass_ws_client, hass_admin_user):
    entry = await _setup(hass)
    hass.states.async_set("person.parent", "home")
    hass.states.async_set("person.other", "home")
    client = await hass_ws_client(hass)
    hass_admin_user.groups = []
    hass_admin_user.mock_policy({"entities": {"entity_ids": {"person.parent": True}}})
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    assert (await client.receive_json())["result"]["persons"] == ["person.parent"]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "admin_only": True})
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    assert (await client.receive_json())["error"]["code"] == "unauthorized"


def test_visible_keeps_the_names():
    child = {
        "id": "a.b",
        "name": "a.b",
        "school": {"source": "pronote", "entities": {"grades": "sensor.a", "homework": "sensor.b"}},
        "points": "sensor.b",
    }
    seen = visible({"children": [child], "library_entries": {"sensor.a": "1", "sensor.b": "2"}}, "sensor.a".__eq__)
    assert seen["children"][0]["name"] == "a.b" and seen["children"][0]["points"] is None
    assert seen["children"][0]["school"]["entities"] == {"grades": "sensor.a", "homework": None}
    assert seen["library_entries"] == {"sensor.a": "1"}


async def test_event_calendar(hass: HomeAssistant, hass_ws_client):
    """The calendar the outings and the films go to: a calendar or none, given to those who may write in it."""
    await _setup(hass)
    client = await hass_ws_client(hass)

    async def ask(command, **data):
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **data})
        return await client.receive_json()

    assert (await ask("inventory"))["result"]["event_calendar"] is None
    assert not (await ask("update_settings", event_calendar="light.kitchen"))["success"]
    res = await ask("update_settings", event_calendar="calendar.family")
    assert res["result"]["settings"]["event_calendar"] == "calendar.family"
    assert (await ask("inventory"))["result"]["event_calendar"] == "calendar.family"
    # A user who may only read it is not given it
    with patch("homeassistant.auth.permissions.AbstractPermissions.check_entity", return_value=False):
        assert (await ask("inventory"))["result"]["event_calendar"] is None
    await ask("update_settings", event_calendar="")
    assert (await ask("inventory"))["result"]["event_calendar"] is None
