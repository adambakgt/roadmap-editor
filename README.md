# 로드맵 에디터 (Next.js + Supabase)

경영 영역 × 단계 전환 슬라이드를 12×4 그리드로 한눈에 보는 캔버스 앱입니다.

## Node 버전

**Node.js 20 이상**이 필요합니다. (현재 LTS: 20.x, 22.x)

- **nvm** 사용 시:
  ```bash
  nvm install 20
  nvm use
  ```
  (프로젝트 루트의 `.nvmrc`에 `20`이 있으면 `nvm use`만 해도 됩니다.)
- **fnm** 사용 시: `fnm use` (같이 `.nvmrc` 사용)
- 직접 설치: [nodejs.org](https://nodejs.org/)에서 LTS 버전 다운로드

## 사전 준비

1. **Supabase 프로젝트** 생성 후, SQL Editor에서 `supabase_schema.sql` 내용을 실행해 `areas`, `stages` 테이블을 만듭니다.
2. **환경 변수**: `.env.local`에 다음을 설정합니다.
   - `NEXT_PUBLIC_SUPABASE_URL`: Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase service_role 키

## 시드 (DB에 JSON 데이터 넣기)

`consulting_roadmap/examples/all_areas_5stages_new.json` 데이터를 Supabase에 넣을 때:

```bash
npm run seed
```

다른 JSON 파일을 쓰려면:

```bash
npx tsx scripts/seed-from-json.ts /path/to/your.json
```

이미 있는 영역은 건너뛰고 stages만 추가합니다. **전부 지우고 다시 넣으려면**:

```bash
npm run seed -- --truncate
```

## 로컬 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.
