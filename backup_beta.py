"""Create a checked, consistent SQLite backup of each SaveSense beta database."""
import argparse
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4


def snapshot(source, destination, *, remove_sessions=False):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as current:
        with closing(sqlite3.connect(destination)) as copy:
            current.backup(copy, pages=128)
            if remove_sessions:
                with copy:
                    copy.execute("DELETE FROM sessions")
            if copy.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
                raise ValueError(f"SQLite consistency check failed for {source.name}.")


def backup_beta(source, destination):
    source = source.resolve(strict=True)
    destination = destination.resolve()
    if destination == source or destination.is_relative_to(source):
        raise ValueError("Choose a backup destination outside the live beta directory.")
    destination.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    final = destination / f"savesense-beta-{stamp}-{uuid4().hex[:8]}"
    with TemporaryDirectory(prefix=".savesense-backup-", dir=destination) as staging:
        output = Path(staging) / "snapshot"
        accounts = output / "accounts.sqlite3"
        snapshot(source / accounts.name, accounts, remove_sessions=True)
        with closing(sqlite3.connect(accounts)) as db:
            user_ids = [row[0] for row in db.execute("SELECT id FROM users")]
        for user_id in user_ids:
            if not re.fullmatch(r"[a-f0-9]{32}", user_id):
                raise ValueError("Unexpected account ID in the beta database.")
            relative = Path("libraries") / user_id / "savesense.sqlite3"
            library = source / relative
            if library.is_file():
                snapshot(library, output / relative)
        output.rename(final)
    return final


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="Live beta data directory")
    parser.add_argument("--destination", type=Path, required=True, help="Directory for backup snapshots")
    args = parser.parse_args()
    try:
        print(backup_beta(args.source, args.destination))
    except (OSError, ValueError, sqlite3.Error) as error:
        parser.exit(1, f"SaveSense backup failed: {error}\n")
