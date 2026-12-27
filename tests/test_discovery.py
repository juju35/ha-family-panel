"""The children and the sources, found in the registries."""

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.family_panel.discovery import async_inventory


def _device(hass: HomeAssistant, domain: str, name: str) -> tuple[MockConfigEntry, str]:
    entry = MockConfigEntry(domain=domain, title=name)
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={(domain, name)}, name=name
    )
    return entry, device.id


def _entity(hass, entry, device_id, domain, platform, unique_id, key=None, object_id=None):
    return er.async_get(hass).async_get_or_create(
        domain,
        platform,
        unique_id,
        config_entry=entry,
        device_id=device_id,
        translation_key=key,
        suggested_object_id=object_id or unique_id,
    )


async def test_children_merged_by_name(hass: HomeAssistant):
    pronote, noe = _device(hass, "pronote", "Pronote - Noé Martin")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_hw", "homework")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_avg", "overall_average")
    # An older Pronote without translation keys: the role from the entity id
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_tt", None, "pronote_noe_tomorrow_s_timetable")
    fl, noe_fl = _device(hass, "family_link", "Noé")
    _entity(hass, fl, noe_fl, "sensor", "family_link", "noe_screen", "screen_time")
    _entity(hass, fl, noe_fl, "switch", "family_link", "noe_lock", "lock")
    ent, alex = _device(hass, "ent_one", "Alex")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_sign", "words_to_sign")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_news", "news")

    inv = async_inventory(hass, {})
    by_name = {c["name"]: c for c in inv["children"]}
    assert set(by_name) == {"Noé Martin", "Alex"}
    noe_child = by_name["Noé Martin"]
    assert noe_child["school"]["source"] == "pronote"
    assert set(noe_child["school"]["entities"]) == {"homework", "average", "lessons_tomorrow"}
    assert noe_child["family_link"]["entities"] == {"screen_time": "sensor.noe_screen", "lock": "switch.noe_lock"}
    assert by_name["Alex"]["school"]["entities"] == {"to_sign": "sensor.alex_sign", "information": "sensor.alex_news"}
    assert by_name["Alex"]["family_link"] is None


async def test_sources_by_integration_or_options(hass: HomeAssistant):
    mealie, meal_dev = _device(hass, "mealie", "Mealie")
    _entity(hass, mealie, meal_dev, "calendar", "mealie", "dinner")
    _entity(hass, mealie, meal_dev, "todo", "mealie", "shopping")
    bring, bring_dev = _device(hass, "bring", "Bring")
    _entity(hass, bring, bring_dev, "todo", "bring", "home")
    local, local_dev = _device(hass, "local_todo", "Lists")
    _entity(hass, local, local_dev, "todo", "local_todo", "chores_alex")
    wcs, wcs_dev = _device(hass, "waste_collection_schedule", "Waste")
    _entity(hass, wcs, wcs_dev, "sensor", "waste_collection_schedule", "recycling")
    saint, saint_dev = _device(hass, "saint_of_the_day", "Saint")
    _entity(hass, saint, saint_dev, "sensor", "saint_of_the_day", "saint")
    hass.states.async_set("calendar.family", "off")
    hass.states.async_set("calendar.dinner", "off")  # Mealie's: a meal plan, not a family calendar
    hass.states.async_set("person.parent", "home")

    inv = async_inventory(hass, {})
    assert inv["calendars"] == ["calendar.family"]
    assert inv["meals"] == ["calendar.dinner"]
    assert inv["shopping"] == ["todo.shopping", "todo.home"]
    assert inv["chores"] == ["todo.chores_alex"]
    assert inv["waste"] == ["sensor.recycling"]
    assert inv["saint"] == "sensor.saint"
    assert inv["persons"] == ["person.parent"]

    picked = async_inventory(hass, {"calendars": ["calendar.dinner"], "countdowns": ["sensor.holidays"]})
    assert picked["calendars"] == ["calendar.dinner"]
    assert picked["countdowns"] == ["sensor.holidays"]


async def test_periods_books_points_and_mealie(hass: HomeAssistant):
    """Pronote's past periods, ENT ONE's notebooks, a child's points sensor and Mealie's entries."""
    pronote, noe = _device(hass, "pronote", "Pronote - Noé")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_grades", "grades")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_punish", "punishments")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_menus", "menus")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_g1", "grades_period", "pronote_noe_grades_trimestre_1")
    avg = _entity(hass, pronote, noe, "sensor", "pronote", "noe_a1", "averages_period", "pronote_noe_averages_t1")
    hass.states.async_set(avg.entity_id, "3", {"period_key": "trimestre_1"})
    ent, alex = _device(hass, "ent_one", "Alex")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_sign", "words_to_sign")
    book = _entity(hass, ent, alex, "todo", "ent_one", f"{ent.entry_id}_homework_abc123", "homework_book", "ent_maths")
    _entity(hass, ent, alex, "sensor", "kidschores", "alex_pts", None, "kc_alex_points")
    mealie, meal_dev = _device(hass, "mealie", "Mealie")
    _entity(hass, mealie, meal_dev, "calendar", "mealie", "dinner")

    inv = async_inventory(hass, {})
    by_name = {c["name"]: c for c in inv["children"]}
    noe_child = by_name["Noé"]["school"]
    assert {"grades", "punishments", "menus"} <= set(noe_child["entities"])
    assert noe_child["periods"] == {
        "trimestre_1": {"grades": "sensor.pronote_noe_grades_trimestre_1", "averages": "sensor.pronote_noe_averages_t1"}
    }
    assert by_name["Alex"]["school"]["books"] == {"abc123": book.entity_id}
    assert by_name["Alex"]["points"] == "sensor.kc_alex_points"
    assert by_name["Noé"]["points"] is None
    assert inv["mealie"] == [mealie.entry_id]


async def test_points_sensor_is_a_whole_word(hass: HomeAssistant):
    """An access point named after a child is not their points sensor."""
    ent, alex = _device(hass, "ent_one", "Alex")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_sign", "words_to_sign")
    _entity(hass, ent, alex, "sensor", "unifi", "ap", None, "alex_access_point")
    assert async_inventory(hass, {})["children"][0]["points"] is None
    _entity(hass, ent, alex, "sensor", "kidschores", "pts", None, "alex_points")
    assert async_inventory(hass, {})["children"][0]["points"] == "sensor.alex_points"


async def test_skolengo_roles_and_school_news(hass: HomeAssistant):
    """Skolengo's own translation keys; its school news, on the school's device, attached to that school's pupils."""
    sk, lou = _device(hass, "skolengo", "Skolengo - Lou Garnier")
    keys = {
        "student_class": "classe",
        "timetable_today": "emploi_du_temps_aujourd_hui",
        "timetable_next_day": "emploi_du_temps_jour_suivant",
        "homework_due": "devoirs_a_faire",
        "evaluations": "notes",
        "average_grade": "moyenne_generale",
        "absences": "absences",
        "delays": "retards",
        "exemptions": "dispenses",
        "observations": "observations",
        "punishments": "punitions",
        "next_lesson": "prochain_cours",
    }
    for key, object_id in keys.items():
        _entity(hass, sk, lou, "sensor", "skolengo", f"lou_{key}", key, f"skolengo_lou_{object_id}")
    hass.states.async_set("sensor.skolengo_lou_classe", "4e B", {"school": "Collège des Tilleuls"})
    school = dr.async_get(hass).async_get_or_create(
        config_entry_id=sk.entry_id, identifiers={("skolengo", "school_a")}, name="Skolengo - Collège des Tilleuls"
    )
    other = dr.async_get(hass).async_get_or_create(
        config_entry_id=sk.entry_id, identifiers={("skolengo", "school_b")}, name="Skolengo - Lycée du Port"
    )
    _entity(hass, sk, other.id, "sensor", "skolengo", "news_b", "news", "skolengo_lycee_news")
    news = _entity(hass, sk, school.id, "sensor", "skolengo", "news_a", "news", "skolengo_tilleuls_news")

    children = async_inventory(hass, {})["children"]
    assert [c["name"] for c in children] == ["Lou Garnier"]  # the schools are not children
    entities = children[0]["school"]["entities"]
    assert children[0]["school"]["source"] == "skolengo"
    assert entities == {
        "class": "sensor.skolengo_lou_classe",
        "lessons_today": "sensor.skolengo_lou_emploi_du_temps_aujourd_hui",
        "lessons_next_day": "sensor.skolengo_lou_emploi_du_temps_jour_suivant",
        "homework": "sensor.skolengo_lou_devoirs_a_faire",
        "grades": "sensor.skolengo_lou_notes",
        "average": "sensor.skolengo_lou_moyenne_generale",
        "absences": "sensor.skolengo_lou_absences",
        "delays": "sensor.skolengo_lou_retards",
        "exemptions": "sensor.skolengo_lou_dispenses",
        "observations": "sensor.skolengo_lou_observations",
        "punishments": "sensor.skolengo_lou_punitions",
        "information": news.entity_id,
    }


async def test_evaluations_stay_pronote_s_own(hass: HomeAssistant):
    """Pronote's `evaluations` key keeps its role; ENT ONE maps `news` to `information`."""
    pronote, noe = _device(hass, "pronote", "Pronote - Noé")
    _entity(hass, pronote, noe, "sensor", "pronote", "noe_eval", "evaluations")
    ent, alex = _device(hass, "ent_one", "Alex")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_news", "news")
    _entity(hass, ent, alex, "sensor", "ent_one", "alex_sign", "words_to_sign")
    by_name = {c["name"]: c for c in async_inventory(hass, {})["children"]}
    assert by_name["Noé"]["school"]["entities"] == {"evaluations": "sensor.noe_eval"}
    assert by_name["Alex"]["school"]["entities"] == {"information": "sensor.alex_news", "to_sign": "sensor.alex_sign"}


async def test_ent_one_children_from_last_update(hass: HomeAssistant):
    """An ENT ONE account expands into its children (from last_update), merging with Family Link by first name."""
    ent, dev = _device(hass, "ent_one", "ENT ONE · École A · École B")
    _entity(hass, ent, dev, "sensor", "ent_one", "ent_words", "words_to_sign")
    _entity(hass, ent, dev, "sensor", "ent_one", "ent_msgs", "unread_messages")
    _entity(hass, ent, dev, "sensor", "ent_one", "ent_news", "news")
    last = _entity(hass, ent, dev, "sensor", "ent_one", "ent_last", "last_update")
    hass.states.async_set(
        last.entity_id,
        "2026-12-17T18:30:00+00:00",
        {
            "children": [
                {"id": "c1", "first_name": "Mia", "last_name": "Dupont"},
                {"id": "c2", "first_name": "Léo", "last_name": "Dupont"},
            ]
        },
    )
    fl, mia_fl = _device(hass, "family_link", "Mia")
    _entity(hass, fl, mia_fl, "sensor", "family_link", "mia_screen", "screen_time")

    by_name = {c["name"]: c for c in async_inventory(hass, {})["children"]}
    assert set(by_name) == {"Mia Dupont", "Léo Dupont"}
    assert by_name["Mia Dupont"]["school"]["child_id"] == "c1"
    assert by_name["Léo Dupont"]["school"]["child_id"] == "c2"
    assert by_name["Mia Dupont"]["school"]["entities"] == {
        "to_sign": "sensor.ent_words",
        "messages": "sensor.ent_msgs",
        "information": "sensor.ent_news",
    }
    assert by_name["Mia Dupont"]["family_link"]["entities"] == {"screen_time": "sensor.mia_screen"}
    assert by_name["Léo Dupont"]["family_link"] is None


async def test_ecole_directe_roles(hass: HomeAssistant):
    """EcoleDirecte (#20): one key per sensor, its homework and timetables told apart by the end of their ids."""
    ed, lou = _device(hass, "ecole_directe", "ED - Lou Garnier")
    for key, unique_id, object_id in (
        ("child", "ed_lou_garnier", "ed_lou_garnier_profil_lou"),
        ("grades", "ed_lou_garnier_notes", "ed_lou_garnier_notes"),
        ("moyenne_generale", "ed_lou_garnier_moyenne_generale", "ed_lou_garnier_moyenne_generale"),
        ("absences", "ed_lou_garnier_absences", "ed_lou_garnier_absences"),
        ("retards", "ed_lou_garnier_retards", "ed_lou_garnier_retards"),
        ("sanctions", "ed_lou_garnier_sanctions", "ed_lou_garnier_sanctions"),
        ("homeworks", "ed_lou_garnier_devoirs_1", "ed_lou_garnier_devoirs_semaine_en_cours"),
        ("homeworks", "ed_lou_garnier_devoirs_today", "ed_lou_garnier_devoirs_aujourd_hui"),
        ("homeworks", "ed_lou_garnier_devoirs_tomorrow", "ed_lou_garnier_devoirs_demain"),
        ("homeworks", "ed_lou_garnier_devoirs_next_day", "ed_lou_garnier_devoirs_jour_suivant"),
        ("homeworks", "ed_lou_garnier_devoirs", "ed_lou_garnier_devoirs"),
        ("lessons", "ed_lou_garnier_edt_1", "ed_lou_garnier_emploi_du_temps_semaine_en_cours"),
        ("lessons", "ed_lou_garnier_edt_today", "ed_lou_garnier_emploi_du_temps_aujourd_hui"),
        ("lessons", "ed_lou_garnier_edt_tomorrow", "ed_lou_garnier_emploi_du_temps_demain"),
        ("lessons", "ed_lou_garnier_edt_next_day", "ed_lou_garnier_emploi_du_temps_jour_suivant"),
    ):
        _entity(hass, ed, lou, "sensor", "ecole_directe", unique_id, key, object_id)
    # Without the unique id's suffix (another version), the entity id's end says it
    _entity(hass, ed, lou, "sensor", "ecole_directe", "other_tt", "lessons", "ed_lou_garnier_emploi_du_temps_demain_2")
    children = async_inventory(hass, {})["children"]
    assert [c["name"] for c in children] == ["Lou Garnier"]
    assert children[0]["school"]["source"] == "ecole_directe"
    assert children[0]["school"]["entities"] == {
        "class": "sensor.ed_lou_garnier_profil_lou",
        "grades": "sensor.ed_lou_garnier_notes",
        "average": "sensor.ed_lou_garnier_moyenne_generale",
        "absences": "sensor.ed_lou_garnier_absences",
        "delays": "sensor.ed_lou_garnier_retards",
        "punishments": "sensor.ed_lou_garnier_sanctions",
        "homework": "sensor.ed_lou_garnier_devoirs",
        "homework_today": "sensor.ed_lou_garnier_devoirs_aujourd_hui",
        "homework_tomorrow": "sensor.ed_lou_garnier_devoirs_demain",
        "homework_next_day": "sensor.ed_lou_garnier_devoirs_jour_suivant",
        "lessons_today": "sensor.ed_lou_garnier_emploi_du_temps_aujourd_hui",
        "lessons_tomorrow": "sensor.ed_lou_garnier_emploi_du_temps_demain",
        "lessons_next_day": "sensor.ed_lou_garnier_emploi_du_temps_jour_suivant",
    }


async def test_ed_prefix_only_on_ecole_directe(hass: HomeAssistant):
    """« ED - » is EcoleDirecte's prefix: a hyphenated first name on another device stays whole."""
    fl, kid = _device(hass, "family_link", "Ed-Louis")
    _entity(hass, fl, kid, "sensor", "family_link", "edl_screen", "screen_time")
    assert [c["name"] for c in async_inventory(hass, {})["children"]] == ["Ed-Louis"]


async def test_library_sensors_and_lists(hass: HomeAssistant):
    omnis, omnis_dev = _device(hass, "omnis", "OMNIS Alex")
    _entity(hass, omnis, omnis_dev, "sensor", "omnis", "total_loans")
    local, local_dev = _device(hass, "local_todo", "Lists")
    _entity(hass, local, local_dev, "todo", "local_todo", "library_alex")
    _entity(hass, local, local_dev, "todo", "local_todo", "livres_noe")
    _entity(hass, local, local_dev, "todo", "local_todo", "packing")
    hass.states.async_set("todo.livres_noe", "0", {"friendly_name": "Médiathèque Noé"})

    inv = async_inventory(hass, {})
    assert inv["library"] == ["sensor.total_loans", "todo.library_alex", "todo.livres_noe"]
    assert inv["library_entries"] == {"sensor.total_loans": omnis.entry_id}

    # Picked in the options: only those
    inv = async_inventory(hass, {"library": ["todo.packing"]})
    assert inv["library"] == ["todo.packing"]
    assert inv["library_entries"] == {}


async def test_the_outings_have_their_card_not_the_agenda(hass: HomeAssistant):
    assert async_inventory(hass, {})["outings"] is None
    sorties, place = _device(hass, "sorties_france", "Outings")
    entity = _entity(hass, sorties, place, "calendar", "sorties_france", "outings", "outings").entity_id
    hass.states.async_set(entity, "off")
    hass.states.async_set("calendar.family", "off")
    inv = async_inventory(hass, {})
    assert (inv["outings"], inv["calendars"]) == (entity, ["calendar.family"])
    # Picked on purpose, they are in the agenda too
    assert async_inventory(hass, {"calendars": [entity]})["calendars"] == [entity]


async def test_the_cinemas_are_found(hass: HomeAssistant):
    assert async_inventory(hass, {})["cinema"] is None
    entry, cinema = _device(hass, "cinema_showtimes", "The Lantern")
    entity = _entity(hass, entry, cinema, "sensor", "cinema_showtimes", "P0001_movies", "movies").entity_id
    assert async_inventory(hass, {})["cinema"] == entity
