"""The tests run with a home folder of their own (conftest.py), so nothing they write lands in the person's folders."""

from pathlib import Path

from app import ffmpeg_fetch as ff
from app.core import config
from tests.conftest import STAND_IN_HOME


def _inside(path: Path) -> bool:
    return STAND_IN_HOME == path.resolve() or STAND_IN_HOME in path.resolve().parents


def test_the_home_folder_and_the_per_user_folders_are_the_stand_in():
    assert _inside(Path.home())
    assert _inside(config.platform_data_dir())
    assert _inside(ff.folder())


def test_the_data_folder_read_at_import_is_inside_the_stand_in():
    from app.localgen import paths

    if not _inside(paths.DATA_DIR):
        assert paths.DATA_DIR == config.data_dir() and config.data_dir_source() != "default", "the data folder read at import is the person's own"
