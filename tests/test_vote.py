"""The family's vote: asking, voting, who may vote for whom, its end and its storage."""

from datetime import timedelta

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.family_panel.const import DOMAIN
from custom_components.family_panel.vote import VOTE_BOX, VOTE_PANELS

from .test_init import _setup

FAMILY = ("person.alex", "person.noe", "person.sam")


async def _call(client, command, **data):
    await client.send_json_auto_id({"type": f"{DOMAIN}/vote/{command}", **data})
    return await client.receive_json()


async def _ask(client, hours=2, choices=("Pool", "Forest", "Museum")):
    end = (dt_util.utcnow() + timedelta(hours=hours)).isoformat()
    return await _call(client, "ask", question=" What on Saturday? ", choices=list(choices), end=end)


async def _seen(client):
    """The question as this client's user sees it now."""
    result = await _call(client, "subscribe")
    assert result["success"]
    event = await client.receive_json()
    await client.send_json_auto_id({"type": "unsubscribe_events", "subscription": event["id"]})
    assert (await client.receive_json())["success"]
    return event["event"]


@pytest.fixture
async def family(hass: HomeAssistant):
    for person in FAMILY:
        hass.states.async_set(person, "home")
    return await _setup(hass)


async def test_a_shared_tablet_votes_for_everyone(hass, family, hass_ws_client):
    client = await hass_ws_client(hass)
    assert await _seen(client) == {"me": None, "shared": True, "vote": None}
    assert (await _ask(client))["success"]
    seen = (await _seen(client))["vote"]
    assert seen["question"] == "What on Saturday?" and seen["counts"] == [0, 0, 0] and seen["total"] == 3
    assert seen["by"] is None and seen["can_end"]
    # Without saying who votes, nothing is taken
    assert (await _call(client, "cast", vote=seen["id"], choice=0))["error"]["code"] == "unauthorized"
    for person, choice in (("person.alex", 0), ("person.noe", 1), ("person.noe", 0)):
        assert (await _call(client, "cast", vote=seen["id"], choice=choice, person=person))["success"]
    seen = (await _seen(client))["vote"]
    assert seen["counts"] == [2, 0, 0] and seen["votes"] == {"person.alex": 0, "person.noe": 0}


async def test_a_linked_user_votes_for_themselves_only(hass, family, hass_ws_client, hass_admin_user):
    hass.states.async_set("person.alex", "home", {"user_id": hass_admin_user.id})
    client = await hass_ws_client(hass)
    await _ask(client)
    seen = await _seen(client)
    assert seen["me"] == "person.alex" and not seen["shared"] and seen["vote"]["by"] == "person.alex"
    vote = seen["vote"]["id"]
    assert (await _call(client, "cast", vote=vote, choice=1, person="person.noe"))["error"]["code"] == "unauthorized"
    assert (await _call(client, "cast", vote=vote, choice=1))["success"]
    assert (await _seen(client))["vote"]["votes"] == {"person.alex": 1}


async def test_what_is_refused(hass, family, hass_ws_client):
    client = await hass_ws_client(hass)
    assert not (await _ask(client, hours=-1))["success"]
    assert not (await _ask(client, hours=24 * 40))["success"]
    assert not (await _ask(client, choices=("Pool",)))["success"]
    assert not (await _ask(client, choices=("Pool", "pool")))["success"]
    assert not (await _ask(client, choices=("Pool", " ")))["success"]
    assert (await _ask(client))["success"]
    # One question at a time
    assert not (await _ask(client))["success"]
    vote = (await _seen(client))["vote"]["id"]
    assert not (await _call(client, "cast", vote=vote, choice=3, person="person.alex"))["success"]
    assert not (await _call(client, "cast", vote=vote, choice=0, person="person.stranger"))["success"]
    assert not (await _call(client, "cast", vote="old", choice=0, person="person.alex"))["success"]


async def test_the_end_time_closes_the_vote(hass, family, hass_ws_client):
    client = await hass_ws_client(hass)
    await _ask(client)
    vote = (await _seen(client))["vote"]["id"]
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(hours=2, seconds=1))
    await hass.async_block_till_done()
    assert (await _seen(client))["vote"]["ended"]
    assert not (await _call(client, "cast", vote=vote, choice=0, person="person.alex"))["success"]
    # Its result stays until the next question
    assert (await _ask(client))["success"]


async def test_a_vote_survives_a_restart(hass, family, hass_ws_client, freezer):
    client = await hass_ws_client(hass)
    await _ask(client)
    vote = (await _seen(client))["vote"]["id"]
    await _call(client, "cast", vote=vote, choice=2, person="person.sam")
    assert await hass.config_entries.async_reload(family.entry_id)
    assert (await _seen(client))["vote"]["counts"] == [0, 0, 1]
    # The time ran out while Home Assistant was stopped
    assert await hass.config_entries.async_unload(family.entry_id)
    assert (await _call(client, "subscribe"))["error"]["code"] == "not_found"
    freezer.tick(timedelta(hours=3))
    assert await hass.config_entries.async_setup(family.entry_id)
    assert hass.data[VOTE_BOX].vote["ended"]


async def test_ending_belongs_to_the_asker_and_the_administrators(hass, family, hass_ws_client, hass_admin_user):
    client = await hass_ws_client(hass)
    await _ask(client)
    box = hass.data[VOTE_BOX]
    box.vote["user"] = "someone"
    vote = box.vote["id"]
    hass_admin_user.groups = []
    hass_admin_user.mock_policy({"entities": {"entity_ids": {"person.alex": True}}})
    seen = (await _seen(client))["vote"]
    # The people they may not read count, unnamed
    assert not seen["can_end"] and seen["voters"] == ["person.alex"] and seen["total"] == 3
    assert (await _call(client, "end", vote=vote))["error"]["code"] == "unauthorized"
    box.vote["user"] = hass_admin_user.id
    assert (await _call(client, "end", vote=vote))["success"]
    assert box.vote["ended"]
    # "Administrators only" closes the vote with the panel
    hass.config_entries.async_update_entry(family, options={**family.options, "admin_only": True})
    assert (await _call(client, "subscribe"))["error"]["code"] == "unauthorized"


async def test_removing_the_integration_forgets_the_question(hass, family, hass_ws_client, hass_storage):
    await _ask(await hass_ws_client(hass))
    assert f"{DOMAIN}.vote" in hass_storage
    await hass.config_entries.async_remove(family.entry_id)
    assert f"{DOMAIN}.vote" not in hass_storage


async def test_a_panel_follows_the_vote_across_a_reload(hass, family, hass_ws_client):
    wall, phone = await hass_ws_client(hass), await hass_ws_client(hass)
    assert (await _call(wall, "subscribe"))["success"]
    assert (await wall.receive_json())["event"]["vote"] is None
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (await wall.receive_json())["event"]["vote"] is None
    assert (await _ask(phone))["success"]
    assert (await wall.receive_json())["event"]["vote"]["question"] == "What on Saturday?"
    # The panel closed is no longer told.
    await wall.send_json_auto_id({"type": "unsubscribe_events", "subscription": 1})
    assert (await wall.receive_json())["success"]
    assert not hass.data[VOTE_PANELS]
