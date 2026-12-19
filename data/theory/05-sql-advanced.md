# SQL 심화 보완

## 1. SQL 분류
- **DDL**: CREATE, ALTER, DROP, TRUNCATE. 구조 정의
- **DML**: SELECT, INSERT, UPDATE, DELETE. 데이터 조작
- **DCL**: GRANT, REVOKE. 권한 제어
- **TCL**: COMMIT, ROLLBACK, SAVEPOINT. 트랜잭션 제어

시험 함정: TRUNCATE는 구조는 남기고 데이터를 빠르게 비운다. DROP은 테이블 자체를 제거한다.

## 2. SELECT 실행 순서 개념
작성 순서와 실제 처리 순서를 구분해야 한다.
FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY

- **WHERE**: 그룹화 전 행 조건
- **HAVING**: 그룹화 후 집계 조건
- **ORDER BY**: 정렬. ASC 오름차순, DESC 내림차순
- **DISTINCT**: 중복 제거

## 3. 집계 함수
- COUNT: 개수. COUNT(*)는 NULL 포함 행 수, COUNT(열)은 NULL 제외
- SUM: 합계
- AVG: 평균. NULL은 제외하고 계산되는 경우가 많다.
- MAX / MIN: 최대 / 최소
- GROUP BY와 함께 쓰면 그룹별 집계가 된다.

## 4. 조인
- **INNER JOIN**: 양쪽 모두 조건이 맞는 행만
- **LEFT OUTER JOIN**: 왼쪽 테이블 행을 모두 유지
- **RIGHT OUTER JOIN**: 오른쪽 테이블 행을 모두 유지
- **FULL OUTER JOIN**: 양쪽 행을 모두 유지
- **CROSS JOIN**: 모든 조합. 카티션 프로덕트
- **SELF JOIN**: 같은 테이블을 자기 자신과 조인

시험 함정: OUTER JOIN에서 NULL이 생기는 쪽을 정확히 봐야 한다.

## 5. 서브쿼리
- **스칼라 서브쿼리**: 하나의 값 반환
- **IN 서브쿼리**: 목록 중 하나와 일치
- **EXISTS 서브쿼리**: 존재 여부 확인
- **ALL**: 모든 값과 비교해 참이어야 한다.
- **ANY / SOME**: 하나라도 참이면 참이다.
- 상관 서브쿼리: 바깥 쿼리의 값을 참조한다.

주의: 서브쿼리 결과가 NULL을 포함하면 NOT IN 결과가 예상과 달라질 수 있다.

## 6. 윈도우 함수
행들을 그룹으로 묶어 집계하되, 원래 행을 유지하면서 순위나 누적값을 계산한다.
- **ROW_NUMBER()**: 중복 없이 순번 부여
- **RANK()**: 동순위 다음 순위를 건너뛴다. 예: 1, 1, 3
- **DENSE_RANK()**: 동순위 다음 순위를 건너뛰지 않는다. 예: 1, 1, 2
- **PARTITION BY**: 윈도우를 나눌 그룹 지정
- **ORDER BY**: 윈도우 안 정렬 기준

## 7. 뷰, 인덱스, 트리거, 프로시저
- **뷰(View)**: SELECT 결과를 가상 테이블처럼 사용한다. 보안과 단순화에 유리
- **인덱스(Index)**: 검색 속도 향상. 변경 작업에는 비용이 든다.
- **트리거(Trigger)**: INSERT, UPDATE, DELETE 같은 이벤트가 발생하면 자동 실행된다.
- **프로시저(Procedure)**: 저장된 SQL 로직을 호출해 실행한다.
- **함수(Function)**: 값을 반환하는 저장 로직. SELECT 안에서 호출되는 경우가 많다.

시험 함정: 트리거는 직접 호출이 아니라 이벤트로 자동 실행된다.

## 8. 제약조건
- PRIMARY KEY: 기본키
- FOREIGN KEY: 외래키
- UNIQUE: 중복 불가
- NOT NULL: NULL 불가
- CHECK: 조건 검사
- DEFAULT: 기본값

외래키 옵션:
- ON DELETE CASCADE: 부모 삭제 시 자식도 삭제
- ON DELETE SET NULL: 부모 삭제 시 외래키를 NULL로 변경
- ON DELETE RESTRICT / NO ACTION: 참조가 있으면 삭제 제한

## 9. NULL 처리
- NULL은 값이 없거나 알 수 없음을 뜻한다.
- NULL과 비교할 때는 `= NULL`이 아니라 `IS NULL`을 쓴다.
- NULL이 포함된 산술 연산 결과는 보통 NULL이다.
- COALESCE는 NULL을 다른 값으로 바꿀 때 쓴다.

## 10. 자주 나오는 SQL 함정
- 문자열 비교에서 따옴표 사용
- LIKE 패턴: `%`는 여러 글자, `_`는 한 글자
- BETWEEN은 양 끝값을 포함한다.
- IN 목록과 OR 조건의 동등성
- COUNT(*)와 COUNT(열)의 차이
- GROUP BY에 없는 열을 SELECT에 바로 쓰면 오류가 날 수 있다.
