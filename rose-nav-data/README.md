# ROSE-Nav Data

**[연구 소개](https://kante2.github.io/ROSE_Nav/) · [데이터셋 열기](https://kante2.github.io/ROSE_Nav/rose-nav-data/) · [정책별 성능](https://kante2.github.io/ROSE_Nav/rose-nav-data/#results) · [확장 평가표](https://kante2.github.io/ROSE_Nav/rose-nav-data/evaluation.html)**

ROSE-Nav와 네 가지 비교 정책을 두 실내 시뮬레이션 환경에서 평가했습니다. 연구 소개 페이지의 30개 질의 실험과 구분해 이 페이지는 58개 질의를 사용한 확장 실험을 다룹니다. 수량 추정(Q1), 물체 찾기(Q2), 순차 이동(Q3)에 사용한 영어 질의와 시행별 결과를 내려받을 수 있습니다. 웹페이지에서 같은 질의와 시드로 정책을 바꾸며 주행 경로와 시간별 관측 범위를 비교할 수 있습니다.

*ROSE-Nav Data contains English navigation queries, scored trials, performance metrics and replay trajectories for five policies in two simulated homes. These are research experiments on two development environments from the [CMU VLN Challenge](https://www.ai-meets-autonomy.com/cmu-vln-challenge).*

[![ROSE-Nav Data와 실내 주행 경로](preview.png)](https://kante2.github.io/ROSE_Nav/rose-nav-data/)

## 데이터 파일

| 다운로드 | 행 단위 | 주요 열 |
| --- | --- | --- |
| [questions.csv](https://kante2.github.io/ROSE_Nav/rose-nav-data/data/questions.csv) | 환경과 과제별 질의 58개 | question_id, tag, scene, task, query, trials, common_trials |
| [trials.csv](https://kante2.github.io/ROSE_Nav/rose-nav-data/data/trials.csv) | 채점된 시행 1,084회 | id, question_id, policy, seed, common, 과제별 결과 |
| [metrics.csv](https://kante2.github.io/ROSE_Nav/rose-nav-data/data/metrics.csv) | 9개 집계 범위와 2개 성공 기준의 지표 2,430행 | scope, weighting, criterion, task, policy, metric, mean, seed_sd, valid_groups |

세 파일은 UTF-8 CSV입니다. questions와 trials는 question_id로 결합합니다. 버전이나 환경이 다르면 동일 문장도 별도 질의로 셉니다. 영어 문장은 57개입니다. 빈 값은 해당 사항이 없거나 계산에 필요한 정보가 없는 경우입니다. 0은 유효한 값입니다.

## 실험 구성

| 환경 | 버전 | Q1 수량 추정 | Q2 물체 찾기 | Q3 순차 이동 | 질의 합계 | 채점 시행 | 공통 시행 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 + v48 | 8 | 10 | 9 | **27** | 491 | 480 |
| Home Building 2 | v39 + v49 | 10 | 11 | 10 | **31** | 593 | 585 |
| **전체** | | **18** | **21** | **19** | **58** | **1,084** | **1,065** |

<details>
<summary>버전별 상세 보기</summary>

| 환경 | 버전 | Q1 | Q2 | Q3 | 질의 합계 | 채점 시행 | 공통 시행 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 | 4 | 6 | 5 | 15 | 371 | 360 |
| Home Building 1 | v48 | 4 | 4 | 4 | 12 | 120 | 120 |
| Home Building 2 | v39 | 6 | 7 | 6 | 19 | 474 | 470 |
| Home Building 2 | v49 | 4 | 4 | 4 | 12 | 119 | 115 |

</details>

- 정책은 SysNav, Frontier, Room, Hull, ROSE-Nav R2입니다. 데이터 파일에서 ROSE-Nav R2는 room_hull_R2로 표기합니다.
- 기존 질의(v38·v39)는 시드 0~4, 신규 질의(v48·v49)는 시드 3·4를 사용했습니다. **신규 질의는 ROSE-Nav 예비 실험에서 선별했습니다.** 정책 간 비교를 해석할 때 이 선별 과정과 서로 다른 시드 수를 고려하세요. 기존 질의와 신규 질의는 각각 base, added로 따로 비교할 수 있습니다.
- 개별 버전은 시드별 평균과 표본 표준편차를 제공합니다. 통합 범위는 다섯 정책 모두에서 채점된 환경·과제·질의·시드 조합만 사용합니다. trials.csv에서 common이 True인 행을 고르면 됩니다. 질의마다 같은 가중치를 주고, 조건부 지표는 분자와 분모에 같은 시행 가중치를 적용합니다. 총 19회는 개별 버전에서만 집계했습니다.
- 이 자료는 두 개발 환경에서 수행한 자체 연구 결과입니다. 다른 환경과 공식 대회 평가로 일반화할 때는 추가 검증이 필요합니다.

## 시행별 열과 평가 기준

| 열 | 의미 |
| --- | --- |
| gt, pred, valid_response, correct, abs_err, tau | Q1 정답 수량, 응답 수량, 응답 유효 여부, 정답 여부, 절대 오차, 응답 시간(초). 미응답·무효 응답의 시간은 600초로 처리합니다. |
| s_near, s_strict | Q2·Q3의 600초 내 성공 여부입니다. near는 2m 이내의 근접 성공을 포함하며 strict는 기존 정답 판정만 반영합니다. |
| path_length_m, elapsed_s | Q2·Q3 이동 거리(m)와 경과 시간(초)입니다. 성공한 시행만 AT에 반영합니다. |
| loc, distance | Q2에서 600초 이내 최초 제출 위치의 0.5m 이내 성공 여부와 가장 가까운 허용 물체 중심까지의 3D 거리(m)입니다. |
| first_near, first_strict, entry | Q3 첫 단계 성공 여부와 첫 목표 방 진입 시간(초)입니다. 방 밖에서 출발한 시행만 진입 시간을 평가하고 미진입은 600초입니다. |
| ofc_pct, coverage, auc | 전체 경로 기준 기존 OFC, 과제별 OFC(T), 시간으로 정규화한 AUC입니다. 모두 0~100 단위입니다. |

OFC(T)와 AUC는 관측 기회를 측정합니다. Q1·Q2는 탐사 구간 최대 420초, Q3는 두 단계 합산 최대 600초를 사용합니다. 여러 물체 중 하나가 허용되면 단계별 AUC가 가장 큰 후보를 택합니다. 정답 외곽점이 없는 질의는 관측 지표에서 제외합니다. 자세한 산식과 측정 조건은 확장 평가표의 **계산 기준**에서 확인할 수 있습니다.

## 주행 경로

[주행 재생](https://kante2.github.io/ROSE_Nav/rose-nav-data/#replay)에서 과제, 시드, 정책을 선택하고 **경로 CSV**를 누르면 상대 시각(초)과 평면 좌표(m)를 받습니다. 웹페이지의 분홍 점은 재생 위치, 흰 점은 출발 위치입니다. 위치 표본의 마지막 시각은 실제 응답·완료 시각과 다를 수 있습니다.

시각화용 routes 폴더에는 질의별 JSON이 있습니다. 시행 id에 대응하는 각 표본은 [상대 시각(0.01초), x(cm), y(cm)]이며 정지 구간에서는 양 끝 표본을 유지합니다. data/evaluation.json의 curve는 [시간(초), 관측 비율 증가량(%p)]입니다. 지도는 두 홈빌딩의 실내 점군을 시각화용으로 축소한 것입니다.
