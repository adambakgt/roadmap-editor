# roadmap-editor 배포 가이드

이 문서의 모든 Git 명령은 **`roadmap-editor` 폴더 안**에서 실행하세요. GitHub 레포지토리에는 **roadmap-editor 내용만** 올라갑니다.

---

## 0. GitHub에서 레포지토리 만들기

1. [GitHub](https://github.com) 로그인 → **New repository**
2. Repository name 입력 (예: `roadmap-editor`)
3. **Public** 선택
4. **"Add a README file"**, **"Add .gitignore"** 등은 선택하지 말고 **빈 저장소**로 생성
5. **Create repository** 클릭 후 나오는 저장소 URL 복사 (예: `https://github.com/사용자명/roadmap-editor.git`)

---

## 1. 로컬 Git 초기화 및 푸시

**`roadmap-editor` 폴더**에서 터미널을 열고 실행하세요.

```bash
cd /path/to/consulting_roadmap/roadmap-editor

# Git 초기화
git init

# 모든 파일 스테이징
git add .

# 첫 커밋
git commit -m "Initial commit: roadmap-editor Next.js + Supabase"

# 기본 브랜치를 main으로
git branch -M main

# 위에서 만든 GitHub 저장소 URL로 원격 추가
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# 푸시
git push -u origin main
```

`YOUR_USERNAME`, `YOUR_REPO`를 본인 저장소 정보로 바꾸세요.

---

## 2. Vercel에서 자동 배포 설정

1. **Vercel 로그인**  
   [vercel.com](https://vercel.com) → GitHub 계정으로 로그인

2. **프로젝트 Import**  
   - "Add New..." → "Project"  
   - "Import Git Repository"에서 방금 푸시한 저장소 선택  
   - "Import" 클릭

3. **Root Directory**  
   - 저장소 루트가 이미 roadmap-editor이므로 **설정하지 않아도 됩니다.** (그대로 "Continue")

4. **환경 변수 설정**  
   - "Environment Variables"에 다음 추가:

   | Name | Value |
   |------|--------|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key (비밀번호) |

   - `.env.local.example` 참고. 실제 값은 Supabase 대시보드 → Settings → API에서 확인

5. **Deploy**  
   - "Deploy" 클릭  
   - 빌드가 끝나면 배포 URL이 생성됩니다.

---

## 3. 이후 자동 배포

- `main` 브랜치에 `git push`할 때마다 Vercel이 자동으로 새 배포를 실행합니다.
- 다른 브랜치도 푸시하면 Preview 배포가 생성됩니다.

```bash
# roadmap-editor 폴더에서
git add .
git commit -m "메시지"
git push origin main
```

---

## 4. 참고

- **Supabase**: 프로덕션 URL에서 API를 쓰려면 Supabase 대시보드에서 해당 도메인을 허용해야 할 수 있습니다.
- **레포 범위**: 이 저장소에는 roadmap-editor만 포함됩니다. 상위 폴더(consulting_roadmap)의 다른 자료는 포함되지 않습니다.
