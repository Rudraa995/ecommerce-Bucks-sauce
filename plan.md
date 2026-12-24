# Bucks Sauce — Full Website Development Plan (`plan.md`)

## 1. Project Overview
Replicate and develop a full e-commerce website for **Bucks Sauce** (`https://buckssauce.com/`), a small-batch BBQ/hot sauce brand.

### Core Brand & Visual Identity (from reference screenshots)
- **Theme:** Dark background (`#1A1A1A`) with cream/off-white typography (`#F5E6C8`) and vibrant flavor colors.
- **Flavor Card Colors:**
  - Crushed Pineapple Sriracha: Mustard Gold (`#C99A49`)
  - Crushed Habanero Garlic: Orange-Red (`#E85D2A`)
  - Crushed Cherry Garlic: Bright Red (`#D62828`)
  - Smoked Peach Chipotle: Peach Orange (`#F4A261`)
- **Typography:** Bold condensed display headings (Anton / Bebas Neue) + clean readable body font (Inter / DM Sans).
- **Visual Style:** Real dark-glass sauce bottles + transparent fruit/pepper cutouts + cartoon sticker mascots (e.g., surprised peach face) + hand-drawn cream line icons + antler brand logo.
- **Key Pages/Sections:**
  1. Sticky Header (`GET SAUCE`, Cart Drawer trigger, Hamburger Menu, Antler Logo)
  2. Hero Product Slider (`PRODUCT N0.01`, `SMOKED PEACH CHIPOTLE`, arrows, floating bottle + orange circle + mascot peach)
  3. Ingredient Promise Stacked Cards (`NO CORN SYRUP`, `NO SEED OILS`) with scroll animations & floating fruits
  4. Product Grid (4 flavor cards with hover `ADD TO CART $12.00` and `VIEW PRODUCT ↗`)
  5. Product Detail Page (`/shop/[slug]`)
  6. Cart Drawer & Checkout
  7. User Auth & Order History
  8. Admin Panel (Products, Stock, Orders, Image Upload)

---

## 2. Recommended Tech Stack

| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14/15 (App Router) + React + TypeScript | SEO, SSR/SSG, fast routing |
| **Styling** | Tailwind CSS + `clsx` + `tailwind-merge` | Rapid dark/cream responsive UI |
| **Animations** | Framer Motion + GSAP (optional) | Scroll stacking, floating fruits, slider transitions |
| **Carousel** | Embla Carousel (`embla-carousel-react`) | Hero product slider & mobile swipe |
| **Frontend State** | Zustand (with `persist`) + TanStack Query | Cart state, UI drawers, API caching |
| **Forms & Validation** | React Hook Form + Zod | Checkout/Login validation |
| **Backend** | FastAPI (Python 3.11+) + Uvicorn | High-performance async APIs, auto Swagger docs |
| **Validation** | Pydantic v2 + `pydantic-settings` | Schemas & `.env` config |
| **ORM & Migrations** | SQLAlchemy 2.0 (async) + Alembic | PostgreSQL models & migrations |
| **Database** | PostgreSQL (Neon / Supabase / Railway) + `asyncpg` | Relational e-commerce data |
| **Auth** | FastAPI OAuth2 + `python-jose` + `passlib[bcrypt]` | JWT auth & password hashing |
| **Payments** | Stripe Python SDK (`stripe`) + Stripe CLI | Checkout sessions & webhooks |
| **Image Storage/CDN** | Cloudinary Python SDK (`cloudinary`) or AWS S3 (`boto3`) | Fast optimized WebP/AVIF delivery |
| **Image Processing** | `rembg` + `Pillow (PIL)` + `python-multipart` | Auto background removal & compositing |
| **Admin Panel** | SQLAdmin / FastAPI-Admin (or custom Next.js `/admin`) | Manage products/orders quickly |
| **Security/Rate Limit** | FastAPI CORSMiddleware + `slowapi` | CORS & abuse protection |
| **Deployment** | Frontend: Vercel; Backend: Render/Railway/Docker | Simple full-stack hosting |

---

## 3. Functionality-by-Functionality Library Breakdown

### 3.1 Base UI, Sticky Header & Layout
- **Next.js App Router** (`app/layout.tsx`, `app/page.tsx`)
- **Tailwind CSS** for dark `#1A1A1A` base & cream `#F5E6C8` text
- **next/font/google** for Anton/Bebas Neue + Inter
- **lucide-react** / **@phosphor-icons/react** for cart, arrow, menu icons
- **@radix-ui/react-dialog** or **shadcn/ui Sheet** for mobile menu & cart slide-over
- **Zustand** for `isMenuOpen`, `isCartOpen`, `cartItems`

### 3.2 Hero Product Slider (Screenshot 1)
- **embla-carousel-react** for left/right arrow product switching
- **framer-motion** for floating bottle, peach slice & cartoon peach entry/hover motion
- Layered transparent PNG/WebP assets exported from Figma:
  - Orange circular backdrop (`#F28C4B`)
  - Bottle PNG (center)
  - Peach slice PNG (top-right rotated)
  - Cartoon peach face PNG (bottom-left)
- **Backend API:** `GET /api/products/featured`
- **DB Table:** `products` (`hero_image`, `ingredient_image`, `bg_color`, `slug`, `tagline`)

### 3.3 Ingredient Promise Stacked Cards (Screenshot 2)
- **Tailwind CSS** sticky/tilted overlapping card layout
- **framer-motion (`useScroll`, `useTransform`)** for card stacking on scroll
- Floating background fruits (cherries, tomato, bell pepper, peach, garlic) with parallax/blur
- Custom SVG cream line icons (corn with slash, oil drop with slash)
- **Backend API:** `GET /api/features`
- **DB Table:** `features` (`title`, `icon_url`, `description`, `display_order`)

### 3.4 Product Grid / Shop Cards (Screenshot 3)
- **Tailwind CSS Grid** (4-col desktop, responsive mobile)
- **framer-motion** for hover reveal: `ADD TO CART $12.00` + `VIEW PRODUCT ↗`
- **TanStack Query (`@tanstack/react-query`)** or Next.js `fetch` for caching
- **Next.js dynamic route** `/shop/[slug]`
- **Backend API:** `GET /api/products`, `GET /api/products/{slug}`
- **DB Tables:** `products` (price, stock, flavor_category, bottle_image, fruit_image)

### 3.5 Cart & Quick Add-to-Cart
- **Zustand (`persist`)** for guest cart in `localStorage`
- **Axios / fetch** for syncing logged-in cart
- **Radix Dialog / shadcn Sheet** for slide-over cart drawer
- **Backend API:** `GET/POST/PATCH/DELETE /api/cart`
- **Pydantic v2** validation
- **DB Tables:** `carts`, `cart_items`

### 3.6 Product Detail Page (`/shop/[slug]`)
- **Next.js `generateMetadata`** for per-product SEO/OpenGraph
- **Embla Carousel** or Next `<Image>` gallery
- **React Hook Form + Zod** for quantity selector / add-to-cart
- **Backend API:** `GET /api/products/{slug}`
- **Cloudinary** optimized image URLs (`f_auto,q_auto`)

### 3.7 User Authentication & Order History
- **FastAPI `OAuth2PasswordBearer`** + **python-jose** JWT tokens
- **passlib[bcrypt]** password hashing
- **HttpOnly Cookie** (recommended) or Zustand token state
- **React Hook Form + Zod** forms
- **DB Table:** `users`, `orders` (filtered by `user_id`)

### 3.8 Checkout & Payments
- **stripe** Python SDK: `POST /api/orders/create-checkout-session`
- **@stripe/stripe-js** (if using embedded checkout; otherwise redirect to Stripe URL)
- **FastAPI Webhook:** `POST /api/webhooks/stripe` to mark order `PAID`
- **Stripe CLI** for local webhook testing (`stripe listen --forward-to localhost:8000/api/webhooks/stripe`)
- **DB Tables:** `orders`, `order_items`

### 3.9 Image Processing & Asset Pipeline (Python Backend)
- **rembg** — automatic background removal for bottle/fruit photos
- **Pillow (PIL)** — resize, crop, WebP conversion, composite orange circle + bottle
- **python-multipart** + FastAPI `UploadFile` — admin image upload endpoint
- **cloudinary** Python SDK (or **boto3** for S3) — CDN storage

### 3.10 Admin Panel
- Option A (Fast): **SQLAdmin** or **FastAPI-Admin** auto dashboard
- Option B (Custom): Next.js `/admin` route + FastAPI `get_current_admin` dependency
- Upload new bottle → backend runs `rembg` → uploads to Cloudinary → saves URL in DB

### 3.11 Security, SEO & Performance
- **FastAPI `CORSMiddleware`** (allow Vercel frontend domain)
- **pydantic-settings** for `.env`
- **slowapi** rate limiting on `/auth` and `/cart`
- **Next.js Metadata API** + `sitemap.ts` + `robots.ts`
- **next/image** + Cloudinary auto-format/quality

---

## 4. Database Schema (PostgreSQL via SQLAlchemy)

```text
users
- id (PK, UUID/int)
- email (unique)
- hashed_password
- name
- is_admin (bool, default false)
- created_at

products
- id (PK)
- name (e.g., "Smoked Peach Chipotle")
- slug (unique, e.g., "smoked-peach-chipotle")
- price (numeric)
- flavor_category
- tagline (e.g., "Makes Other Sauces Insecure")
- description
- ingredients (JSON/array)
- hero_image_url (transparent PNG/WebP)
- fruit_image_url
- bottle_image_url
- bg_color (hex e.g., "#F4A261")
- stock (int)
- is_featured (bool)
- created_at

features
- id (PK)
- title ("NO CORN SYRUP")
- icon_url
- description
- display_order (int)

carts
- id (PK)
- user_id (FK users, nullable for guest session_id)
- session_id (nullable)
- created_at

cart_items
- id (PK)
- cart_id (FK carts)
- product_id (FK products)
- quantity (int)

orders
- id (PK)
- user_id (FK users, nullable)
- email
- total_amount
- stripe_session_id (unique)
- status (pending | paid | shipped | cancelled)
- created_at

order_items
- id (PK)
- order_id (FK orders)
- product_id (FK products)
- quantity
- unit_price