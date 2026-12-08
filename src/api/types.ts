export type CarPhoto = { id: number; storage_url: string; sort_order: number };

export type Car = {
  id: number;
  brand_id: number;
  model_id: number;
  generation_id: number | null;
  brand_slug: string;
  model_slug: string;
  generation_slug: string;
  generation: string | null;
  created_by_user_id: number | null;
  has_public_dealer_profile: boolean;
  title: string;
  description: string;
  year: number;
  mileage_km: number | null;
  engine_volume_cc: number;
  horsepower: number;
  fuel_type: string | null;
  transmission: string | null;
  body_color_label: string | null;
  location_city: string | null;
  drive_type: string | null;
  registration_date: string | null;
  price_cny: number;
  brand: string;
  model: string;
  photos: CarPhoto[];
  rub_china: number | null;
  estimated_total_rub: number | null;
  price_breakdown: CarPriceBreakdown | null;
  pricing_guide?: CarPricingGuide | null;
  trim: Record<string, unknown> | null;
  updated_at: string | null;
};

export type CarPriceBreakdownItem = {
  key: string;
  label: string;
  amount_rub: number;
  description?: string;
};

export type CarPriceBreakdown = {
  total_rub: number;
  owner_type?: string;
  age_group?: string;
  engine_type_calc?: string;
  components: CarPriceBreakdownItem[];
};

export type CarPricingGuide = {
  cbr_rub_per_cny: number;
  cbr_date: string;
  rub_china: number;
  params_lines?: string[];
  disclaimer?: string;
};

export type CarsList = {
  items: Car[];
  total: number;
  cbr: { rub_per_cny: number; rate_date: string } | null;
  cbr_error: string | null;
};

export type CatalogBrand = {
  id: number;
  name: string;
  slug: string;
  listings_count: number;
  logo_storage_url: string | null;
};

export type CatalogTreeBrand = CatalogBrand & {
  models: Array<{
    id: number;
    name: string;
    slug: string;
    listings_count: number;
    generations: Array<{ id: number; name: string; slug: string; listings_count: number }>;
  }>;
};

export type Me = {
  id: number;
  email: string;
  phone: string | null;
  full_name: string;
  display_name: string;
  company_name: string | null;
  role: string;
  email_verified: boolean;
};

export type TokenOut = {
  access_token: string;
  refresh_token: string | null;
  token_type: string;
};

export type ChatListItem = {
  priority_service?: boolean;
  id: number;
  chat_type: string;
  title: string;
  peer_display: string;
  peer_role?: string | null;
  last_message_text: string | null;
  last_message_at: string | null;
  unread_count: number;
  status?: string;
  created_at?: string;
};

export type ChatMessage = {
  id: number;
  chat_id: number;
  sender_user_id: number | null;
  message_type: string;
  text: string | null;
  attachment_url: string | null;
  attachment_original_name: string | null;
  created_at: string;
};

export type CalculationRequest = {
  id: number;
  car_id: number | null;
  comment: string;
  status: string;
  car_title: string | null;
  car_brand: string | null;
  car_model: string | null;
  car_year: number | null;
  thumb_url: string | null;
  offers: DealerOffer[];
  unread_offers_count: number;
  platform_chat_id: number | null;
  created_at: string;
};

export type DealerOffer = {
  id: number;
  request_id: number;
  dealer_user_id: number;
  total_price: number;
  currency: string;
  eta_days: number | null;
  terms_text: string;
  status: string;
  chat_id: number | null;
  created_at: string;
};

export type DealerPublicProfile = {
  user_id: number;
  display_name: string;
  company_name: string | null;
  headline: string;
  listings_total: number;
  cars: Car[];
};

export type FaqItem = {
  id: number;
  question: string;
  answer: string;
  section: string;
  sort_order: number;
};

export type CatalogFilters = {
  brandId: number | null;
  modelId: number | null;
  generationId: number | null;
  q: string;
  yearFrom: number | null;
  yearTo: number | null;
  hpTo: number | null;
  mileageTo: number | null;
  fuelType: string | null;
  transmission: string | null;
  rubFrom: number | null;
  rubTo: number | null;
  sort: string;
};
