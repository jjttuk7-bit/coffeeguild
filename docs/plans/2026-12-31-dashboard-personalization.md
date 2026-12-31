# Dashboard Personalization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 사용자가 대시보드에서 최근 작업을 즉시 이어 하고 다음 커피 작업을 명확히 선택할 수 있게 한다.

**Architecture:** 기존 `DashboardView`가 전달받는 로컬 데이터 배열을 하나의 최근 작업 표시 모델로 변환한다. 기록 ID와 대상 화면을 함께 보존해 기존 `App`의 `onOpen` 라우팅을 재사용하고, 새 저장 구조나 인증은 추가하지 않는다.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vite, localStorage 기반 기존 상태 모델

---

### Task 1: 최근 작업 표시 모델 정리

**Files:**
- Modify: `src/components/DashboardView.tsx`
- Reference: `src/types/guild.ts`

**Step 1: 현재 데이터 구조 확인**

`Recipe`, `CuppingSession`, `CostPreset`, `RoastLog`의 날짜·제목·ID 필드를 확인하고 공통 표시 모델을 정의한다.

**Step 2: 공통 최근 작업 모델 구현**

각 데이터 배열을 `{ id, type, title, detail, date, target, subTab, itemId }` 형태로 변환하고 날짜 내림차순으로 정렬한다.

**Step 3: 빈 데이터 처리**

기록이 전혀 없을 때 대표 카드에 첫 레시피 작성 안내를 표시한다.

**Step 4: 타입 검사**

Run: `npm run lint`

Expected: TypeScript 오류 없이 통과

### Task 2: 대시보드 상단을 ‘이어서 하던 작업’ 중심으로 재구성

**Files:**
- Modify: `src/components/DashboardView.tsx`

**Step 1: 대표 작업 카드 구성**

가장 최근 작업을 큰 카드로 표시하고 작업 유형, 제목, 상세 정보, 마지막 사용 시점을 보여준다.

**Step 2: 계속하기 액션 연결**

대표 카드와 보조 카드의 클릭 액션이 정확한 `itemId`를 `onOpen`에 전달하도록 연결한다.

**Step 3: 반응형 레이아웃 적용**

모바일에서는 세로 목록, 데스크톱에서는 대표 카드와 보조 기록을 나란히 배치한다.

### Task 3: 추천 작업과 자주 쓰는 프로그램 우선순위 개선

**Files:**
- Modify: `src/components/DashboardView.tsx`

**Step 1: 추천 작업 결정 로직 정리**

기록 보유 상태에 따라 첫 레시피 → 커핑 → 기록 비교 순서로 다음 작업을 계산한다.

**Step 2: 추천 문구와 액션 단일화**

추천 영역에는 한 가지 행동만 강조하고 해당 프로그램으로 바로 이동하게 한다.

**Step 3: 프로그램 카드 재배치**

레시피·커핑·원가·로스팅·매장 운영을 일관된 도구 카드로 표시하고 기존 스타일과 접근성 속성을 유지한다.

### Task 4: 인사이트와 빈 상태 점검

**Files:**
- Modify: `src/components/DashboardView.tsx`

**Step 1: 인사이트 계산 확인**

평균 만족도, 주력 추출 도구, 평균 커핑 점수, 대표 향미가 현재 데이터와 일치하는지 확인한다.

**Step 2: 데이터 부족 상태 개선**

각 인사이트 값이 없을 때 `—`와 다음 행동 안내가 자연스럽게 보이도록 한다.

**Step 3: 접근성 확인**

버튼 라벨, 포커스 스타일, 아이콘 보조 텍스트를 점검한다.

### Task 5: 통합 검증 및 커밋

**Files:**
- Modify: `src/components/DashboardView.tsx`

**Step 1: 린트 실행**

Run: `npm run lint`

Expected: exit code 0

**Step 2: 프로덕션 빌드 실행**

Run: `npm run build`

Expected: Vite build succeeds

**Step 3: diff 검사**

Run: `git diff --check`

Expected: whitespace 오류 없음

**Step 4: 커밋**

```bash
git add src/components/DashboardView.tsx
git commit -m "feat: personalize dashboard work flow"
```
