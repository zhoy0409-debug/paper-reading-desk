"""Install verified stable releases alongside the running portable edition."""
import hashlib
import json
import os
import re
import shutil
import ssl
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from http.client import IncompleteRead
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

REPO = "zhoy0409-debug/paper-reading-desk"
ASSET = "Reading-Desk-Windows-x64.exe"
LATEST = f"https://api.github.com/repos/{REPO}/releases?per_page=12"
MAX_DOWNLOAD = 350 * 1024 * 1024
APP = Path(__file__).resolve().parent
VERSION = (APP / "VERSION").read_text(encoding="ascii").strip()


def version(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{1,5}\.\d{1,5}\.\d{1,5}", value):
        raise ValueError("Invalid release version")
    return tuple(map(int, value.split(".")))


def official(url):
    parts = urlsplit(url)
    return parts.scheme == "https" and parts.hostname in {
        "api.github.com", "github.com", "release-assets.githubusercontent.com",
        "objects.githubusercontent.com", "github-releases.githubusercontent.com"
    } and not parts.username and not parts.password and parts.port in (None, 443)


class ReleaseRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not official(newurl):
            raise ValueError("Unexpected release host")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url):
    if not official(url):
        raise ValueError("Unexpected release URL")
    return build_opener(ReleaseRedirect()).open(Request(url, headers={"User-Agent": "Reading-Desk/" + VERSION}), timeout=45)


def retry_transfer(operation):
    for delay in (0.6, 2, None):
        try:
            return operation()
        except (URLError, TimeoutError, ConnectionError, ssl.SSLEOFError, IncompleteRead) as exc:
            reason = exc.reason if isinstance(exc, URLError) else exc
            transient = (exc.code in (408, 429, 500, 502, 503, 504) if isinstance(exc, HTTPError)
                         else isinstance(reason, (TimeoutError, ConnectionError, ssl.SSLEOFError, IncompleteRead)))
            if delay is None or not transient:
                raise
            time.sleep(delay)


def latest():
    with fetch(LATEST) as response:
        info = json.loads(response.read(1024 * 1024))
    # Releases before the native launcher use a different updater. Match the
    # newest stable application explicitly, independent of the legacy badge.
    releases = [r for r in info if not r["prerelease"] and not r["draft"]
                and re.fullmatch(r"v\d{1,5}\.\d{1,5}\.\d{1,5}", r["tag_name"])
                and any(a["name"] == ASSET for a in r["assets"])]
    if not releases:
        raise ValueError("No stable Windows release found")
    latest_release = max(releases, key=lambda r: version(r["tag_name"][1:]))
    return latest_release["tag_name"][1:], latest_release["assets"]


def release_asset(number, assets):
    url = f"https://github.com/{REPO}/releases/download/v{number}/{ASSET}"
    hits = [a for a in assets if a["name"] == ASSET and a["state"] == "uploaded"
            and a["browser_download_url"] == url and 0 < a["size"] <= MAX_DOWNLOAD]
    if len(hits) != 1 or not re.fullmatch(r"sha256:[0-9a-f]{64}", hits[0].get("digest") or ""):
        raise ValueError("Verified Windows package unavailable")
    return hits[0]


def stage_application(program, target, number):
    # Invoked only after an explicit install request, host, size and digest checks.
    subprocess.run([str(program), "--stage", str(target)], check=True, timeout=180,
                   cwd=target, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    if not all((target / n).is_file() for n in ("preview.py", "portable_update.py", "dist/index.html", "runtime/python.exe", "VERSION")):
        raise ValueError("Incomplete application bundle")
    if (target / "VERSION").read_text(encoding="ascii").strip() != number:
        raise ValueError("Bundle version mismatch")


def replace_when_available(source, target):
    # Windows can temporarily reject renaming a directory while one of its
    # newly extracted files is open, even after the ZIP and our handles close.
    for delay in (0.2, 0.5, 1, 2, 4, 6, None):
        try:
            os.replace(source, target)
            return
        except OSError as exc:
            if delay is None or getattr(exc, "winerror", None) not in (5, 32, 33):
                raise
            time.sleep(delay)


def mark(store, name, value):
    fd, tmp = tempfile.mkstemp(dir=store)
    try:
        with os.fdopen(fd, "w", encoding="ascii") as out:
            out.write(value)
        replace_when_available(tmp, store / name)
    finally:
        Path(tmp).unlink(missing_ok=True)


class Updater:
    def __init__(self, app=APP, root=None):
        root = root or os.environ.get("READING_DESK_PORTABLE")
        base = Path(root).resolve() if root else None
        self.store = Path(os.environ.get("READING_DESK_UPDATE_STORE") or base / ".reading-desk-updates").resolve() if base else None
        self.enabled = bool(base and (base / "portable_launcher.py").is_file()
                            and app in (base, self.store / VERSION))
        self.lock = threading.RLock()
        self.asset = None
        self.state = {"enabled": self.enabled, "current": VERSION, "phase": "idle"}

    def started(self):
        if self.enabled and (self.store / "pending").is_file() and (self.store / "pending").read_text().strip() == VERSION:
            mark(self.store, "active", VERSION)
            (self.store / "pending").unlink()

    def change(self, **changes):
        with self.lock:
            self.state.update(changes)

    def status(self):
        with self.lock:
            return dict(self.state)

    def begin(self, action):
        with self.lock:
            phase = self.state["phase"]
            if not self.enabled or phase in ("checking", "downloading", "verifying", "ready", "restarting"):
                return self.status()
            if action == "install" and (not self.asset or phase not in ("available", "error")):
                return self.status()
            self.change(phase="checking" if action == "check" else "downloading", received=0)
            threading.Thread(target=self.work, args=(action,), daemon=True).start()
            return self.status()

    def work(self, action):
        try:
            if action == "check":
                self.asset = None
                number, assets = retry_transfer(latest)
                newer = version(number) > version(VERSION)
                if newer:
                    self.asset = release_asset(number, assets)
                self.change(phase="available" if newer else "current", latest=number)
                return
            asset = self.asset
            with tempfile.TemporaryDirectory(dir=self.store) as staging:
                stage = Path(staging)
                program = stage / ASSET
                def download():
                    received = 0
                    digest = hashlib.sha256()
                    self.change(phase="downloading", received=0, total=asset["size"])
                    with fetch(asset["browser_download_url"]) as response, program.open("wb") as out:
                        while chunk := response.read(256 * 1024):
                            received += len(chunk)
                            if received > asset["size"]:
                                raise ValueError("Size mismatch")
                            digest.update(chunk)
                            out.write(chunk)
                            self.change(received=received)
                    if received < asset["size"]:
                        raise IncompleteRead(b"", asset["size"] - received)
                    return digest.hexdigest()

                downloaded_hash = retry_transfer(download)
                self.change(phase="verifying")
                if downloaded_hash != asset["digest"][7:]:
                    raise ValueError("Release verification failed")
                next_app = stage / "app"
                next_app.mkdir()
                number = self.state["latest"]
                stage_application(program, next_app, number)
                destination = self.store / number
                # An interrupted, already unpacked installation can be retried.
                previous = stage / "superseded"
                if destination.exists():
                    replace_when_available(destination, previous)
                try:
                    replace_when_available(next_app, destination)
                except OSError:
                    if previous.exists():
                        replace_when_available(previous, destination)
                    raise
                mark(self.store, "pending", number)
            self.change(phase="ready")
        except Exception as exc:
            print("Reading Desk update:", type(exc).__name__, str(exc), flush=True)
            self.change(phase="error", operation=action)

    def restart(self):
        with self.lock:
            if self.state["phase"] != "ready" or not self.enabled:
                return False
            self.change(phase="restarting")
            return True
