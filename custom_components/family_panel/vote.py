"""The family's vote: one question at a time, two or three choices, a vote per member, until its end time.

Kept in Home Assistant's storage, so a running question survives a restart. The panel follows it over a WebSocket
subscription; a user votes for the person their account is linked to, and an account linked to nobody (a tablet on the
wall) says who is voting.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any
from uuid import uuid4

import voluptuous as vol
from homeassistant.auth.models import User
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_point_in_utc_time
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

VOTE_BOX = f"{DOMAIN}_vote"
# The panels that follow the vote: they stay when the integration is reloaded, and take the new box.
VOTE_PANELS = f"{DOMAIN}_vote_panels"
MIN_CHOICES = 2
MAX_CHOICES = 3
MAX_DAYS = 31
TEXT = vol.All(cv.string, vol.Strip, vol.Length(min=1, max=120))


class VoteError(HomeAssistantError):
    """A question or a vote that cannot be taken."""


class VoteBox:
    """The question being asked, or the last one with its result."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.vote")
        self.vote: dict[str, Any] | None = None
        self._listeners: list[Callable[[], None]] = hass.data.setdefault(VOTE_PANELS, [])
        self._cancel_end: Callable[[], None] | None = None

    async def async_load(self) -> None:
        """Read the stored question; one whose time ran out while Home Assistant was stopped ends now."""
        self.vote = await self.store.async_load() or None
        await self._plan_end()

    @callback
    def async_stop(self) -> None:
        if self._cancel_end:
            self._cancel_end()
            self._cancel_end = None

    @callback
    def async_listen(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)

        @callback
        def _remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return _remove

    @property
    def running(self) -> bool:
        return bool(self.vote and not self.vote["ended"])

    async def _plan_end(self) -> None:
        self.async_stop()
        if not self.running:
            return
        end = dt_util.parse_datetime(self.vote["end"])
        if end is None or end <= dt_util.utcnow():
            await self.async_end()
            return

        async def _time_is_up(_: datetime) -> None:
            self._cancel_end = None
            await self.async_end()

        self._cancel_end = async_track_point_in_utc_time(self.hass, _time_is_up, end)

    async def _changed(self) -> None:
        await self.store.async_save(self.vote or {})
        self.async_tell()

    @callback
    def async_tell(self) -> None:
        for listener in list(self._listeners):
            listener()

    async def async_ask(
        self, question: str, choices: list[str], end: datetime, voters: list[str], user: str, by: str | None
    ) -> None:
        if self.running:
            raise VoteError("A question is already being asked")
        if len({choice.casefold() for choice in choices}) != len(choices):
            raise VoteError("The choices must differ")
        if not dt_util.utcnow() < end <= dt_util.utcnow() + timedelta(days=MAX_DAYS):
            raise VoteError(f"The end must be within the next {MAX_DAYS} days")
        self.vote = {
            "id": uuid4().hex,
            "question": question,
            "choices": choices,
            "end": dt_util.as_utc(end).isoformat(),
            "ended": None,
            "voters": voters,
            "votes": {},
            "user": user,
            "by": by,
        }
        await self._plan_end()
        await self._changed()

    async def async_cast(self, vote_id: str, person: str, choice: int) -> None:
        # The question's id: a tap on a panel still showing the previous question votes for nothing
        if not self.running or self.vote["id"] != vote_id:
            raise VoteError("This question is over")
        if person not in self.vote["voters"] or choice >= len(self.vote["choices"]):
            raise VoteError("No such voter or choice")
        if self.vote["votes"].get(person) == choice:
            return
        self.vote["votes"][person] = choice
        await self._changed()

    async def async_end(self) -> None:
        self.async_stop()
        if self.running:
            self.vote["ended"] = dt_util.utcnow().isoformat()
            await self._changed()


async def async_setup_vote(hass: HomeAssistant) -> None:
    box = hass.data[VOTE_BOX] = VoteBox(hass)
    await box.async_load()
    box.async_tell()


@callback
def async_unload_vote(hass: HomeAssistant) -> None:
    if box := hass.data.pop(VOTE_BOX, None):
        box.async_stop()


async def async_remove_vote(hass: HomeAssistant) -> None:
    await Store(hass, 1, f"{DOMAIN}.vote").async_remove()


@callback
def person_of(hass: HomeAssistant, user: User) -> str | None:
    """The person a user's account is linked to."""
    return next((s.entity_id for s in hass.states.async_all("person") if s.attributes.get("user_id") == user.id), None)


@callback
def seen_by(hass: HomeAssistant, box: VoteBox, user: User) -> dict[str, Any]:
    """The question as a user sees it: the people they may not read count, unnamed."""
    me = person_of(hass, user)
    out: dict[str, Any] = {"me": me, "shared": me is None, "vote": None}
    if not (vote := box.vote):
        return out

    def _may_read(person: str) -> bool:
        return person == me or user.permissions.check_entity(person, POLICY_READ)

    votes = vote["votes"]
    out["vote"] = {
        **{key: vote[key] for key in ("id", "question", "choices", "end", "ended")},
        "by": vote["by"] if vote["by"] and _may_read(vote["by"]) else None,
        "counts": [list(votes.values()).count(i) for i in range(len(vote["choices"]))],
        "total": len(vote["voters"]),
        "voters": [person for person in vote["voters"] if _may_read(person)],
        "votes": {person: choice for person, choice in votes.items() if _may_read(person)},
        "can_end": user.is_admin or user.id == vote["user"],
    }
    return out


Check = Callable[[HomeAssistant, websocket_api.ActiveConnection], None]


@callback
def async_register_vote_commands(hass: HomeAssistant, check: Check, voters: Callable[[HomeAssistant], list]) -> None:
    """The vote's commands; `check` refuses the users the panel is closed to, `voters` lists the family."""

    def _box(connection: websocket_api.ActiveConnection, msg: dict) -> VoteBox | None:
        check(hass, connection)
        if (box := hass.data.get(VOTE_BOX)) is None:
            connection.send_error(msg["id"], "not_found", "Family Panel is not set up")
        return box

    @websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/vote/subscribe"})
    @callback
    def _ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
        if (box := _box(connection, msg)) is None:
            return

        @callback
        def _push() -> None:
            # The box of the moment: reloading the integration makes another one
            if now := hass.data.get(VOTE_BOX):
                connection.send_message(websocket_api.event_message(msg["id"], seen_by(hass, now, connection.user)))

        connection.subscriptions[msg["id"]] = box.async_listen(_push)
        connection.send_result(msg["id"])
        _push()

    @websocket_api.websocket_command(
        {
            vol.Required("type"): f"{DOMAIN}/vote/ask",
            vol.Required("question"): TEXT,
            vol.Required("choices"): vol.All([TEXT], vol.Length(min=MIN_CHOICES, max=MAX_CHOICES)),
            vol.Required("end"): cv.datetime,
        }
    )
    @websocket_api.async_response
    async def _ws_ask(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
        if (box := _box(connection, msg)) is None:
            return
        user = connection.user
        await box.async_ask(
            msg["question"],
            msg["choices"],
            dt_util.as_utc(msg["end"]),
            list(voters(hass)),
            user.id,
            person_of(hass, user),
        )
        connection.send_result(msg["id"])

    @websocket_api.websocket_command(
        {
            vol.Required("type"): f"{DOMAIN}/vote/cast",
            vol.Required("vote"): cv.string,
            vol.Required("choice"): vol.All(int, vol.Range(min=0)),
            vol.Optional("person"): cv.entity_domain("person"),
        }
    )
    @websocket_api.async_response
    async def _ws_cast(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
        if (box := _box(connection, msg)) is None:
            return
        me = person_of(hass, connection.user)
        person = msg.get("person", me)
        # Linked to someone: that person's vote only. Linked to nobody (a shared tablet): whoever is in front of it.
        if person is None or (me is not None and person != me):
            raise Unauthorized
        await box.async_cast(msg["vote"], person, msg["choice"])
        connection.send_result(msg["id"])

    @websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/vote/end", vol.Required("vote"): cv.string})
    @websocket_api.async_response
    async def _ws_end(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
        if (box := _box(connection, msg)) is None:
            return
        if box.vote and box.vote["id"] == msg["vote"]:
            if not (connection.user.is_admin or connection.user.id == box.vote["user"]):
                raise Unauthorized
            await box.async_end()
        connection.send_result(msg["id"])

    for command in (_ws_subscribe, _ws_ask, _ws_cast, _ws_end):
        websocket_api.async_register_command(hass, command)
