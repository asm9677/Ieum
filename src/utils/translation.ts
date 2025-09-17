// Kakao Translation API utility
const KAKAO_API_KEY = 'YOUR_KAKAO_API_KEY_HERE'; // Replace with your actual API key
const KAKAO_TRANSLATE_URL = 'https://dapi.kakao.com/v2/translation/translate';

// Translation cache to avoid repeated API calls
const translationCache = new Map<string, string>();

// 카카오맵 CategoryGroupCode 번역 매핑
const KAKAO_CATEGORY_GROUP_TRANSLATIONS: Record<string, string> = {
  // 카카오맵 API CategoryGroupCode 공식 분류
  'MT1': 'Large Mart',
  'CS2': 'Convenience Store', 
  'PS3': 'Daycare Center',
  'SC4': 'School',
  'AC5': 'Academy',
  'PK6': 'Parking Lot',
  'OL7': 'Gas Station',
  'SW8': 'Subway Station',
  'BK9': 'Bank',
  'CT1': 'Cultural Facility',
  'AG2': 'Real Estate Agency',
  'PO3': 'Public Institution',
  'AT4': 'Tourist Attraction',
  'AD5': 'Accommodation',
  'FD6': 'Restaurant',
  'CE7': 'Cafe',
  'HP8': 'Hospital',
  'PM9': 'Pharmacy',
  
  // 카카오맵 검색 결과에서 자주 나오는 한글 카테고리들
  '대형마트': 'Large Mart',
  '편의점': 'Convenience Store',
  '어린이집': 'Daycare Center', 
  '유치원': 'Kindergarten',
  '학교': 'School',
  '학원': 'Academy',
  '주차장': 'Parking Lot',
  '주유소': 'Gas Station',
  '충전소': 'Charging Station',
  '지하철역': 'Subway Station',
  '은행': 'Bank',
  '문화시설': 'Cultural Facility',
  '중개업소': 'Real Estate Agency',
  '공공기관': 'Public Institution',
  '관광명소': 'Tourist Attraction',
  '숙박': 'Accommodation',
  '음식점': 'Restaurant',
  '카페': 'Cafe',
  '병원': 'Hospital',
  '약국': 'Pharmacy',
  
  // 추가 일반 카테고리들
  '일반': 'General',
  '기타': 'Other',
  '상점': 'Store',
  '매장': 'Shop',
  '시설': 'Facility',
  '서비스': 'Service',
};

// 사전 정의된 한식 카테고리 번역
const PREDEFINED_TRANSLATIONS: Record<string, string> = {
  // Basic categories only
  '기타': 'Others',
  '일반': 'General',
  '상점': 'Store',
  '매장': 'Shop',
  '시설': 'Facility',
  '서비스': 'Service',
};

/**
 * Translate Korean category to English
 * Multi-level fallback system:
 * 1. Check translation cache
 * 2. Check Kakao CategoryGroupCode mappings (highest priority)
 * 3. Check predefined Korean food category translations
 * 4. Use Kakao Translation API
 * 5. Try partial matching for compound categories
 * 6. Return original text as fallback
 */
export async function translateCategory(koreanText: string): Promise<string> {
  if (!koreanText || koreanText.trim() === '') {
    return 'Other';
  }

  const cleanText = koreanText.trim();
  
  // 1. Check cache first
  if (translationCache.has(cleanText)) {
    return translationCache.get(cleanText)!;
  }

  // 2. Check Kakao CategoryGroupCode mappings (highest priority)
  if (KAKAO_CATEGORY_GROUP_TRANSLATIONS[cleanText]) {
    const translation = KAKAO_CATEGORY_GROUP_TRANSLATIONS[cleanText];
    translationCache.set(cleanText, translation);
    return translation;
  }

  // 3. Check predefined Korean translations
  if (PREDEFINED_TRANSLATIONS[cleanText]) {
    const translation = PREDEFINED_TRANSLATIONS[cleanText];
    translationCache.set(cleanText, translation);
    return translation;
  }

  try {
    // 4. Try Kakao Translation API
    const response = await fetch(KAKAO_TRANSLATE_URL, {
      method: 'POST',
      headers: {
        'Authorization': `KakaoAK ${KAKAO_API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        src_lang: 'kr',
        target_lang: 'en',
        query: cleanText,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.translated_text && Array.isArray(data.translated_text) && data.translated_text.length > 0) {
        const translation = data.translated_text[0][0];
        translationCache.set(cleanText, translation);
        return translation;
      }
    }
  } catch (error) {
    console.warn('Kakao Translation API failed:', error);
  }

  // 5. Try partial matching for compound categories
  for (const [korean, english] of Object.entries(PREDEFINED_TRANSLATIONS)) {
    if (cleanText.includes(korean)) {
      const translation = english;
      translationCache.set(cleanText, translation);
      return translation;
    }
  }

  // 6. Fallback to original text
  console.warn(`No translation found for category: ${cleanText}`);
  translationCache.set(cleanText, cleanText);
  return cleanText;
}

// Function to translate multiple categories at once
export const translateCategories = async (categories: string[]): Promise<string[]> => {
  const translationPromises = categories.map(category => translateCategory(category));
  return Promise.all(translationPromises);
};

// Function to check if text contains Korean characters
export const containsKorean = (text: string): boolean => {
  const koreanRegex = /[가-힣]/;
  return koreanRegex.test(text);
};

// Function to get all available translations
export const getAllTranslations = (): Record<string, string> => {
  return { ...KAKAO_CATEGORY_GROUP_TRANSLATIONS, ...PREDEFINED_TRANSLATIONS };
};

// Function to clear translation cache
export const clearTranslationCache = (): void => {
  translationCache.clear();
};

// Function to get cache size
export const getCacheSize = (): number => {
  return translationCache.size;
};