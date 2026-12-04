from tests.conftest import signup

DAY = "2027-01-01"

FULL = {
    "diary": "새해 첫날. 해돋이 보러 감.",
    "mood": 4,
    "tomorrow_task": "단어 50개",
    "activities": [
        {"category": "공부", "amount": 1.5, "unit": "시간", "memo": "정처기 실기"},
        {"category": "운동", "amount": 30, "unit": "개", "memo": "팔굽혀펴기"},
    ],
}


def test_get_missing_entry(client, auth):
    assert client.get(f"/api/entries/{DAY}", headers=auth).status_code == 404


def test_create_and_get(client, auth):
    res = client.put(f"/api/entries/{DAY}", json=FULL, headers=auth)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["date"] == DAY
    assert body["mood"] == 4
    assert [a["category"] for a in body["activities"]] == ["공부", "운동"]

    got = client.get(f"/api/entries/{DAY}", headers=auth).json()
    assert got["diary"] == FULL["diary"]
    assert got["activities"][0]["amount"] == 1.5


def test_update_replaces_activities(client, auth):
    client.put(f"/api/entries/{DAY}", json=FULL, headers=auth)
    # 못 한 날: 0 + 이유
    update = {"diary": "수정", "mood": 2, "activities": [
        {"category": "영어", "amount": 0, "unit": "분", "memo": "야근해서 못 함"},
    ]}
    body = client.put(f"/api/entries/{DAY}", json=update, headers=auth).json()
    assert body["diary"] == "수정"
    assert body["tomorrow_task"] == ""
    assert len(body["activities"]) == 1
    assert body["activities"][0]["amount"] == 0
    assert body["activities"][0]["memo"] == "야근해서 못 함"


def test_validation(client, auth):
    assert client.put(f"/api/entries/{DAY}", json={"mood": 6}, headers=auth).status_code == 422
    bad = {"activities": [{"category": "공부", "amount": -1}]}
    assert client.put(f"/api/entries/{DAY}", json=bad, headers=auth).status_code == 422
    assert client.put("/api/entries/2027-13-01", json={}, headers=auth).status_code == 422


def test_list_for_calendar(client, auth):
    client.put("/api/entries/2027-01-01", json=FULL, headers=auth)
    client.put("/api/entries/2027-01-03", json={"mood": 3}, headers=auth)
    client.put("/api/entries/2027-02-01", json={"diary": "2월"}, headers=auth)

    res = client.get("/api/entries", params={"from": "2027-01-01", "to": "2027-01-31"}, headers=auth)
    assert res.status_code == 200
    rows = res.json()
    assert [r["date"] for r in rows] == ["2027-01-01", "2027-01-03"]
    assert rows[0] == {"date": "2027-01-01", "mood": 4, "has_diary": True, "activity_count": 2}
    assert rows[1]["has_diary"] is False and rows[1]["activity_count"] == 0


def test_list_range_checks(client, auth):
    params = {"from": "2027-02-01", "to": "2027-01-01"}
    assert client.get("/api/entries", params=params, headers=auth).status_code == 400
    params = {"from": "2027-01-01", "to": "2029-01-01"}
    assert client.get("/api/entries", params=params, headers=auth).status_code == 400


def test_delete(client, auth):
    client.put(f"/api/entries/{DAY}", json=FULL, headers=auth)
    assert client.delete(f"/api/entries/{DAY}", headers=auth).status_code == 204
    assert client.get(f"/api/entries/{DAY}", headers=auth).status_code == 404
    assert client.delete(f"/api/entries/{DAY}", headers=auth).status_code == 404


def test_users_are_isolated(client, auth):
    client.put(f"/api/entries/{DAY}", json=FULL, headers=auth)
    other = signup(client, "other@example.com")
    assert client.get(f"/api/entries/{DAY}", headers=other).status_code == 404
    rows = client.get("/api/entries", params={"from": DAY, "to": DAY}, headers=other).json()
    assert rows == []
    # 같은 날짜에 다른 사용자도 자기 기록을 만들 수 있음 (유저별 unique)
    assert client.put(f"/api/entries/{DAY}", json={"mood": 1}, headers=other).status_code == 200


def test_recent_categories(client, auth):
    client.put("/api/entries/2027-01-01", json=FULL, headers=auth)
    client.put("/api/entries/2027-01-02", json={"activities": [
        {"category": "영어", "amount": 20, "unit": "분"},
        {"category": "공부", "amount": 2, "unit": "시간"},
    ]}, headers=auth)
    cats = client.get("/api/categories", headers=auth).json()
    # 최근 사용 순: 1/2에 쓴 것들이 먼저, 운동(1/1)이 마지막
    assert cats[-1] == {"category": "운동", "unit": "개"}
    assert {"category": "영어", "unit": "분"} in cats[:2]
    assert len(cats) == 3
