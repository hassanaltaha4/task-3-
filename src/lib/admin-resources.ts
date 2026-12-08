/*
 * Admin CRUD configuration. Each resource is a table the admin can list,
 * create, edit and delete. Only fields listed here can be written.
 */

export type FieldType = "text" | "textarea" | "number" | "money" | "bool" | "list" | "select" | "image" | "relation";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  relation?: { table: string; label: string };
  help?: string;
};

export type Resource = {
  table: string;
  title: string;
  singular: string;
  orderBy: string;
  columns: string[];
  fields: Field[];
};

export const resources: Record<string, Resource> = {
  classes: {
    table: "classes",
    title: "Classes",
    singular: "class",
    orderBy: "sort",
    columns: ["name", "level", "duration_min", "max_participants", "is_active"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "text", required: true, help: "Lowercase, hyphens only, e.g. reformer-pilates" },
      { name: "category", label: "Category", type: "select", options: ["group", "private", "specialty"] },
      { name: "short_description", label: "Short description", type: "text" },
      { name: "description", label: "Full description", type: "textarea" },
      { name: "benefits", label: "Benefits", type: "list", help: "One per line" },
      { name: "duration_min", label: "Duration (minutes)", type: "number", required: true },
      { name: "level", label: "Difficulty level", type: "select", options: ["All levels", "Beginner", "Intermediate", "Advanced"] },
      { name: "max_participants", label: "Max participants", type: "number", required: true },
      { name: "instructor_id", label: "Lead instructor", type: "relation", relation: { table: "instructors", label: "name" } },
      { name: "image_url", label: "Image", type: "image" },
      { name: "sort", label: "Sort order", type: "number" },
      { name: "is_active", label: "Visible on website", type: "bool" },
    ],
  },
  instructors: {
    table: "instructors",
    title: "Instructors",
    singular: "instructor",
    orderBy: "sort",
    columns: ["name", "title", "years_experience", "is_active"],
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "text", required: true },
      { name: "title", label: "Role / title", type: "text" },
      { name: "bio", label: "Biography", type: "textarea" },
      { name: "philosophy", label: "Teaching philosophy", type: "textarea" },
      { name: "certifications", label: "Certifications & qualifications", type: "list", help: "One per line" },
      { name: "specializations", label: "Specialisations", type: "list", help: "One per line" },
      { name: "years_experience", label: "Years of experience", type: "number" },
      { name: "photo_url", label: "Portrait", type: "image" },
      { name: "sort", label: "Sort order", type: "number" },
      { name: "is_active", label: "Visible on website", type: "bool" },
    ],
  },
  packages: {
    table: "packages",
    title: "Packages & pricing",
    singular: "package",
    orderBy: "sort",
    columns: ["name", "kind", "price_cents", "sessions", "validity_days", "is_active"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "kind", label: "Type", type: "select", options: ["single", "intro", "pack", "monthly", "unlimited", "private"], help: "Intro packages can be bought once per customer" },
      { name: "description", label: "Description", type: "text" },
      { name: "price_cents", label: "Price", type: "money", required: true },
      { name: "currency", label: "Currency (ISO code)", type: "text" },
      { name: "sessions", label: "Number of sessions", type: "number", help: "Leave empty for unlimited" },
      { name: "validity_days", label: "Validity (days)", type: "number", required: true },
      { name: "benefits", label: "Included benefits", type: "list", help: "One per line" },
      { name: "sort", label: "Sort order", type: "number" },
      { name: "is_featured", label: "Highlight this package", type: "bool" },
      { name: "is_active", label: "Available for purchase", type: "bool" },
    ],
  },
  testimonials: {
    table: "testimonials",
    title: "Testimonials",
    singular: "testimonial",
    orderBy: "sort",
    columns: ["name", "quote", "rating", "is_published"],
    fields: [
      { name: "name", label: "Client name", type: "text", required: true },
      { name: "detail", label: "Detail (e.g. 'Member since 2023')", type: "text" },
      { name: "quote", label: "Quote", type: "textarea", required: true },
      { name: "rating", label: "Rating (1–5)", type: "number" },
      { name: "sort", label: "Sort order", type: "number" },
      { name: "is_published", label: "Published", type: "bool" },
    ],
  },
  gallery: {
    table: "gallery_images",
    title: "Gallery",
    singular: "image",
    orderBy: "sort",
    columns: ["url", "alt", "category", "is_published"],
    fields: [
      { name: "url", label: "Image", type: "image", required: true },
      { name: "alt", label: "Description (alt text)", type: "text", required: true },
      { name: "category", label: "Category", type: "select", options: ["studio", "equipment", "group", "private", "instructors", "atmosphere"] },
      { name: "sort", label: "Sort order", type: "number" },
      { name: "is_published", label: "Published", type: "bool" },
    ],
  },
  faqs: {
    table: "faqs",
    title: "FAQ",
    singular: "question",
    orderBy: "sort",
    columns: ["question", "answer"],
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true },
      { name: "sort", label: "Sort order", type: "number" },
    ],
  },
};
