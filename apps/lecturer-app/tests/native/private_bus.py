"""A private D-Bus session for adapter tests: a plain client and a stand-in StatusNotifierWatcher.

The watcher plays the part of Plasma's panel: it owns ``org.kde.StatusNotifierWatcher``, records
registrations and receives the item's signals. Nothing touches the desktop's own bus.
"""
import threading
import time
from queue import Empty, Queue

from jeepney import DBusAddress, HeaderFields, MatchRule, new_method_call, new_method_return
from jeepney.bus_messages import message_bus
from jeepney.io.threading import DBusRouter, open_dbus_connection

from app.ui.status_notifier import ITEM_INTERFACE, WATCHER_NAME


class Client:
    """A plain bus client, as the tray's host would be."""

    def __init__(self, address):
        self.connection = open_dbus_connection(address)
        self.router = DBusRouter(self.connection)

    def call(self, destination, path, interface, member, signature=None, body=()):
        reply = self.router.send_and_get_reply(
            new_method_call(DBusAddress(path, bus_name=destination, interface=interface), member, signature, body),
            timeout=2)
        return reply

    def close(self):
        self.router.close()
        self.connection.close()


class Watcher(Client):
    """Owns the watcher name, records registrations and the item's signals."""

    def __init__(self, address):
        super().__init__(address)
        self.registered = []
        self.signals = []
        self._calls = Queue()
        self._signals = Queue()
        self._filters = [self.router.filter(MatchRule(type="method_call", interface=WATCHER_NAME), queue=self._calls),
                         self.router.filter(MatchRule(type="signal", interface=ITEM_INTERFACE), queue=self._signals)]
        self.router.send_and_get_reply(message_bus.AddMatch(MatchRule(type="signal", interface=ITEM_INTERFACE)), timeout=2)
        reply = self.router.send_and_get_reply(message_bus.RequestName(WATCHER_NAME, 4), timeout=2)
        assert reply.body == (1,)
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._serve, daemon=True)
        self._thread.start()

    def _serve(self):
        while not self._stop.is_set():
            try:
                message = self._calls.get(timeout=0.1)
            except Empty:
                pass
            else:
                if message.header.fields.get(HeaderFields.member) == "RegisterStatusNotifierItem":
                    self.registered.append(message.body[0])
                self.router.send(new_method_return(message))
            try:
                while True:
                    self.signals.append(self._signals.get_nowait().header.fields.get(HeaderFields.member))
            except Empty:
                pass

    def close(self):
        if self._stop.is_set():
            return  # closed already, as in the restart test
        self._stop.set()
        self._thread.join(timeout=2)
        for handle in self._filters:
            handle.close()
        self.router.send_and_get_reply(message_bus.ReleaseName(WATCHER_NAME), timeout=2)
        super().close()


def _wait(condition, timeout=3.0):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if condition():
            return True
        time.sleep(0.02)
    return condition()


def wait(condition, timeout=3.0):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if condition():
            return True
        time.sleep(0.02)
    return condition()
