"""Every valid fixture parses and every invalid fixture is rejected by the generated Pydantic models.

Runs against the installed `elcode_contracts` package, so it also checks that the package installs.
"""

from pathlib import Path

import pytest
from pydantic import TypeAdapter, ValidationError

from elcode_contracts import OPERATION_MODELS, SCHEMA_MODELS, OperationType

REPO = Path(__file__).resolve().parents[2]
FIXTURES = REPO / "fixtures"
SCHEMAS = REPO / "schemas"


def _cases(kind: str) -> list[tuple[str, Path]]:
    return [
        (folder.name, path)
        for folder in sorted(FIXTURES.iterdir())
        for path in sorted((folder / kind).glob("*.json"))
    ]


def _id(case: tuple[str, Path]) -> str:
    return f"{case[0]}/{case[1].stem}"


def test_every_schema_has_a_model() -> None:
    names = {path.stem for path in SCHEMAS.glob("*.json")}
    assert names == set(SCHEMA_MODELS)


def test_every_operation_type_has_models() -> None:
    assert {member.value for member in OperationType} == set(OPERATION_MODELS)


@pytest.mark.parametrize("case", _cases("valid"), ids=_id)
def test_valid_fixture_parses(case: tuple[str, Path]) -> None:
    name, path = case
    TypeAdapter(SCHEMA_MODELS[name]).validate_json(path.read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", _cases("invalid"), ids=_id)
def test_invalid_fixture_is_rejected(case: tuple[str, Path]) -> None:
    name, path = case
    with pytest.raises(ValidationError):
        TypeAdapter(SCHEMA_MODELS[name]).validate_json(path.read_text(encoding="utf-8"))
