# Sarti Ethiopian Couture

Build the responsive web app and installable PWA for Sarti's Fashion, starting with the brand theme and Ethiopic typography.

### Locked
- Project Name: Sarti's Fashion
- Brand Colors:
  - Ivory: #F8F5F0 (Primary light background and clean canvas)
  - Champagne Gold: #C6A46A (Luxury primary accent, CTAs, fine borders, badges)
  - Dusty Rose: #D8B6B0 (Secondary warm accent, highlights, subtle romantic tones)
  - Charcoal: #24201F (Primary text, high-contrast dark surfaces, editorial headers)
- Languages & Typography:
  - Multilingual support for English and Amharic with persistent language toggle (remembered across sessions).
  - Proper Ethiopic typography: Use Google Fonts Noto Serif Ethiopic / Noto Sans Ethiopic for authentic Amharic rendering, paired with an editorial serif (Playfair Display or Cormorant Garamond) and clean sans-serif for Latin text.
- PWA & Mobile Experience:
  - Installable progressive web app with web app manifest, mobile viewport optimization, touch-friendly navigation, and install prompt.
- Architecture & Features (referencing the attached specification):
  - Premium Homepage: Hero with luxury brand storytelling, featured collections preview, designer profile spotlight, client testimonials, quick appointment CTA.
  - Designer Profile: Atelier story, craftsmanship philosophy, Ethiopian couture heritage.
  - Fashion Collections & Design Details: Category filtering, detailed design showcase with fabric/craftsmanship notes and high-resolution visuals.
  - Services: Bespoke tailoring, bridal couture, cultural attire, fashion consulting.
  - Portfolio Gallery: Curated visual gallery with category filters and lightbox view.
  - Booking System: Interactive appointment scheduling (service selection, date/time picker, contact & measurement notes, confirmation).
  - Birthday Surprise Page: Dedicated feature for booking custom celebration outfits, surprise styling gifts, and bespoke packages.
  - Contact Page: Atelier location, contact details, inquiry form, social channels.
  - Admin Dashboard: Protected dashboard to manage collections, designs, appointments, services, testimonials, gallery, and site settings.
- Backend & Database Architecture:
  - PostgreSQL schema on Supabase / Lovable Cloud with tables:
    - profiles
    - categories
    - designs
    - services
    - appointments
    - testimonials
    - gallery_images
    - website_settings
  - Row Level Security (RLS) policies, input validation, and secure storage for design imagery.

### Open
- Initial seed data reflecting Sarti's luxury Ethiopian couture catalog, authentic Amharic translations for all core UI elements, categories, and sample designs.
- Complete client-side state handling and toast notifications for booking submissions, inquiries, and language switching.
- Admin dashboard interface with tabs for managing appointments, catalog items, and settings.
- Graceful offline and loading states suited to high-end fashion browsing.

build a real working app, not a clickable prototype; the screen and kit files show layout, content and look (a wireframe's, structure only) and are never code to copy. The screens are the moments the user designed, not the whole product. Before building, walk through each flow as its user would and design what the pictures leave out, as a product designer would for this product: the steps a flow needs to finish and how the app responds to what the user does, including the moments its users will actually run into, like waiting on something or finding nothing yet. Add nothing a user of this product would never meet, and keep an app the user wants simple, simple. Never leave a step the product's core flows need as "coming soon", unless the brief says the user chose to. Where such a step needs an outside service, build every part up to it and say in your reply what's left to connect. Fill product gaps only, never a look the design set: an added step reuses the UI kit's tokens, chrome and parts and the nearest designed screen's layout, with no new visual direction. Look at every screen's picture before writing code. Build and check each screen at the canvas it was drawn at: phone 393×764, tablet landscape 1133×744, tablet portrait 744×1133, desktop 1280×832. After building, screenshot the app at those sizes and states, compare each finished screen with its picture, and fix every visual difference you didn't choose. End your reply with "Changed from the mockups": each deliberate change and why, and "Added beyond the mockups": each step, state or interaction you built that no screen shows.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f9488ff9-3d87-414b-9a06-e9a8ce48da43).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
