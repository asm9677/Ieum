# 카테고리 번역 기능 사용법

## 개요
이 시스템은 한글 메뉴 카테고리를 영어로 자동 번역하는 기능을 제공합니다. 카카오 번역 API를 사용하며, 일반적인 카테고리들에 대한 사전 정의된 번역과 캐싱 시스템을 포함합니다.

## 카카오 API 키 설정

### 1. 카카오 개발자 계정 생성
1. [카카오 개발자 사이트](https://developers.kakao.com/)에 접속
2. 카카오 계정으로 로그인
3. "내 애플리케이션" 메뉴에서 "애플리케이션 추가하기" 클릭

### 2. 애플리케이션 등록
1. 앱 이름: "Billage Translation"
2. 사업자명: 해당 사업자명 입력
3. 애플리케이션 생성 완료

### 3. API 키 확인
1. 생성된 애플리케이션 클릭
2. "앱 키" 탭에서 "REST API 키" 복사
3. `/utils/translation.ts` 파일의 `KAKAO_API_KEY` 변수에 붙여넣기

```typescript
const KAKAO_API_KEY = 'YOUR_ACTUAL_API_KEY_HERE'; // 여기에 실제 API 키 입력
```

### 4. 번역 API 활성화
1. 카카오 개발자 콘솔에서 "제품 설정" > "카카오톡 채널" 메뉴 이동
2. "번역" API 사용 신청 및 활성화

## 번역 시스템 동작 방식

### 1. 우선순위
1. **캐시 확인**: 이미 번역된 결과가 있으면 즉시 반환
2. **사전 정의 번역**: 일반적인 한식 카테고리의 사전 정의된 번역 사용
3. **카카오 API**: 위의 방법으로 찾지 못한 경우 카카오 번역 API 호출
4. **부분 매칭**: 사전 정의된 카테고리와 부분적으로 일치하는 경우
5. **폴백**: 번역 실패 시 원본 텍스트에 "Korean" 접두사 추가

### 2. 사전 정의된 번역 예시
- 메인요리 → Main Dishes
- 애피타이저 → Appetizers
- 음료 → Beverages
- 디저트 → Desserts
- 한식 → Korean Food
- 중식 → Chinese Food
- 양식 → Western Food

### 3. 캐싱 시스템
- 번역 결과는 메모리에 캐시되어 재사용
- 앱 재시작 시까지 캐시 유지
- API 호출 횟수와 응답 시간 최적화

## 번역 함수 사용법

### 기본 사용법
```typescript
import { translateCategory } from '../utils/translation';

// 단일 카테고리 번역
const englishCategory = await translateCategory('메인요리');
console.log(englishCategory); // "Main Dishes"

// 여러 카테고리 번역
import { translateCategories } from '../utils/translation';
const koreanCategories = ['메인요리', '음료', '디저트'];
const englishCategories = await translateCategories(koreanCategories);
console.log(englishCategories); // ["Main Dishes", "Beverages", "Desserts"]
```

### 컴포넌트에서 사용법
```typescript
const [translatedCategories, setTranslatedCategories] = useState<Record<string, string>>({});

useEffect(() => {
  const translateCategoriesAsync = async () => {
    if (categories.length > 0) {
      const translations: Record<string, string> = {};
      
      for (const category of categories) {
        try {
          const translated = await translateCategory(category.name);
          translations[category.name] = translated;
        } catch (error) {
          translations[category.name] = category.name; // 폴백
        }
      }
      
      setTranslatedCategories(translations);
    }
  };

  translateCategoriesAsync();
}, [categories]);
```

## 유틸리티 함수들

### 캐시 관리
```typescript
import { getCachedTranslations, clearTranslationCache } from '../utils/translation';

// 현재 캐시된 번역 확인
const cache = getCachedTranslations();
console.log(cache);

// 캐시 초기화
clearTranslationCache();
```

### 사전 번역 미리 로드
```typescript
import { preloadCommonTranslations } from '../utils/translation';

// 일반적인 번역들을 캐시에 미리 로드
preloadCommonTranslations();
```

## 에러 처리

### API 에러 대응
- 카카오 API 키가 없거나 잘못된 경우: 사전 정의 번역 사용
- 네트워크 오류: 캐시된 결과 또는 사전 정의 번역 사용
- API 한도 초과: 사전 정의 번역으로 폴백

### 번역 실패 처리
- 한글이 포함된 텍스트: "Korean [원본텍스트]" 형식으로 반환
- 영어 텍스트: 원본 그대로 반환
- 빈 문자열: 빈 문자열 반환

## 성능 최적화

### 배치 번역
여러 카테고리를 한 번에 번역할 때는 `translateCategories()` 함수 사용:
```typescript
// 비효율적
const translations = await Promise.all(
  categories.map(cat => translateCategory(cat))
);

// 효율적
const translations = await translateCategories(categories);
```

### 사전 정의 번역 추가
자주 사용되는 카테고리가 있다면 `/utils/translation.ts`의 `commonCategoryTranslations` 객체에 추가:
```typescript
const commonCategoryTranslations: Record<string, string> = {
  // 기존 번역들...
  '새로운카테고리': 'New Category',
  '특별메뉴': 'Special Menu',
};
```

## 적용된 컴포넌트

1. **CustomerMenuPage**: 메뉴 카테고리 필터 및 표시
2. **MenuCreationPage**: 메뉴 생성/수정 시 카테고리 선택
3. **CategoryManagementModal**: 카테고리 관리 화면

각 컴포넌트에서 번역이 비동기적으로 처리되며, 번역 중에도 원본 텍스트가 표시되어 사용자 경험을 보장합니다.