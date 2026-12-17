"""A StatusNotifierItem on the D-Bus session bus: the tray protocol of KDE Plasma, GNOME's AppIndicator
extension, Xfce and Cinnamon (add-tray-icon, ADR-suite-015). No toolkit: the callbacks run on this
adapter's own thread, and the caller hands them to its main thread.

The item publishes an icon (``IconPixmap``), a tooltip and no D-Bus menu, so the tray calls
``ContextMenu`` and the application shows its own menu. It registers with the
``org.kde.StatusNotifierWatcher`` and registers again when the watcher restarts.
"""
import os
import threading
from itertools import count
from queue import Empty, Queue

from jeepney import DBusAddress, HeaderFields, MatchRule, MessageType
from jeepney import new_error, new_method_call, new_method_return, new_signal
from jeepney.bus_messages import message_bus
from jeepney.io.threading import DBusRouter, open_dbus_connection

WATCHER_NAME = "org.kde.StatusNotifierWatcher"
WATCHER = DBusAddress("/StatusNotifierWatcher", bus_name=WATCHER_NAME, interface=WATCHER_NAME)
ITEM_PATH = "/StatusNotifierItem"
ITEM_INTERFACE = "org.kde.StatusNotifierItem"
PROPERTIES = "org.freedesktop.DBus.Properties"
CALL_TIMEOUT = 1.0  # seconds for a call to the bus or the watcher

INTROSPECTION = """<!DOCTYPE node PUBLIC "-//freedesktop//DTD D-BUS Object Introspection 1.0//EN"
 "http://www.freedesktop.org/standards/dbus/1.0/introspect.dtd">
<node>
 <interface name="org.kde.StatusNotifierItem">
  <property name="Category" type="s" access="read"/>
  <property name="Id" type="s" access="read"/>
  <property name="Title" type="s" access="read"/>
  <property name="Status" type="s" access="read"/>
  <property name="WindowId" type="i" access="read"/>
  <property name="IconName" type="s" access="read"/>
  <property name="IconPixmap" type="a(iiay)" access="read"/>
  <property name="OverlayIconName" type="s" access="read"/>
  <property name="OverlayIconPixmap" type="a(iiay)" access="read"/>
  <property name="AttentionIconName" type="s" access="read"/>
  <property name="AttentionIconPixmap" type="a(iiay)" access="read"/>
  <property name="AttentionMovieName" type="s" access="read"/>
  <property name="ToolTip" type="(sa(iiay)ss)" access="read"/>
  <property name="ItemIsMenu" type="b" access="read"/>
  <method name="ContextMenu"><arg name="x" type="i" direction="in"/><arg name="y" type="i" direction="in"/></method>
  <method name="Activate"><arg name="x" type="i" direction="in"/><arg name="y" type="i" direction="in"/></method>
  <method name="SecondaryActivate"><arg name="x" type="i" direction="in"/><arg name="y" type="i" direction="in"/></method>
  <method name="Scroll"><arg name="delta" type="i" direction="in"/><arg name="orientation" type="s" direction="in"/></method>
  <signal name="NewIcon"/>
  <signal name="NewToolTip"/>
  <signal name="NewStatus"><arg name="status" type="s"/></signal>
 </interface>
 <interface name="org.freedesktop.DBus.Properties">
  <method name="Get"><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="v" direction="out"/></method>
  <method name="GetAll"><arg type="s" direction="in"/><arg type="a{sv}" direction="out"/></method>
 </interface>
 <interface name="org.freedesktop.DBus.Introspectable">
  <method name="Introspect"><arg type="s" direction="out"/></method>
 </interface>
</node>
"""

_instances = count(1)


class StatusNotifierItem:
    """One tray item. ``on_activate()`` runs on a left click, ``on_menu()`` when the tray asks for the menu."""

    def __init__(self, item_id, title, on_activate, on_menu, *, bus="SESSION"):
        self.item_id, self.title = item_id, title
        self.on_activate, self.on_menu = on_activate, on_menu
        self.bus = bus
        self.name = f"org.kde.StatusNotifierItem-{os.getpid()}-{next(_instances)}"
        self.pixmaps = []  # [(width, height, ARGB32 bytes in network byte order)]
        self.tooltip = title
        self.registered = False
        self._router = None
        self._connection = None
        self._queue = Queue()
        self._filters = []
        self._thread = None
        self._stop = threading.Event()

    # ------------------------------------------------------------ lifecycle

    def start(self):
        """Publish the item and register it with the tray; ``False`` when there is no bus or no watcher."""
        try:
            self._connection = open_dbus_connection(self.bus)
        except (OSError, KeyError, ValueError, RuntimeError):
            self._connection = None
            return False
        self._router = DBusRouter(self._connection)
        self._filters.append(self._router.filter(MatchRule(type="method_call", path=ITEM_PATH), queue=self._queue))
        owner_changes = MatchRule(type="signal", sender="org.freedesktop.DBus", interface="org.freedesktop.DBus",
                                  member="NameOwnerChanged", path="/org/freedesktop/DBus")
        owner_changes.add_arg_condition(0, WATCHER_NAME)
        self._filters.append(self._router.filter(owner_changes, queue=self._queue))
        try:
            self._call(message_bus.RequestName(self.name, 4))  # 4: do not queue for the name
            self._call(message_bus.AddMatch(owner_changes))
        except (OSError, TimeoutError, RuntimeError):
            self.close()
            return False
        self._thread = threading.Thread(target=self._serve, name="status-notifier", daemon=True)
        self._thread.start()
        self.registered = self._register()
        if not self.registered:
            self.close()
        return self.registered

    def close(self):
        self._stop.set()
        self.registered = False
        if self._thread is not None and self._thread is not threading.current_thread():
            self._thread.join(timeout=2)
        self._thread = None
        for handle in self._filters:
            handle.close()
        self._filters = []
        if self._router is not None:
            try:
                self._call(message_bus.ReleaseName(self.name))
            except (OSError, TimeoutError, RuntimeError):
                pass
            self._router.close()
            self._router = None
        if self._connection is not None:
            self._connection.close()
            self._connection = None

    # ------------------------------------------------------------ what the tray shows

    def set_icon(self, pixmaps):
        self.pixmaps = list(pixmaps)
        self._emit("NewIcon")

    def set_tooltip(self, text):
        self.tooltip = text
        self._emit("NewToolTip")

    def properties(self):
        """The item's properties as D-Bus variants ``(signature, value)``."""
        return {
            "Category": ("s", "ApplicationStatus"),
            "Id": ("s", self.item_id),
            "Title": ("s", self.title),
            "Status": ("s", "Active"),
            "WindowId": ("i", 0),
            "IconName": ("s", ""),
            "IconPixmap": ("a(iiay)", self.pixmaps),
            "OverlayIconName": ("s", ""),
            "OverlayIconPixmap": ("a(iiay)", []),
            "AttentionIconName": ("s", ""),
            "AttentionIconPixmap": ("a(iiay)", []),
            "AttentionMovieName": ("s", ""),
            "ToolTip": ("(sa(iiay)ss)", ("", [], self.title, self.tooltip)),
            "ItemIsMenu": ("b", False),
        }

    # ------------------------------------------------------------ bus traffic

    def _call(self, message):
        reply = self._router.send_and_get_reply(message, timeout=CALL_TIMEOUT)
        if reply.header.message_type is MessageType.error:
            raise RuntimeError(reply.header.fields.get(HeaderFields.error_name, "D-Bus error"))
        return reply.body

    def _register(self):
        try:
            self._call(new_method_call(WATCHER, "RegisterStatusNotifierItem", "s", (self.name,)))
            return True
        except (OSError, TimeoutError, RuntimeError):
            return False

    def _emit(self, signal):
        router = self._router
        if router is None:
            return
        try:
            router.send(new_signal(DBusAddress(ITEM_PATH, interface=ITEM_INTERFACE), signal))
        except OSError:
            pass

    def _serve(self):
        while not self._stop.is_set():
            try:
                message = self._queue.get(timeout=0.2)
            except Empty:
                continue
            try:
                if message.header.message_type is MessageType.signal:
                    self._on_owner_changed(*message.body)
                else:
                    self._answer(message)
            except OSError:
                return  # the connection is gone

    def _on_owner_changed(self, _name, _old_owner, new_owner):
        # A tray (Plasma's panel, for example) restarted: register with the new watcher.
        self.registered = bool(new_owner) and self._register()

    def _answer(self, message):
        fields = message.header.fields
        interface, member = fields.get(HeaderFields.interface), fields.get(HeaderFields.member)
        callback = None
        if interface == PROPERTIES and member == "Get":
            _interface, name = message.body
            value = self.properties().get(name)
            reply = new_method_return(message, "v", (value,)) if value is not None else new_error(
                message, "org.freedesktop.DBus.Error.UnknownProperty", "s", (f"No property {name}",))
        elif interface == PROPERTIES and member == "GetAll":
            reply = new_method_return(message, "a{sv}", (self.properties(),))
        elif member == "Introspect":
            reply = new_method_return(message, "s", (INTROSPECTION,))
        elif member == "Ping":
            reply = new_method_return(message)
        elif interface in (ITEM_INTERFACE, None) and member in ("Activate", "SecondaryActivate", "ContextMenu", "Scroll"):
            reply = new_method_return(message)
            callback = self.on_menu if member == "ContextMenu" else self.on_activate if member == "Activate" else None
        else:
            reply = new_error(message, "org.freedesktop.DBus.Error.UnknownMethod", "s", (f"No method {member}",))
        if not message.header.flags & 1:  # 1: the caller expects no reply
            self._router.send(reply)
        if callback is not None:
            callback()
