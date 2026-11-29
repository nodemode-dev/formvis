"""Moving the library to a folder that already holds projects of the same names keeps every one of them."""

from app.core import config


def test_a_move_into_a_folder_with_the_same_names_keeps_each_project(client, tmp_path, monkeypatch):
    monkeypatch.delenv("FORMVIS_LIBRARY_DIR", raising=False)
    old = config.projects_dir()
    old.mkdir(parents=True, exist_ok=True)
    (old / "Poster.fvd").write_bytes(b"from this computer")
    new = tmp_path / "Shared"
    new.mkdir()
    (new / "Poster.fvd").write_bytes(b"first")
    (new / "Poster (moved).fvd").write_bytes(b"second")
    r = client.put("/api/projects/folder", json={"folder": str(new), "move": True})
    assert r.status_code == 200 and r.json()["moved"] == 1
    assert {p.name: p.read_bytes() for p in new.iterdir()} == {
        "Poster.fvd": b"first", "Poster (moved).fvd": b"second", "Poster (moved 2).fvd": b"from this computer"}
    assert not (old / "Poster.fvd").exists()
