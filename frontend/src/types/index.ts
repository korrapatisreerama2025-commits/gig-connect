export type UserRole = 'customer' | 'worker' | 'admin';

export interface User {
  id: string;
  email: string;
  phone?: string | null;
  full_name: string;
  role: UserRole;
  preferred_language: 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml';
  is_active: boolean;
  is_verified: boolean;
  avatar_url?: string | null;
  locality?: string;
  customer_profile_id?: string;
  worker_profile_id?: string;
  verification_status?: string;
  profile_completion?: number;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  base_rate: number;
  is_active: boolean;
}

export interface WorkerSkill {
  id: string;
  category_id: string;
  category_name: string;
  skill_name: string;
  proficiency_level: string;
  years_experience: number;
}

export interface Worker {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  headline: string;
  bio: string;
  locality: string;
  district: string;
  service_areas: string[];
  latitude?: number | null;
  longitude?: number | null;
  distance_km?: number | null;
  experience_years: number;
  hourly_rate: number;
  is_available: boolean;
  verification_status: string;
  rating_avg: number;
  rating_count: number;
  completed_jobs: number;
  certificates: { filename: string; url: string }[];
  portfolio_items: { title: string; year?: number }[];
  profile_completion: number;
  skills: WorkerSkill[];
  availability_slots?: {
    id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    is_active: boolean;
  }[];
  reviews?: { id: string; rating: number; comment: string; created_at: string }[];
}

export interface MatchRecommendation {
  worker_id: string;
  user_id: string;
  full_name: string;
  headline: string;
  locality: string;
  hourly_rate: number;
  experience_years: number;
  rating_avg: number;
  rating_count: number;
  completed_jobs: number;
  verification_status: string;
  is_available: boolean;
  active_jobs: number;
  distance_km?: number | null;
  match_score: number;
  score_breakdown: Record<string, number>;
  explanation: string;
  skills: string[];
}

export interface Booking {
  id: string;
  reference_code: string;
  category_id: string;
  category_name: string;
  customer_id: string;
  customer_name: string;
  worker_id?: string | null;
  worker_name?: string | null;
  title: string;
  description: string;
  locality: string;
  address: string;
  scheduled_date: string;
  scheduled_time: string;
  estimated_hours: number;
  agreed_amount: number;
  status: string;
  matching_explanation: string;
  cancellation_reason?: string;
  created_at: string;
  has_review: boolean;
  status_history?: { from_status?: string; to_status: string; note: string; created_at: string }[];
  proofs?: {
    id: string;
    before_image_urls: string[];
    after_image_urls: string[];
    completion_notes: string;
    ai_check_flags: string[];
    review_status: string;
    submitted_at: string;
  }[];
  review?: { id: string; rating: number; comment: string; created_at: string } | null;
  disputes?: { id: string; reason: string; status: string; resolution_summary: string; created_at: string }[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Quotation {
  id: string;
  category_id?: string | null;
  description: string;
  image_url?: string | null;
  estimated_labor: number;
  estimated_materials: number;
  additional_charges: number;
  total_estimated: number;
  assumptions: string[];
  missing_info_questions: string[];
  uncertainty_note: string;
  is_ai_preliminary: boolean;
  status: string;
  valid_until?: string | null;
  items: { item_type: string; label: string; quantity: number; unit_price: number; line_total: number }[];
  created_at: string;
}
