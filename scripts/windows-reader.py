"""Build the Windows reader with uncompressed .NET manifest resources."""
import argparse
import hashlib
import os
import re
import subprocess
from pathlib import Path, PurePosixPath
from shutil import copyfile, copyfileobj
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from web_assets import assemble

ROOT = Path(__file__).resolve().parents[1]
CSC = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
# Selected files of the verified CPython 3.14.10 embedded x64 runtime.
# The installed copy may also contain caches, a customized ._pth and a GUI stub.
RUNTIME_FILES_SHA256 = "61b04a46c4c806a929ed453ce540353c1294f1628d547e027ec74e385ad7db28"
FILES = ("start.cmd", "VERSION", "portable_launcher.py", "portable_update.py", "preview.py",
         "reading_questions.py", "reading_providers.py", "public_literature.py",
         "THIRD-PARTY.md", "README.md", "README.en.md", "README.zh-CN.md")


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.digest()


def runtime_files(source, destination):
    files = sorted(p for p in source.iterdir() if p.name in ("python.exe", "python314.zip", "LICENSE.txt")
                   or p.suffix in (".pyd", ".dll"))
    fingerprint = hashlib.sha256(b"".join(p.name.encode("ascii") + digest(p) for p in files))
    if fingerprint.hexdigest() != RUNTIME_FILES_SHA256:
        raise ValueError("Expected verified CPython 3.14.10 embedded x64 runtime files")
    destination.mkdir()
    for path in files:
        if path.name != "python314.zip":
            copyfile(path, destination / path.name)
    # These .pyc files are the interpreter's original standard library.
    # Expand the existing library read-only; no archive is created or shipped.
    with ZipFile(source / "python314.zip", "r") as lib:
        for item in lib.infolist():
            part = PurePosixPath(item.filename)
            if part.is_absolute() or ".." in part.parts or "\\" in item.filename or ":" in item.filename:
                raise ValueError("Invalid runtime path")
            if item.is_dir():
                continue
            target = destination / "python314" / part
            target.parent.mkdir(exist_ok=True, parents=True)
            with lib.open(item) as src, target.open("xb") as dst:
                copyfileobj(src, dst)
    (destination / "python314._pth").write_bytes(b"python314\r\n.\r\n..\r\n")


def build(runtime, folder, output):
    runtime, folder, output = runtime.resolve(), folder.resolve(), output.resolve()
    if folder.exists() or output.exists() or folder in output.parents or output.suffix.lower() != ".exe":
        raise ValueError("Choose a new reader folder and a separate new .exe path")
    version = (ROOT / "VERSION").read_text(encoding="ascii").strip()
    if not re.fullmatch(r"\d{1,4}\.\d{1,4}\.\d{1,4}", version):
        raise ValueError("Expected a three-part reader version")
    if not CSC.is_file():
        raise OSError("Windows x64 .NET Framework compiler unavailable")
    output.parent.mkdir(exist_ok=True, parents=True)
    folder.mkdir(parents=True)
    runtime_files(runtime, folder / "runtime")
    for path in [ROOT / s for s in FILES] + list((ROOT / "docs/guide").glob("*")) + list((ROOT / "docs/film").glob("poster-*.webp")):
        if path.is_file():
            target = folder / path.relative_to(ROOT)
            target.parent.mkdir(exist_ok=True, parents=True)
            copyfile(path, target)
    assemble(folder / "dist")
    manifest, flags = [], []
    for path in sorted(folder.rglob("*")):
        if not path.is_file():
            continue
        name = path.relative_to(folder).as_posix()
        if not re.fullmatch(r"[-A-Za-z0-9_./@+]+", name) or path.suffix.lower() == ".zip" or "__pycache__" in path.parts:
            raise ValueError(f"Unexpected resource {name}")
        manifest.append(f"{digest(path).hex()}\t{name}\n")
        flags.append(f'/resource:"{path.relative_to(folder)}",{name}')
    with TemporaryDirectory(dir=output.parent) as work:
        stage = Path(work)
        (stage / "files.txt").write_text("".join(manifest), encoding="ascii", newline="\n")
        (stage / "version.cs").write_text(
            f'[assembly: System.Reflection.AssemblyVersion("{version}.0")]\n', encoding="ascii")
        flags += [f'/resource:"{stage / "files.txt"}",files.txt', f'/out:"{stage / "Reader.exe"}"',
                  f'"{stage / "version.cs"}"', f'"{ROOT / "scripts/windows-reader.cs"}"']
        rsp = stage / "build.rsp"
        rsp.write_text("\n".join(flags) + "\n", encoding="utf-8-sig")
        subprocess.run([str(CSC), "/nologo", "/target:exe", "/optimize+", "/platform:x64",
                        "/codepage:65001", "@" + str(rsp)], cwd=folder, check=True)
        (stage / "Reader.exe").rename(output)
    print(f"Reading Desk {version}, {len(manifest)} uncompressed files, {output.stat().st_size} bytes")
    print(f"SHA256 {digest(output).hex()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("runtime", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.runtime, args.folder, args.output)
