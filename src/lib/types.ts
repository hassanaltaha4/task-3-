export type Instructor = {
  id: string;
  slug: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo_url: string | null;
  certifications: string[];
  years_experience: number | null;
  specializations: string[];
  philosophy: string | null;
  is_active?: boolean;
};

export type ClassItem = {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string | null;
  description: string | null;
  benefits: string[];
  duration_min: number;
  level: string;
  max_participants: number;
  image_url: string | null;
  instructor_id: string | null;
  instructor?: Pick<Instructor, "id" | "slug" | "name" | "title" | "photo_url"> | null;
  is_active?: boolean;
};

export type Package = {
  id: string;
  slug: string;
  name: string;
  kind: "single" | "intro" | "pack" | "monthly" | "unlimited" | "private";
  description: string | null;
  price_cents: number;
  currency: string;
  sessions: number | null;
  validity_days: number;
  benefits: string[];
  is_featured: boolean;
  is_active?: boolean;
};

export type ScheduleSession = {
  id: string;
  class_id: string;
  class_name: string;
  class_slug: string;
  level: string;
  instructor_id: string | null;
  instructor_name: string | null;
  starts_at: string;
  ends_at: string;
  capacity: number;
  booked: number;
  status: "scheduled" | "cancelled";
  room: string | null;
};

export type Testimonial = { id: string; name: string; detail: string | null; quote: string; rating: number };
export type GalleryImage = { id: string; url: string; alt: string; category: string };
export type Faq = { id: string; question: string; answer: string };

export type SiteContent = {
  settings: {
    studio_name: string;
    tagline: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    map_query: string;
    hours: { days: string; time: string }[];
    instagram: string;
    facebook: string;
    tiktok: string;
    instagram_handle: string;
    google_reviews_url: string;
  };
  hero: { eyebrow: string; headline: string; subheadline: string; image: string };
  promo: { enabled: boolean; title: string; text: string; cta: string; href: string };
  about: {
    story: string;
    philosophy: string;
    mission: string;
    vision: string;
    approach: { title: string; text: string }[];
    facilities: string[];
  };
  policies: { cancel_window_hours: number; cancellation: string };
};
