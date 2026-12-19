# 정뽀 BREAKEIP

정보처리기사 **실기 한정** 개인 학습 사이트입니다.

취업뽀개기 카페 주소 `breakjob`처럼 뜻을 영어로 옮긴 이름으로,
`break` + 정보처리기사 공식 영문 약자 `EIP`(Engineer Information Processing)를 붙였습니다.

## 구성

- 홈: 분야 목록, 학습 진도(localStorage)
- 이론: 자체 요약 Markdown 8개
- 플래시카드: 69개, 분야 필터, 아는 것/모르는 것 체크
- 퀴즈: 자체 제작 37문항, 정답·해설 확인, 점수와 오답 목록
- 검색: 이론/플래시카드/퀴즈 통합 검색

빌드 단계가 없는 정적 사이트입니다. Vercel이나 GitHub Pages에 그대로 올릴 수 있습니다.

## 데이터 원칙

- 원본 강의 PDF와 해설 원문은 포함하지 않습니다.
- 개념 설명은 자체 문장으로 요약했고, 퀴즈는 자체 제작 문항입니다.
- 데이터 파일은 `data/` 아래에 있습니다.
  - `data/theory/*.md` — 이론 요약 8개
  - `data/flashcards.json` — 플래시카드
  - `data/quiz.json` — 퀴즈
  - `data/taxonomy.json` — 분야/메뉴 분류

## 추후 데이터 보강 방법

1. 이론을 늘리려면 `data/theory/`에 Markdown 파일을 추가하고
   `data/taxonomy.json`의 `supplements`에 항목을 추가합니다.
2. 플래시카드는 `data/flashcards.json`에
   `{id, category, front, back}` 형식으로 추가합니다.
3. 퀴즈는 `data/quiz.json`에
   `{id, category, question, answer, explanation}` 형식으로 추가합니다.
4. 새 분야를 만들면 `data/taxonomy.json`의 `categories`에도 추가합니다.

개수는 사이트가 데이터 파일에서 자동으로 세므로, HTML을 고칠 필요가 없습니다.

## 로컬 실행

```bash
python3 -m http.server 8000
# http://localhost:8000 접속
```

파일을 직접 열면(`file://`) 브라우저 보안 정책 때문에 JSON/Markdown 로딩이 막힐 수 있습니다.
