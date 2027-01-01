import type {
  Branch,
  BranchStockFlags,
  Category,
  LoyaltyAccount,
  ModifierGroup,
  Order,
  PickupSlot,
  Product,
  Tenant,
  Voucher,
} from '@roastflow/shared';

export const DEMO_TENANT_ID = '00000000-0000-0000-0000-000000000001';
export const BRANCH_DTLA_ID = '00000000-0000-0000-0000-000000000101';
export const BRANCH_SGN_ID = '00000000-0000-0000-0000-000000000102';

export function buildSeedTenant(): Tenant {
  return {
    id: DEMO_TENANT_ID,
    slug: 'roastflow-atelier',
    name: 'RoastFlow Atelier',
    defaultLocale: 'en',
    currency: 'USD',
    currencyExponent: 2,
    vndPerUsd: 25000,
    taxRateBps: 825,
    tipPresets: [0, 10, 15, 20],
    loyaltyTargetStamps: 9,
    isDemo: true,
    themeConfig: {
      primaryHex: '#1F140E',
      primaryHoverHex: '#3A261B',
      surfaceHex: '#F7F3EE',
      surfaceAltHex: '#FFFFFF',
      accentHex: '#B46B3A',
      inkHex: '#1F140E',
      borderRadiusPx: 14,
      logoText: 'RoastFlow',
      taglineEn: 'Single-origin espresso & craft pastries, brewed to your exact minute.',
      taglineVi: 'Cà phê đặc sản nguyên bản & bánh thủ công, pha chế chuẩn từng phút.',
    },
  };
}

export function buildSeedBranches(): Branch[] {
  return [
    {
      id: BRANCH_DTLA_ID,
      tenantId: DEMO_TENANT_ID,
      code: 'DTLA',
      name: 'Downtown Roastery',
      address: '418 S Spring St, Los Angeles, CA',
      timezone: 'America/Los_Angeles',
      hoursLabel: '07:00 – 18:30',
      maxOrdersPerSlot: 6,
      isOpen: true,
    },
    {
      id: BRANCH_SGN_ID,
      tenantId: DEMO_TENANT_ID,
      code: 'SGN-D1',
      name: 'Saigon Garden Bar',
      address: '24 Nguyen Sieu, District 1, HCMC',
      timezone: 'Asia/Ho_Chi_Minh',
      hoursLabel: '07:30 – 21:00',
      maxOrdersPerSlot: 8,
      isOpen: true,
    },
  ];
}

export function buildSeedCategories(): Category[] {
  return [
    {
      id: 'cat-espresso',
      tenantId: DEMO_TENANT_ID,
      slug: 'espresso',
      nameEn: 'Espresso Bar',
      nameVi: 'Cà phê Espresso',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 'cat-signature',
      tenantId: DEMO_TENANT_ID,
      slug: 'signature',
      nameEn: 'Cold & Signature',
      nameVi: 'Ủ lạnh & Đặc trưng',
      sortOrder: 2,
      isActive: true,
    },
    {
      id: 'cat-tea',
      tenantId: DEMO_TENANT_ID,
      slug: 'tea',
      nameEn: 'Matcha & Filter',
      nameVi: 'Matcha & Thủ công',
      sortOrder: 3,
      isActive: true,
    },
    {
      id: 'cat-bakery',
      tenantId: DEMO_TENANT_ID,
      slug: 'bakery',
      nameEn: 'Morning Bakery',
      nameVi: 'Bánh nướng thủ công',
      sortOrder: 4,
      isActive: true,
    },
  ];
}

export function buildSeedModifierGroups(): ModifierGroup[] {
  return [
    {
      id: 'mod-size',
      tenantId: DEMO_TENANT_ID,
      slug: 'size',
      nameEn: 'Cup Size',
      nameVi: 'Kích cỡ',
      minSelect: 1,
      maxSelect: 1,
      options: [
        {
          id: 'opt-size-12',
          groupId: 'mod-size',
          nameEn: '12oz Regular',
          nameVi: 'Vừa (350ml)',
          priceDeltaUsdCents: 0,
          isDefault: true,
          isAvailable: true,
          caloriesDelta: 0,
        },
        {
          id: 'opt-size-16',
          groupId: 'mod-size',
          nameEn: '16oz Large',
          nameVi: 'Lớn (480ml)',
          priceDeltaUsdCents: 95,
          isAvailable: true,
          caloriesDelta: 55,
        },
      ],
    },
    {
      id: 'mod-milk',
      tenantId: DEMO_TENANT_ID,
      slug: 'milk',
      nameEn: 'Milk Choice',
      nameVi: 'Loại sữa',
      minSelect: 1,
      maxSelect: 1,
      options: [
        {
          id: 'opt-milk-whole',
          groupId: 'mod-milk',
          nameEn: 'Whole Organic Milk',
          nameVi: 'Sữa tươi nguyên kem',
          priceDeltaUsdCents: 0,
          ingredientKey: 'dairy_milk',
          isDefault: true,
          isAvailable: true,
          caloriesDelta: 0,
        },
        {
          id: 'opt-milk-oat',
          groupId: 'mod-milk',
          nameEn: 'Barista Oat Milk',
          nameVi: 'Sữa yến mạch Barista',
          priceDeltaUsdCents: 85,
          ingredientKey: 'oat_milk',
          isAvailable: true,
          caloriesDelta: -20,
        },
        {
          id: 'opt-milk-almond',
          groupId: 'mod-milk',
          nameEn: 'Roasted Almond Milk',
          nameVi: 'Sữa hạnh nhân rang',
          priceDeltaUsdCents: 85,
          ingredientKey: 'almond_milk',
          isAvailable: true,
          caloriesDelta: -45,
        },
      ],
    },
    {
      id: 'mod-sweetness',
      tenantId: DEMO_TENANT_ID,
      slug: 'sweetness',
      nameEn: 'Sweetness',
      nameVi: 'Mức đường',
      minSelect: 1,
      maxSelect: 1,
      options: [
        {
          id: 'opt-sweet-0',
          groupId: 'mod-sweetness',
          nameEn: 'Unsweetened (0%)',
          nameVi: 'Không đường (0%)',
          priceDeltaUsdCents: 0,
          isAvailable: true,
        },
        {
          id: 'opt-sweet-50',
          groupId: 'mod-sweetness',
          nameEn: 'Light Sweet (50%)',
          nameVi: 'Ít ngọt (50%)',
          priceDeltaUsdCents: 0,
          isDefault: true,
          isAvailable: true,
        },
        {
          id: 'opt-sweet-100',
          groupId: 'mod-sweetness',
          nameEn: 'House Standard (100%)',
          nameVi: 'Tiêu chuẩn (100%)',
          priceDeltaUsdCents: 0,
          isAvailable: true,
        },
      ],
    },
    {
      id: 'mod-addons',
      tenantId: DEMO_TENANT_ID,
      slug: 'addons',
      nameEn: 'Barista Add-ons',
      nameVi: 'Tùy chọn thêm',
      minSelect: 0,
      maxSelect: 3,
      options: [
        {
          id: 'opt-addon-shot',
          groupId: 'mod-addons',
          nameEn: 'Extra Espresso Shot',
          nameVi: 'Thêm 1 shot Espresso',
          priceDeltaUsdCents: 125,
          ingredientKey: 'espresso_beans',
          isAvailable: true,
          caloriesDelta: 5,
        },
        {
          id: 'opt-addon-foam',
          groupId: 'mod-addons',
          nameEn: 'Salted Vanilla Cold Foam',
          nameVi: 'Lớp kem muối vani',
          priceDeltaUsdCents: 110,
          ingredientKey: 'cold_foam',
          isAvailable: true,
          caloriesDelta: 70,
        },
        {
          id: 'opt-addon-decaf',
          groupId: 'mod-addons',
          nameEn: 'Swap Decaf Roast',
          nameVi: 'Đổi sang hạt Decaf',
          priceDeltaUsdCents: 0,
          isAvailable: true,
        },
      ],
    },
  ];
}

export function buildSeedProducts(): Product[] {
  return [
    {
      id: 'prod-iced-oat-latte',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-espresso',
      slug: 'iced-oat-latte',
      nameEn: 'Iced Oat Shaken Latte',
      nameVi: 'Latte Yến Mạch Đá Lắc',
      descriptionEn: 'Double ristretto pulled over creamy barista oat milk, raw demerara hint, and crisp ice.',
      descriptionVi: 'Double ristretto hòa quyện sữa yến mạch sánh mịn và đá viên tinh khiết.',
      basePriceUsdCents: 575,
      imageUrl: '/images/iced-oat-latte.jpg',
      calories: 140,
      caffeineMg: 150,
      allergens: [],
      flavorTags: ['creamy', 'balanced', 'iced', 'dairy-free', 'oat', 'bestseller', 'morning', 'strong'],
      pairedProductIds: ['prod-butter-croissant', 'prod-cardamom-bun'],
      modifierGroupIds: ['mod-size', 'mod-milk', 'mod-sweetness', 'mod-addons'],
      ingredientKeys: ['espresso_beans', 'oat_milk'],
      isFeatured: true,
      isAvailable: true,
    },
    {
      id: 'prod-cardamom-cortado',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-espresso',
      slug: 'cardamom-cortado',
      nameEn: 'Cardamom Honey Cortado',
      nameVi: 'Cortado Mật Ong Bạch Đậu Khấu',
      descriptionEn: 'Equal parts bold espresso and velvety microfoam finished with wildflower honey and green cardamom.',
      descriptionVi: 'Tỷ lệ vàng espresso đậm đà và sữa microfoam mịn màng, thơm hương mật ong & thảo quả.',
      basePriceUsdCents: 495,
      imageUrl: '/images/cardamom-cortado.jpg',
      calories: 110,
      caffeineMg: 130,
      allergens: ['Dairy'],
      flavorTags: ['hot', 'velvety', 'spiced', 'strong', 'balanced', 'morning', 'cozy'],
      pairedProductIds: ['prod-cardamom-bun', 'prod-butter-croissant'],
      modifierGroupIds: ['mod-milk', 'mod-sweetness', 'mod-addons'],
      ingredientKeys: ['espresso_beans', 'dairy_milk'],
      isFeatured: true,
      isAvailable: true,
    },
    {
      id: 'prod-cold-brew-orange',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-signature',
      slug: 'citrus-cold-brew-tonic',
      nameEn: 'Blood Orange Cold Brew Tonic',
      nameVi: 'Cold Brew Tonic Cam Đỏ',
      descriptionEn: '18-hour washed Ethiopian cold brew layered over botanical tonic water and dehydrated blood orange.',
      descriptionVi: 'Cà phê ủ lạnh Ethiopia 18 giờ kết hợp nước tonic thảo mộc và lát cam đỏ sấy.',
      basePriceUsdCents: 625,
      imageUrl: '/images/cold-brew-orange.jpg',
      calories: 65,
      caffeineMg: 185,
      allergens: [],
      flavorTags: ['iced', 'citrus', 'refreshing', 'dairy-free', 'less-sweet', 'strong', 'afternoon', 'sleepy'],
      pairedProductIds: ['prod-butter-croissant'],
      modifierGroupIds: ['mod-size', 'mod-sweetness', 'mod-addons'],
      ingredientKeys: ['cold_brew'],
      isFeatured: true,
      isAvailable: true,
    },
    {
      id: 'prod-vn-iced-coffee',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-signature',
      slug: 'saigon-condensed-coffee',
      nameEn: 'Saigon Cà Phê Sữa Đá',
      nameVi: 'Cà Phê Sữa Đá Sài Gòn',
      descriptionEn: 'Slow-dripped Central Highlands robusta folded over caramelized condensed milk and crystal ice.',
      descriptionVi: 'Robusta cao nguyên rang vừa pha phin truyền thống hòa quyện sữa đặc béo thơm.',
      basePriceUsdCents: 525,
      imageUrl: '/images/vietnamese-iced-coffee.jpg',
      calories: 190,
      caffeineMg: 210,
      allergens: ['Dairy'],
      flavorTags: ['iced', 'sweet', 'bold', 'strong', 'sleepy', 'bestseller', 'vietnamese'],
      pairedProductIds: ['prod-butter-croissant'],
      modifierGroupIds: ['mod-size', 'mod-sweetness', 'mod-addons'],
      ingredientKeys: ['espresso_beans', 'dairy_milk'],
      isFeatured: true,
      isAvailable: true,
    },
    {
      id: 'prod-matcha-latte',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-tea',
      slug: 'ceremonial-matcha-cloud',
      nameEn: 'Uji Matcha Cloud Latte',
      nameVi: 'Matcha Cloud Uji Nhật Bản',
      descriptionEn: 'First-harvest ceremonial Uji matcha whisked to order over silky oat milk and light vanilla foam.',
      descriptionVi: 'Matcha Uji thượng hạng đánh tay tươi mới trên nền sữa yến mạch và lớp foam vani nhẹ.',
      basePriceUsdCents: 650,
      imageUrl: '/images/matcha-latte.jpg',
      calories: 155,
      caffeineMg: 72,
      allergens: [],
      flavorTags: ['iced', 'matcha', 'tea', 'creamy', 'low-caffeine', 'afternoon', 'dairy-free', 'oat', 'bestseller'],
      pairedProductIds: ['prod-cardamom-bun', 'prod-butter-croissant'],
      modifierGroupIds: ['mod-size', 'mod-milk', 'mod-sweetness', 'mod-addons'],
      ingredientKeys: ['matcha_powder', 'oat_milk'],
      isFeatured: true,
      isAvailable: true,
    },
    {
      id: 'prod-pour-over',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-tea',
      slug: 'ethiopia-v60-pour-over',
      nameEn: 'Ethiopia Guji V60 Pour-Over',
      nameVi: 'Pour-Over V60 Ethiopia Guji',
      descriptionEn: 'Single-origin hand-poured filter coffee with jasmine blossom, white peach, and crisp bergamot finish.',
      descriptionVi: 'Cà phê single-origin pha tay V60 với nốt hoa nhài, đào trắng và hậu vị cam bergamot thanh.',
      basePriceUsdCents: 600,
      imageUrl: '/images/pour-over-v60.jpg',
      calories: 5,
      caffeineMg: 145,
      allergens: [],
      flavorTags: ['hot', 'black', 'floral', 'citrus', 'dairy-free', 'less-sweet', 'zero-sugar', 'morning', 'clean'],
      pairedProductIds: ['prod-cardamom-bun'],
      modifierGroupIds: ['mod-sweetness'],
      ingredientKeys: ['single_origin_beans'],
      isFeatured: false,
      isAvailable: true,
    },
    {
      id: 'prod-butter-croissant',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-bakery',
      slug: 'french-butter-croissant',
      nameEn: 'Cultured Butter Croissant',
      nameVi: 'Croissant Bơ Pháp Ngàn Lớp',
      descriptionEn: '72-hour laminated pastry baked each morning with Normandy cultured butter and honeycomb crumb.',
      descriptionVi: 'Bánh sừng bò ủ bột lạnh 72 giờ với bơ Normandy, lớp vỏ giòn tan vàng rộm.',
      basePriceUsdCents: 425,
      imageUrl: '/images/butter-croissant.jpg',
      calories: 310,
      caffeineMg: 0,
      allergens: ['Gluten', 'Dairy', 'Eggs'],
      flavorTags: ['pastry', 'bakery', 'breakfast', 'butter', 'snack', 'food'],
      pairedProductIds: ['prod-iced-oat-latte', 'prod-cardamom-cortado'],
      modifierGroupIds: [],
      ingredientKeys: ['flour', 'butter'],
      isFeatured: false,
      isAvailable: true,
    },
    {
      id: 'prod-cardamom-bun',
      tenantId: DEMO_TENANT_ID,
      categoryId: 'cat-bakery',
      slug: 'nordic-cardamom-bun',
      nameEn: 'Nordic Cardamom Morning Bun',
      nameVi: 'Bánh Bạch Đậu Khấu Bắc Âu',
      descriptionEn: 'Hand-twisted brioche dough swirled with freshly cracked cardamom pods, brown butter, and pearl sugar.',
      descriptionVi: 'Bánh brioche xoắn tay quyện bột bạch đậu khấu tươi, bơ nâu và đường hạt ngọc trai.',
      basePriceUsdCents: 475,
      imageUrl: '/images/cardamom-bun.jpg',
      calories: 340,
      caffeineMg: 0,
      allergens: ['Gluten', 'Dairy', 'Eggs'],
      flavorTags: ['pastry', 'bakery', 'breakfast', 'spiced', 'sweet', 'snack', 'food'],
      pairedProductIds: ['prod-pour-over', 'prod-matcha-latte'],
      modifierGroupIds: [],
      ingredientKeys: ['flour', 'butter'],
      isFeatured: false,
      isAvailable: true,
    },
  ];
}

export function buildSeedVouchers(): Voucher[] {
  return [
    {
      id: 'v-firstcup',
      tenantId: DEMO_TENANT_ID,
      code: 'FIRSTCUP',
      descriptionEn: '20% off orders $6+',
      descriptionVi: 'Giảm 20% cho đơn từ $6',
      discountType: 'percent',
      discountValue: 20,
      minOrderUsdCents: 600,
      usageLimit: 500,
      usedCount: 42,
      isActive: true,
    },
    {
      id: 'v-morning3',
      tenantId: DEMO_TENANT_ID,
      code: 'MORNING3',
      descriptionEn: '$3.00 off orders $12+',
      descriptionVi: 'Giảm $3 cho đơn từ $12',
      discountType: 'fixed_usd_cents',
      discountValue: 300,
      minOrderUsdCents: 1200,
      usageLimit: 250,
      usedCount: 19,
      isActive: true,
    },
  ];
}

export function buildSeedPickupSlots(now = new Date()): PickupSlot[] {
  const slots: PickupSlot[] = [];
  const startMs = Math.ceil(now.getTime() / (10 * 60_000)) * (10 * 60_000);

  for (const branch of buildSeedBranches()) {
    for (let i = 0; i < 6; i++) {
      const slotDate = new Date(startMs + (i + 1) * 10 * 60_000);
      const hh = String(slotDate.getHours()).padStart(2, '0');
      const mm = String(slotDate.getMinutes()).padStart(2, '0');
      const isRushSlot = i === 1;
      const reservedCount = isRushSlot ? branch.maxOrdersPerSlot - 1 : i === 0 ? 2 : i % 3;

      slots.push({
        id: `slot-${branch.code.toLowerCase()}-${i}`,
        branchId: branch.id,
        slotStartIso: slotDate.toISOString(),
        label: i === 0 ? `ASAP (~${hh}:${mm})` : `${hh}:${mm}`,
        reservedCount,
        capacity: branch.maxOrdersPerSlot,
      });
    }
  }
  return slots;
}

export function buildSeedStockFlags(): BranchStockFlags[] {
  return [
    {
      branchId: BRANCH_DTLA_ID,
      soldOutProductIds: [],
      soldOutIngredientKeys: [],
      soldOutOptionIds: [],
    },
    {
      branchId: BRANCH_SGN_ID,
      soldOutProductIds: [],
      soldOutIngredientKeys: [],
      soldOutOptionIds: [],
    },
  ];
}

export function buildSeedLoyalty(): LoyaltyAccount[] {
  return [
    {
      customerPhone: '+15550199',
      customerName: 'Maya Chen',
      stamps: 8, // One drink away from free reward!
      targetStamps: 9,
      rewardsAvailable: 0,
      lifetimeOrders: 17,
      lifetimeSpendUsdCents: 14250,
    },
    {
      customerPhone: '+84901234567',
      customerName: 'Minh Nguyen',
      stamps: 5,
      targetStamps: 9,
      rewardsAvailable: 1,
      lifetimeOrders: 14,
      lifetimeSpendUsdCents: 9820,
    },
  ];
}

export function buildSeedOrders(now = new Date()): Order[] {
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

  return [
    {
      id: 'ord-seed-101',
      orderCode: 'RF-2041',
      tenantId: DEMO_TENANT_ID,
      branchId: BRANCH_DTLA_ID,
      branchName: 'Downtown Roastery',
      orderType: 'pickup',
      pickupSlotLabel: 'ASAP',
      customerName: 'Hannah Brooks',
      customerPhone: '+15550112',
      currency: 'USD',
      subtotalMinor: 1085,
      discountMinor: 0,
      taxMinor: 90,
      tipMinor: 163,
      shippingFeeMinor: 0,
      totalMinor: 1338,
      loyaltyRewardApplied: false,
      status: 'confirmed',
      items: [
        {
          id: 'oi-101-a',
          productId: 'prod-iced-oat-latte',
          productNameEn: 'Iced Oat Shaken Latte',
          productNameVi: 'Latte Yến Mạch Đá Lắc',
          unitPriceMinor: 575,
          quantity: 1,
          note: 'Light ice please',
          modifiers: [
            {
              optionId: 'opt-milk-oat',
              groupNameEn: 'Milk Choice',
              groupNameVi: 'Loại sữa',
              optionNameEn: 'Barista Oat Milk',
              optionNameVi: 'Sữa yến mạch Barista',
              priceDeltaMinor: 85,
            },
          ],
        },
        {
          id: 'oi-101-b',
          productId: 'prod-butter-croissant',
          productNameEn: 'Cultured Butter Croissant',
          productNameVi: 'Croissant Bơ Pháp Ngàn Lớp',
          unitPriceMinor: 425,
          quantity: 1,
          modifiers: [],
        },
      ],
      payment: {
        id: 'pay-101',
        orderId: 'ord-seed-101',
        provider: 'stripe',
        providerRef: 'pi_rf_seed_2041',
        amountMinor: 1338,
        currency: 'USD',
        status: 'paid',
        paidAtIso: minsAgo(6),
      },
      createdAtIso: minsAgo(1.2),
      updatedAtIso: minsAgo(1.2),
      confirmedAtIso: minsAgo(1.2),
      prepStartedAtIso: minsAgo(1.2), // Fresh green SLA (<3 min)
    },
    {
      id: 'ord-seed-102',
      orderCode: 'RF-2042',
      tenantId: DEMO_TENANT_ID,
      branchId: BRANCH_DTLA_ID,
      branchName: 'Downtown Roastery',
      orderType: 'dine_in',
      tableCode: 'T-04',
      customerName: 'Daniel Park',
      customerPhone: '+15550144',
      currency: 'USD',
      subtotalMinor: 1275,
      discountMinor: 0,
      taxMinor: 105,
      tipMinor: 128,
      shippingFeeMinor: 0,
      totalMinor: 1508,
      loyaltyRewardApplied: false,
      status: 'preparing',
      items: [
        {
          id: 'oi-102-a',
          productId: 'prod-matcha-latte',
          productNameEn: 'Uji Matcha Cloud Latte',
          productNameVi: 'Matcha Cloud Uji Nhật Bản',
          unitPriceMinor: 650,
          quantity: 1,
          modifiers: [
            {
              optionId: 'opt-sweet-50',
              groupNameEn: 'Sweetness',
              groupNameVi: 'Mức đường',
              optionNameEn: 'Light Sweet (50%)',
              optionNameVi: 'Ít ngọt (50%)',
              priceDeltaMinor: 0,
            },
          ],
        },
        {
          id: 'oi-102-b',
          productId: 'prod-cold-brew-orange',
          productNameEn: 'Blood Orange Cold Brew Tonic',
          productNameVi: 'Cold Brew Tonic Cam Đỏ',
          unitPriceMinor: 625,
          quantity: 1,
          modifiers: [],
        },
      ],
      payment: {
        id: 'pay-102',
        orderId: 'ord-seed-102',
        provider: 'stripe',
        providerRef: 'pi_rf_seed_2042',
        amountMinor: 1508,
        currency: 'USD',
        status: 'paid',
        paidAtIso: minsAgo(3.5),
      },
      createdAtIso: minsAgo(4),
      updatedAtIso: minsAgo(3.5),
      confirmedAtIso: minsAgo(3.5),
      prepStartedAtIso: minsAgo(3.5), // Amber SLA demo (3-5 min)
    },
    {
      id: 'ord-seed-103',
      orderCode: 'RF-2043',
      tenantId: DEMO_TENANT_ID,
      branchId: BRANCH_DTLA_ID,
      branchName: 'Downtown Roastery',
      orderType: 'pickup',
      pickupSlotLabel: 'ASAP',
      customerName: 'Maya Chen',
      customerPhone: '+15550199',
      currency: 'USD',
      subtotalMinor: 970,
      discountMinor: 0,
      taxMinor: 80,
      tipMinor: 194,
      shippingFeeMinor: 0,
      totalMinor: 1244,
      loyaltyRewardApplied: false,
      status: 'ready',
      items: [
        {
          id: 'oi-103-a',
          productId: 'prod-cardamom-cortado',
          productNameEn: 'Cardamom Honey Cortado',
          productNameVi: 'Cortado Mật Ong Bạch Đậu Khấu',
          unitPriceMinor: 495,
          quantity: 1,
          modifiers: [],
        },
        {
          id: 'oi-103-b',
          productId: 'prod-cardamom-bun',
          productNameEn: 'Nordic Cardamom Morning Bun',
          productNameVi: 'Bánh Bạch Đậu Khấu Bắc Âu',
          unitPriceMinor: 475,
          quantity: 1,
          modifiers: [],
        },
      ],
      payment: {
        id: 'pay-103',
        orderId: 'ord-seed-103',
        provider: 'stripe',
        providerRef: 'pi_rf_seed_2043',
        amountMinor: 1244,
        currency: 'USD',
        status: 'paid',
        paidAtIso: minsAgo(8),
      },
      createdAtIso: minsAgo(8),
      updatedAtIso: minsAgo(1),
      confirmedAtIso: minsAgo(8),
      prepStartedAtIso: minsAgo(3.5),
      readyAtIso: minsAgo(1),
    },
    {
      id: 'ord-seed-201',
      orderCode: 'RF-2044',
      tenantId: DEMO_TENANT_ID,
      branchId: BRANCH_SGN_ID,
      branchName: 'Saigon Garden Bar',
      orderType: 'dine_in',
      tableCode: 'G-02',
      customerName: 'Minh Nguyen',
      customerPhone: '+84901234567',
      currency: 'USD',
      subtotalMinor: 1125,
      discountMinor: 0,
      taxMinor: 93,
      tipMinor: 113,
      shippingFeeMinor: 0,
      totalMinor: 1331,
      loyaltyRewardApplied: false,
      status: 'confirmed',
      items: [
        {
          id: 'oi-201-a',
          productId: 'prod-vn-iced-coffee',
          productNameEn: 'Saigon Cà Phê Sữa Đá',
          productNameVi: 'Cà Phê Sữa Đá Sài Gòn',
          unitPriceMinor: 525,
          quantity: 1,
          modifiers: [],
        },
        {
          id: 'oi-201-b',
          productId: 'prod-pour-over',
          productNameEn: 'Ethiopia Guji V60 Pour-Over',
          productNameVi: 'Pour-Over V60 Ethiopia Guji',
          unitPriceMinor: 600,
          quantity: 1,
          modifiers: [],
        },
      ],
      payment: {
        id: 'pay-201',
        orderId: 'ord-seed-201',
        provider: 'vietqr',
        providerRef: 'VQR-RF-2044',
        amountMinor: 1331,
        currency: 'USD',
        status: 'paid',
        paidAtIso: minsAgo(1.5),
      },
      createdAtIso: minsAgo(1.5),
      updatedAtIso: minsAgo(1.5),
      confirmedAtIso: minsAgo(1.5),
      prepStartedAtIso: minsAgo(1.5),
    },
    // Historical completed orders for rich analytics
    ...Array.from({ length: 12 }).map((_, i) => {
      const branchId = i % 3 === 0 ? BRANCH_SGN_ID : BRANCH_DTLA_ID;
      const branchName = i % 3 === 0 ? 'Saigon Garden Bar' : 'Downtown Roastery';
      const primaryProd = i % 2 === 0 ? 'prod-iced-oat-latte' : i % 3 === 0 ? 'prod-matcha-latte' : 'prod-cold-brew-orange';
      const primaryNameEn =
        primaryProd === 'prod-iced-oat-latte'
          ? 'Iced Oat Shaken Latte'
          : primaryProd === 'prod-matcha-latte'
            ? 'Uji Matcha Cloud Latte'
            : 'Blood Orange Cold Brew Tonic';
      const primaryNameVi =
        primaryProd === 'prod-iced-oat-latte'
          ? 'Latte Yến Mạch Đá Lắc'
          : primaryProd === 'prod-matcha-latte'
            ? 'Matcha Cloud Uji Nhật Bản'
            : 'Cold Brew Tonic Cam Đỏ';
      const base = primaryProd === 'prod-iced-oat-latte' ? 575 : primaryProd === 'prod-matcha-latte' ? 650 : 625;
      const hasCroissant = i % 2 === 0;
      const subtotal = base + (hasCroissant ? 425 : 0) + (i % 3 === 1 ? 85 : 0);
      const tax = Math.round((subtotal * 825) / 10000);
      const tip = Math.round((subtotal * 15) / 100);

      return {
        id: `ord-hist-${i}`,
        orderCode: `RF-19${20 + i}`,
        tenantId: DEMO_TENANT_ID,
        branchId,
        branchName,
        orderType: i % 4 === 0 ? 'dine_in' : 'pickup',
        customerName: i % 2 === 0 ? 'Maya Chen' : `Guest ${i + 1}`,
        customerPhone: i % 2 === 0 ? '+15550199' : `+155502${10 + i}`,
        currency: 'USD' as const,
        subtotalMinor: subtotal,
        discountMinor: 0,
        taxMinor: tax,
        tipMinor: tip,
        shippingFeeMinor: 0,
        totalMinor: subtotal + tax + tip,
        loyaltyRewardApplied: false,
        status: 'completed' as const,
        items: [
          {
            id: `oi-hist-${i}-a`,
            productId: primaryProd,
            productNameEn: primaryNameEn,
            productNameVi: primaryNameVi,
            unitPriceMinor: base,
            quantity: 1,
            modifiers:
              i % 3 === 1
                ? [
                    {
                      optionId: 'opt-milk-oat',
                      groupNameEn: 'Milk Choice',
                      groupNameVi: 'Loại sữa',
                      optionNameEn: 'Barista Oat Milk',
                      optionNameVi: 'Sữa yến mạch Barista',
                      priceDeltaMinor: 85,
                    },
                  ]
                : [],
          },
          ...(hasCroissant
            ? [
                {
                  id: `oi-hist-${i}-b`,
                  productId: 'prod-butter-croissant',
                  productNameEn: 'Cultured Butter Croissant',
                  productNameVi: 'Croissant Bơ Pháp Ngàn Lớp',
                  unitPriceMinor: 425,
                  quantity: 1,
                  modifiers: [],
                },
              ]
            : []),
        ],
        payment: {
          id: `pay-hist-${i}`,
          orderId: `ord-hist-${i}`,
          provider: 'stripe' as const,
          providerRef: `pi_rf_hist_${i}`,
          amountMinor: subtotal + tax + tip,
          currency: 'USD' as const,
          status: 'paid' as const,
          paidAtIso: minsAgo(120 + i * 35),
        },
        createdAtIso: minsAgo(125 + i * 35),
        updatedAtIso: minsAgo(120 + i * 35),
        confirmedAtIso: minsAgo(124 + i * 35),
        prepStartedAtIso: minsAgo(124 + i * 35),
        readyAtIso: minsAgo(121 + i * 35),
        completedAtIso: minsAgo(120 + i * 35),
      } satisfies Order;
    }),
  ];
}
