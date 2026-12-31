import re

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from cilas import api, cli, config

DATE = "2025-11-12"


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    """Run the real pipeline into a temporary folder, so data/ is never touched."""
    folder = tmp_path_factory.mktemp("data")
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(config, "DATA_DIR", folder)
        patch.setattr(config, "DB_PATH", folder / "cilas.duckdb")
        cli.run()
        yield TestClient(api.app)


@pytest.fixture
def report(client, capsys):
    cli.report(pd.Timestamp(DATE))
    return capsys.readouterr().out


def test_summary_matches_cli_report(client, report):
    s = client.get("/api/summary").json()
    assert f"{s['added_bookings']} ({s['completed_visits']} completed)" in report
    assert f"{s['double_booked_days']} of {s['clinician_days']} clinician-days" in report
    assert f"{s['brier_model']:.4f} (base rate alone: {s['brier_base_rate']:.4f})" in report
    overtime = report.split("Overtime on")[1].split("Ever")[0]
    assert re.search(r"realized\s+(\S+)", overtime)[1] == f"{s['overtime_rate']:.1%}"
    behind = report.split("Ever 90+")[1]
    assert re.search(r"realized\s+(\S+)", behind)[1] == f"{s['behind_90_rate']:.1%}"
    assert sum(w["recovered_visits"] for w in s["weekly"]) == s["completed_visits"]
    assert sum(w["clinic_days"] for w in s["weekly"]) == len(s["dates"])
    assert DATE in s["dates"]


def test_triage_matches_cli_report(client, report):
    lines = []
    for day in client.get("/api/triage", params={"date": DATE}).json()["clinicians"]:
        lines.append(
            f"{day['clinician_id']} {len(day['slots'])} "
            f"{day['overtime_before']:.1%} {day['overtime_after']:.1%}"
        )
        lines += [f"{s['start_time']} {s['risk']:.0%}" for s in day["slots"] if s["double_book"]]
    expected = []
    for line in report.split("Triage for")[1].splitlines()[1:]:
        if day := re.search(r"(C\d+) .*?(\d+) booked, overtime risk (\S+) -> ([\d.]+%)", line):
            expected.append(" ".join(day.groups()))
        elif slot := re.search(r"double-book (\S+) .* (\S+)$", line):
            expected.append(" ".join(slot.groups()))
    assert len(expected) > 12 and any(line[0].isdigit() for line in expected)
    assert lines == expected


def test_bad_dates_and_read_only(client):
    assert client.get("/api/triage", params={"date": "2025-11-15"}).status_code == 404
    assert client.get("/api/triage", params={"date": "nope"}).status_code == 422
    assert client.post("/api/summary").status_code == 405


def test_cors_allows_only_the_dashboard(client):
    def allowed(origin):
        response = client.get("/api/summary", headers={"Origin": origin})
        return response.headers.get("access-control-allow-origin")

    assert allowed("http://localhost:3000") == "http://localhost:3000"
    assert allowed("http://example.com") is None
