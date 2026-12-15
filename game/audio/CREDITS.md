# 게임 소리 출처 · 이용 조건

모든 효과음은 **CC0(퍼블릭 도메인)** 이라 상업적 이용 · 수정 · 재배포가 자유롭고 출처 표기 의무도 없습니다.
배경 음악은 AI 음악 생성 모델로 새로 만든 곡입니다. (2026-12-15 확인 · 정리)

게임에 넣을 때 앞뒤 빈 곳을 자르고, 최고점을 −1dBFS로 맞추고, 모노 128kbps MP3로 바꿨습니다.
소리마다의 크기는 `js/engine.js`의 `SFX` 표(v)에서 맞춥니다.

## 효과음 (`sfx/`)

| 파일 | 쓰는 곳 | 원본 | 만든 이 | 라이선스 |
| --- | --- | --- | --- | --- |
| `ok.mp3` | 맞힘 | Correct.wav — https://freesound.org/people/CogFireStudios/sounds/421002/ | CogFireStudios | CC0 |
| `combo.mp3` | 5콤보 · 피버 · 이벤트 | Short Success Sound Glockenspiel Treasure Video Game — https://freesound.org/people/FunWithSound/sounds/456965/ | FunWithSound | CC0 |
| `no.mp3` | 틀림 | Training Program, Incorrect1.aif — https://freesound.org/people/timgormly/sounds/181858/ | timgormly | CC0 |
| `win.mp3` | 판 끝(결과 창) | Level win.wav — https://freesound.org/people/Tuudurt/sounds/258142/ | Tuudurt | CC0 |
| `count.mp3` | 3 · 2 · 1 | beep.wav — https://freesound.org/people/jeckkech/sounds/391650/ | jeckkech | CC0 |
| `go.mp3` | 시작! | Interface Sounds `confirmation_004` — https://kenney.nl/assets/interface-sounds | Kenney | CC0 |
| `tick.mp3` | 남은 10초 째깍 | Menu Selection Click — https://freesound.org/people/NenadSimic/sounds/171697/ | NenadSimic | CC0 |
| `slap.mp3` | 미수거 스티커 · 날짜 도장 | Slap - Cartoony — https://freesound.org/people/AdminMP/sounds/383201/ | AdminMP | CC0 |
| `drop1~3.mp3` | 수거함에 '툭' · 벨트에서 떨어짐 | Impact Sounds `impactPunch_medium_000 · 001 · 004` — https://kenney.nl/assets/impact-sounds | Kenney | CC0 |
| `tap.mp3` | 단추 · 고르기 | Videogame Menu BUTTON CLICK — https://freesound.org/people/Christopherderp/sounds/342200/ | Christopherderp | CC0 |
| `step.mp3` | 손질 한 번 · 별 · 도감 +1 | Pop 4 — https://freesound.org/people/quatricise/sounds/789793/ | quatricise | CC0 |

CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

## 배경 음악 (`bgm/`)

### `rush.mp3`

- 분리배출 러시의 배경 음악. Google **Lyria 3.5**(fal.ai `google/lyria-3.5`)로 2026-12-15에 생성한 연주곡(사람 목소리 없음).
- 생성 문구: 마림바 · 피치카토 현악 · 우쿨렐레 · 글로켄슈필 · 박수, 밝고 통통 튀는 가족용 캐주얼 퍼즐 게임 음악, 장조.
- 곡 처음부터 66.1초까지 한 번 들려준 뒤 26.2~66.1초(20마디)를 이음매 없이 되풀이합니다(`engine.js`의 `loopStart` · `loopEnd`).
  파일 끝의 1초는 반복 지점 뒤 여유분입니다.

### `story.mp3`

- 서대문 새내기 일주일의 배경 음악. 같은 Lyria 3.5로 2026-12-15에 생성한 연주곡(사람 목소리 없음).
- 생성 문구: 어쿠스틱 기타 핑거피킹 · 부드러운 피아노 · 글로켄슈필 · 업라이트 베이스 · 브러시 드럼, 92BPM, 장조, 대화를 읽는 동안 깔리는 차분하고 따뜻한 일상 음악.
- 곡 처음부터 79.7초까지 한 번 들려준 뒤 37.9~79.7초(16마디)를 이음매 없이 되풀이합니다. 파일 끝의 1초는 반복 지점 뒤 여유분입니다.

### 이용 조건

- AI 생성 음악의 상업적 이용 조건은 생성 서비스(fal.ai · Google)의 이용 약관을 따릅니다.
