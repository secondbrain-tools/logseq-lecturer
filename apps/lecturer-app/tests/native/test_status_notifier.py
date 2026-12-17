"""The StatusNotifierItem adapter against a real, private ``dbus-daemon`` and a stand-in tray watcher
(``private_bus.py``, fixtures ``bus`` and ``watcher`` in ``conftest.py``). Nothing touches the desktop's own bus.
"""
import pytest
from jeepney import MessageType
from jeepney.bus_messages import message_bus

from app.ui import status_notifier
from app.ui.status_notifier import ITEM_INTERFACE, ITEM_PATH, StatusNotifierItem
from private_bus import Client, Watcher, wait


@pytest.fixture
def item(bus, watcher):
    calls = []
    item = StatusNotifierItem("logseq-lecturer", "Logseq Lecturer", lambda: calls.append("activate"),
                              lambda: calls.append("menu"), bus=bus)
    item.calls = calls
    assert item.start()
    yield item
    item.close()


def _properties(client, item):
    reply = client.call(item.name, ITEM_PATH, "org.freedesktop.DBus.Properties", "GetAll", "s", (ITEM_INTERFACE,))
    assert reply.header.message_type is MessageType.method_return
    return {name: value for name, (_signature, value) in reply.body[0].items()}


def test_the_item_registers_with_the_watcher(bus, watcher, item):
    assert item.registered
    assert wait(lambda: watcher.registered == [item.name])
    client = Client(bus)
    try:
        properties = _properties(client, item)
        assert properties["Id"] == "logseq-lecturer" and properties["Title"] == "Logseq Lecturer"
        assert properties["Status"] == "Active" and properties["ItemIsMenu"] is False
        # No D-Bus menu: the tray asks the application for its menu through ContextMenu.
        assert "Menu" not in properties
        introspection = client.call(item.name, ITEM_PATH, "org.freedesktop.DBus.Introspectable", "Introspect")
        assert '<method name="ContextMenu">' in introspection.body[0]
    finally:
        client.close()


def test_icon_and_tooltip_reach_the_tray(bus, watcher, item):
    pixmap = (2, 1, bytes([255, 1, 2, 3, 128, 4, 5, 6]))
    item.set_icon([pixmap])
    item.set_tooltip("Logseq Lecturer · Connected")
    assert wait(lambda: watcher.signals[-2:] == ["NewIcon", "NewToolTip"])
    client = Client(bus)
    try:
        properties = _properties(client, item)
        assert properties["IconPixmap"] == [pixmap]
        assert properties["ToolTip"] == ("", [], "Logseq Lecturer", "Logseq Lecturer · Connected")
        single = client.call(item.name, ITEM_PATH, "org.freedesktop.DBus.Properties", "Get", "ss",
                             (ITEM_INTERFACE, "IconPixmap"))
        assert single.body == (("a(iiay)", [pixmap]),)
        missing = client.call(item.name, ITEM_PATH, "org.freedesktop.DBus.Properties", "Get", "ss",
                              (ITEM_INTERFACE, "Menu"))
        assert missing.header.message_type is MessageType.error
    finally:
        client.close()


def test_clicks_reach_the_callbacks(bus, watcher, item):
    client = Client(bus)
    try:
        for member, signature, body in (("Activate", "ii", (10, 20)), ("ContextMenu", "ii", (10, 20)),
                                        ("SecondaryActivate", "ii", (10, 20)), ("Scroll", "is", (1, "vertical"))):
            reply = client.call(item.name, ITEM_PATH, ITEM_INTERFACE, member, signature, body)
            assert reply.header.message_type is MessageType.method_return, member
        assert wait(lambda: item.calls == ["activate", "menu"])
        unknown = client.call(item.name, ITEM_PATH, ITEM_INTERFACE, "Explode")
        assert unknown.header.message_type is MessageType.error
    finally:
        client.close()


def test_without_a_watcher_the_item_does_not_start(bus):
    item = StatusNotifierItem("logseq-lecturer", "Logseq Lecturer", lambda: None, lambda: None, bus=bus)
    assert item.start() is False
    assert item.registered is False


def test_without_a_bus_the_item_does_not_start(tmp_path):
    item = StatusNotifierItem("logseq-lecturer", "Logseq Lecturer", lambda: None, lambda: None,
                              bus=f"unix:path={tmp_path / 'no-bus'}")
    assert item.start() is False


def test_the_item_registers_again_when_the_tray_restarts(bus, watcher, item):
    assert wait(lambda: watcher.registered == [item.name])
    watcher.close()
    assert wait(lambda: not item.registered)
    second = Watcher(bus)
    try:
        assert wait(lambda: second.registered == [item.name])
        # The item counts as registered once the watcher has answered.
        assert wait(lambda: item.registered)
    finally:
        second.close()


def test_closing_releases_the_bus_name(bus, watcher):
    item = StatusNotifierItem("logseq-lecturer", "Logseq Lecturer", lambda: None, lambda: None, bus=bus)
    assert item.start()
    client = Client(bus)
    try:
        assert client.router.send_and_get_reply(message_bus.NameHasOwner(item.name), timeout=2).body == (True,)
        item.close()
        assert client.router.send_and_get_reply(message_bus.NameHasOwner(item.name), timeout=2).body == (False,)
    finally:
        client.close()


def test_the_adapter_has_no_toolkit():
    assert "tkinter" not in status_notifier.__dict__
