"""벨과사전_웹툰DB.xlsx → data.json

사용법 (bellsajeon-site 폴더에서):
    python tools/export_data.py ../벨과사전_웹툰DB.xlsx data.json
엑셀을 고친 뒤 다시 실행하면 사이트 데이터가 갱신돼요.
"""
import json
import sys

from openpyxl import load_workbook

CAT_KEYS = {"세계관·배경": "세계관", "관계 설정": "관계", "공 키워드": "공", "수 키워드": "수", "분위기·전개": "분위기"}


def split(v):
    return [x for x in (v or "").split(", ") if x]


def credits(wr, dr):
    """엑셀의 글/그림 칸 메모('(원작 ○○)', '(역할 미확인)')를 화면용 역할 목록으로 바꿔요."""
    import re
    wr, dr = (wr or "").strip(), (dr or "").strip()
    out, orig = [], ""
    m = re.search(r"\(원작 ([^)]+)\)", wr)
    if m:
        orig = m.group(1).strip()
        wr = wr.replace(m.group(0), "").strip()
    if "(역할 미확인)" in wr:
        out.append(["작가", wr.replace("(역할 미확인)", "").strip()])
    elif wr and dr and wr != dr:
        out += [["글", wr], ["그림", dr]]
    elif dr and not wr:
        out.append(["그림", dr])
    elif wr or dr:
        out.append(["글·그림", wr or dr])
    if orig:
        out.append(["원작", orig])
    return out


def main(src, out):
    wb = load_workbook(src, data_only=True)

    dic = [r for r in wb["통합태그사전"].iter_rows(min_row=2, values_only=True) if r[2]]
    hidden = [r[2] for r in dic if r[5] == "아니오"]
    cats = {}
    for r in dic:
        if r[5] == "예" and r[1] in CAT_KEYS:
            cats.setdefault(CAT_KEYS[r[1]], []).append({"t": r[2], "desc": r[3] or ""})

    syn, rev = {}, {}
    for r in wb["동의어"].iter_rows(min_row=2, values_only=True):
        if r[0] and r[1]:
            syn.setdefault(r[0], [])
            if r[1] not in syn[r[0]]:
                syn[r[0]].append(r[1])
            if r[0] != r[1]:
                lst = rev.setdefault(r[1], [])
                if r[0] not in [x[0] for x in lst]:
                    lst.append([r[0], r[2] or ""])

    plat = {}
    for r in wb["작품_플랫폼"].iter_rows(min_row=2, values_only=True):
        if r[0] and r[3]:
            plat.setdefault(r[0], []).append({"name": r[2], "url": r[3], "orig": r[4] or "", "price": r[5] or ""})

    works = []
    for r in wb["작품DB"].iter_rows(min_row=2, values_only=True):
        if not r[0]:
            continue
        works.append({
            "id": r[0], "t": r[1], "cr": credits(r[2], r[3]),
            "country": r[4] or "", "age": r[5] or "", "soft": r[6] or "", "st": r[7] or "",
            "y": str(r[8] or ""), "d": r[9] or "",
            "g": {"세계관": split(r[10]), "관계": split(r[11]), "공": split(r[12]), "수": split(r[13]), "분위기": split(r[14])},
            "end": split(r[15]),
            "cv": r[21] or r[19] or "", "cs": "제휴" if r[21] else (r[20] or ""),
            "em": r[23] or "", "ems": r[24] or "",
            "p": plat.get(r[0], []),
        })

    data = {"updated": "2026-12-07", "works": works, "cats": cats, "hidden": hidden, "syn": syn, "rev": rev}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(works)} works, {sum(len(v) for v in cats.values())} tags, {len(syn)} synonyms -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
