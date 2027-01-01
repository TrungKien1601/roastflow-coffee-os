import type { AiBaristaResponse, Product } from '@roastflow/shared';
import type { DemoStore } from '../store/demo-store.js';

interface KeywordRule {
  tokens: string[];
  tags: string[];
  weight: number;
}

const KEYWORD_RULES: KeywordRule[] = [
  { tokens: ['dairy-free', 'dairy free', 'vegan', 'no milk', 'oat', 'không sữa', 'thuần chay', 'yến mạch'], tags: ['dairy-free', 'oat'], weight: 4 },
  { tokens: ['iced', 'cold', 'refreshing', 'summer', 'đá', 'lạnh', 'mát', 'giải khát'], tags: ['iced', 'refreshing'], weight: 3 },
  { tokens: ['hot', 'warm', 'cozy', 'nóng', 'ấm'], tags: ['hot', 'cozy'], weight: 3 },
  { tokens: ['less sweet', 'not sweet', 'not too sweet', 'no sugar', 'unsweetened', 'ít ngọt', 'không đường'], tags: ['less-sweet', 'zero-sugar'], weight: 4 },
  { tokens: ['sweet', 'creamy', 'ngọt', 'béo', 'sữa'], tags: ['sweet', 'creamy'], weight: 3 },
  { tokens: ['strong', 'sleepy', 'tired', 'energy', 'wake', 'bold', 'tỉnh táo', 'đậm', 'buồn ngủ', 'mạnh'], tags: ['strong', 'bold', 'sleepy'], weight: 4 },
  { tokens: ['low caffeine', 'light', 'afternoon', 'calm', 'ít caffeine', 'chiều', 'nhẹ'], tags: ['low-caffeine', 'afternoon'], weight: 4 },
  { tokens: ['matcha', 'tea', 'trà', 'nhật'], tags: ['matcha', 'tea'], weight: 5 },
  { tokens: ['citrus', 'orange', 'fruity', 'tonic', 'cam', 'trái cây'], tags: ['citrus', 'refreshing'], weight: 4 },
  { tokens: ['pastry', 'food', 'hungry', 'breakfast', 'croissant', 'bun', 'bánh', 'ăn sáng'], tags: ['pastry', 'bakery', 'breakfast'], weight: 5 },
  { tokens: ['vietnamese', 'saigon', 'phin', 'việt nam', 'sài gòn', 'sữa đá'], tags: ['vietnamese'], weight: 5 },
  { tokens: ['floral', 'pour over', 'v60', 'filter', 'black', 'đen'], tags: ['floral', 'black'], weight: 4 },
];

export async function recommendWithAiBarista(
  store: DemoStore,
  prompt: string,
  branchId: string,
  locale: 'en' | 'vi'
): Promise<AiBaristaResponse> {
  const lower = prompt.toLowerCase();
  const availableProducts = store
    .getProducts()
    .filter((p) => !store.isProductSoldOut(branchId, p));

  const wantsDairyFree =
    lower.includes('dairy-free') ||
    lower.includes('dairy free') ||
    lower.includes('vegan') ||
    lower.includes('no dairy') ||
    lower.includes('không sữa');

  const scored = availableProducts
    .filter((p) => !(wantsDairyFree && p.allergens.includes('Dairy')))
    .map((product) => {
      let score = product.isFeatured ? 2 : 1;
      const matchedReasons: string[] = [];

      for (const rule of KEYWORD_RULES) {
        const hit = rule.tokens.some((tok) => lower.includes(tok));
        if (hit && rule.tags.some((t) => product.flavorTags.includes(t))) {
          score += rule.weight;
          matchedReasons.push(...rule.tags.filter((t) => product.flavorTags.includes(t)));
        }
      }

      if (lower.includes('sleepy') || lower.includes('tỉnh táo')) {
        if (product.caffeineMg >= 150) score += 3;
      }
      if (lower.includes('low caffeine') || lower.includes('ít caffeine')) {
        if (product.caffeineMg <= 80 && product.caffeineMg > 0) score += 3;
      }

      return { product, score, matchedTags: [...new Set(matchedReasons)] };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const buildReasonEn = (p: Product, tags: string[]) => {
    const bits: string[] = [];
    if (tags.includes('dairy-free') || tags.includes('oat')) bits.push('100% dairy-free');
    if (tags.includes('strong') || tags.includes('bold')) bits.push(`${p.caffeineMg}mg caffeine kick`);
    if (tags.includes('less-sweet') || tags.includes('zero-sugar')) bits.push('clean low-sugar finish');
    if (tags.includes('citrus')) bits.push('bright citrus refreshment');
    if (tags.includes('matcha')) bits.push('smooth ceremonial Uji matcha');
    if (tags.includes('pastry')) bits.push('fresh-baked morning pairing');
    return bits.length
      ? `Matches your taste: ${bits.join(' · ')}.`
      : `House favorite (${p.calories} kcal, ${p.caffeineMg}mg caffeine).`;
  };

  const buildReasonVi = (p: Product, tags: string[]) => {
    const bits: string[] = [];
    if (tags.includes('dairy-free') || tags.includes('oat')) bits.push('không sữa bò');
    if (tags.includes('strong') || tags.includes('bold')) bits.push(`tỉnh táo với ${p.caffeineMg}mg caffeine`);
    if (tags.includes('less-sweet') || tags.includes('zero-sugar')) bits.push('thanh nhẹ ít đường');
    if (tags.includes('citrus')) bits.push('vị cam tươi sảng khoái');
    if (tags.includes('matcha')) bits.push('matcha Uji Nhật đánh tay');
    if (tags.includes('pastry')) bits.push('bánh nướng tươi ăn kèm hoàn hảo');
    return bits.length
      ? `Hợp khẩu vị bạn: ${bits.join(' · ')}.`
      : `Món được yêu thích (${p.calories} kcal, ${p.caffeineMg}mg caffeine).`;
  };

  const recommendedModifiers: string[] = [];
  if (lower.includes('less sweet') || lower.includes('not too sweet') || lower.includes('ít ngọt')) {
    recommendedModifiers.push(locale === 'vi' ? 'Ít ngọt (50%)' : 'Light Sweet (50%)');
  }
  if (lower.includes('oat') || wantsDairyFree) {
    recommendedModifiers.push(locale === 'vi' ? 'Sữa yến mạch Barista' : 'Barista Oat Milk');
  }
  if (lower.includes('strong') || lower.includes('sleepy') || lower.includes('tỉnh táo')) {
    recommendedModifiers.push(locale === 'vi' ? 'Thêm 1 shot Espresso' : 'Extra Espresso Shot');
  }

  return {
    mode: process.env.OPENAI_API_KEY ? 'llm' : 'rule_engine',
    summaryEn:
      scored.length > 0
        ? `Based on what's currently in stock, here are ${scored.length} crafted picks tailored to "${prompt}".`
        : 'All matching items are temporarily sold out at this branch. Try clearing filters!',
    summaryVi:
      scored.length > 0
        ? `Dựa trên nguyên liệu đang còn tại quán, đây là ${scored.length} gợi ý hợp nhất cho "${prompt}".`
        : 'Các món phù hợp đang tạm hết tại chi nhánh này. Bạn thử đổi từ khóa nhé!',
    recommendations: scored.map((entry) => ({
      productId: entry.product.id,
      reasonEn: buildReasonEn(entry.product, entry.matchedTags),
      reasonVi: buildReasonVi(entry.product, entry.matchedTags),
      recommendedModifiers,
      matchScore: Math.min(99, 68 + entry.score * 4),
    })),
  };
}
