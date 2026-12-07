# 벨과사전 (테스트)

리디·봄툰·레진·미스터블루의 BL 웹툰을 태그와 키워드로 한 번에 찾는 사이트의 테스트 버전이에요.

- 서버 없이 `index.html`, `app.js`, `style.css`, `data.json`만으로 동작해요.
- 작품 데이터는 엑셀 DB에서 만들어요. 엑셀을 고친 뒤 이 폴더에서 다시 실행하세요.

```
python tools/export_data.py ../벨과사전_웹툰DB.xlsx data.json
```

- 로컬에서 보기: `python -m http.server 8791` 후 `http://localhost:8791`
- 찜과 '마음의 양식 같이 쓰기' 설정은 브라우저(localStorage)에만 저장돼요.
- 표지는 각 플랫폼의 공식 대표 이미지 주소를 출처와 함께 보여줘요. 19세 작품 표지는 쓰지 않아요.
