# Coffee Guild Product Structure Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 기능을 나열하는 화면에서 벗어나 사용자가 시작·입력·결과·다음 행동을 자연스럽게 따라가는 전문 커피 작업대로 전체 제품 구조를 재정렬한다.

**Architecture:** 기존 상태와 라우팅은 유지하고, `App`의 네비게이션을 작업 시작·내 기록·길드·매장이라는 정보 구조로 재배치한다. 반복되는 화면 헤더와 작업 단계 표현은 공통 UI 컴포넌트로 추출하고, 레시피 화면을 기준 패턴으로 삼아 다른 프로그램에 점진적으로 적용한다.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vite, 기존 localStorage 상태 모델

---

### Task 1: 공통 작업대 UI 컴포넌트 추가

**Files:**
- Create: `src/components/WorkspaceShell.tsx`
- Create: `src/components/WorkspaceStepBar.tsx`
- Modify: `src/App.tsx`

**Steps:**
1. 공통 화면 제목·설명·주요 액션·보조 액션을 받는 `WorkspaceShell`을 만든다.
2. 시작·입력·결과·다음 행동 단계를 표시하는 `WorkspaceStepBar`를 만든다.
3. 모바일에서는 세로 흐름, 데스크톱에서는 한 줄 단계 표시가 되게 한다.
4. `npm run lint`를 실행한다.
5. 변경사항을 커밋한다.

### Task 2: 앱 네비게이션을 사용자의 목적 기준으로 재구성

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/types/guild.ts`

**Steps:**
1. 네비게이션을 `작업 시작`, `내 기록`, `길드`, `매장 운영` 그룹으로 시각화한다.
2. 기존 라우팅과 상태 연결은 유지한다.
3. 현재 화면 위치를 그룹명과 화면명으로 함께 표시한다.
4. 모바일에서는 핵심 네비게이션만 노출하고 나머지는 더보기 영역으로 정리한다.
5. `npm run lint`와 `npm run build`를 실행한다.
6. 변경사항을 커밋한다.

### Task 3: 대시보드를 작업 시작 화면으로 축소

**Files:**
- Modify: `src/components/DashboardView.tsx`

**Steps:**
1. 상단을 이어서 하던 작업 1개와 오늘의 다음 작업 1개 중심으로 정리한다.
2. 통계·활동 피드·인사이트는 보조 영역으로 낮춘다.
3. 프로그램 전체 카드는 작업 시작 영역의 짧은 도구 목록으로 바꾼다.
4. 시작 가이드는 첫 방문 사용자에게만 보이고, 완료 후 접을 수 있게 유지한다.
5. `npm run lint`, `npm run build`, `git diff --check`를 실행한다.
6. 변경사항을 커밋한다.

### Task 4: 레시피 화면에 공통 작업 흐름 적용

**Files:**
- Modify: `src/components/RecipeWorkspace.tsx`

**Steps:**
1. 화면 헤더를 공통 `WorkspaceShell`로 교체한다.
2. 작업 단계를 시작·입력·결과·다음 행동으로 표시한다.
3. 입력 패널과 결과 패널의 시각적 위계를 분리한다.
4. 저장 후 결과 요약과 재현 액션이 다음 행동으로 이어지게 한다.
5. 모바일에서 입력 폼과 저장 액션을 우선 노출한다.
6. `npm run lint`, `npm run build`, `git diff --check`를 실행한다.
7. 변경사항을 커밋한다.

### Task 5: 커핑·질문·지식창고·매장 화면에 공통 패턴 적용

**Files:**
- Modify: `src/components/CuppingRoomView.tsx`
- Modify: `src/components/QuestionsView.tsx`
- Modify: `src/components/KnowledgeWikiView.tsx`
- Modify: `src/components/ShopWorkspaceView.tsx`

**Steps:**
1. 각 화면의 제목·설명·주요 액션을 공통 헤더로 통일한다.
2. 각 화면에 시작·입력·결과·다음 행동 중 해당 단계를 표시한다.
3. 화면별 카드와 버튼의 밀도·높이·상태 표현을 통일한다.
4. 빈 상태에서 다음 행동을 하나만 강조한다.
5. `npm run lint`, `npm run build`, `git diff --check`를 실행한다.
6. 변경사항을 커밋한다.

### Task 6: 통합 검증

**Steps:**
1. `npm run lint`를 실행한다.
2. `npm run build`를 실행한다.
3. `git diff --check`를 실행한다.
4. 모든 화면의 변경된 라우팅과 빈 상태를 확인한다.
5. 최종 커밋 상태를 확인한다.
