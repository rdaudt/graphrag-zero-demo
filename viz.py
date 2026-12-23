"""Sends one event to the viewer. Blocking on purpose: once you step past a
viz() line in the debugger, the viewer already has the event.
Does nothing if the viewer is not running.
Run the script with --step to pause after each event until Enter is pressed."""
import json
import sys
import urllib.request

URL = "http://127.0.0.1:8765/event"
STEP = "--step" in sys.argv
_opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # never proxy localhost


def viz(kind, **data):
    body = json.dumps({"kind": kind, **data}).encode()
    try:
        _opener.open(urllib.request.Request(URL, data=body), timeout=1).close()
    except OSError:
        pass
    if STEP:
        input(f"[{kind}] Press Enter to continue...")
