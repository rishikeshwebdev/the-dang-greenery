# DANGY — The Dang Greenery Website & Admin Panel

## Run locally
1. Extract the ZIP.
2. Open this folder in VS Code.
3. Open `index.html` with Live Server (or open it directly in a browser).

## Homepage slideshow
- Uses the seven supplied venue photos in `images/`.
- Automatically changes every 3 seconds.
- Includes photo indicators and a pause/play control.
- No download button is displayed. Note: a public website cannot fully prevent screenshots or saving images from a browser.

## Included
- Responsive premium green-themed homepage and content sections
- English/Gujarati language switch
- Dark/light theme toggle
- Seven-photo hero slideshow
- Gallery lightbox
- WhatsApp, phone, email and Google Maps links
- Stay/room booking clearly marked Coming Soon
- Privacy and Terms draft pages
- Automatic current year in footer

## Business details used
The Dang Greenery Cafe & Restaurant
Bheskatri Road, Opp. Forest Training Centre, Dungarda, Waghai, The Dang, Gujarat – 394730
Phone: 7859963384 / 9313338018
WhatsApp for product orders: 6206391340
Email: tdgreenery2026@gmail.com
Hours: 8:30 AM – 11:30 PM

## Important before publishing
- This is the front-end website package. Supabase authentication, database-backed admin panel, managed menu/product/offer/gallery content and private feedback/complaint storage are **not connected in this package**.
- Menu prices, product prices, stock, live offers, reviews, and room tariffs are not invented or displayed as facts. Confirm these with the owner before adding them.
- Verify the Google Maps pin, address spelling, business contact details, photo approvals and legal pages before launch.
- The language toggle translates elements explicitly marked for English/Gujarati; owner review of Gujarati wording is recommended.
- No paid services or billing are activated by this package.

## Food menu options
The Food & Café section includes three example menus: Veg Menu, Non-Veg Menu, and Dangi Cafe. Each offers View Photo, View PDF, and Download PDF. The dishes/prices are clearly marked as examples and must be replaced with owner-approved details before launch.

## Dangi Products WhatsApp ordering
The Dangi Products section displays four illustrative catalogue cards with product images and WhatsApp enquiry/order links prefilled for +91 62063 91340. These images are mock illustrative visuals; replace them with real owner-approved product photos and confirm actual products, availability and prices before publishing. Orders are enquiries through WhatsApp, not a website cart/payment system.

The Dangi Products section also includes a Dang-region feature photo and short catalogue benefits. Each product's WhatsApp button pre-fills a message naming that selected product; this remains an enquiry/order request, with availability and price confirmed by the business.

Product card images have been replaced with separate realistic illustrative scenes: ragi grains/flour, assorted local grains, a traditional meal, and woven handicrafts. These are design placeholders, not verified photos of the business's actual stock.


## Explore Dang (front-end enquiry phase)
Includes tourist-place cards, Gujarat Tourism / Dang district links, Google Maps directions, a tourist-guide enquiry link, official GSRTC link, and a taxi/travel enquiry form that opens WhatsApp. No guides or private operators are listed as verified; no fares are quoted. Distances/times are marked as preliminary estimates and should be verified from the restaurant pin before launch. Current destination card images are temporary local site imagery and must be replaced with destination-specific photographs before production. Online payment and provider-confirmed booking are not implemented.


## TEST Admin prototype (no backend)
- Open `admin.html` in the same browser as `index.html`; demo password is `dangtest`. This is not secure authentication.
- Replace the Veg, Non-Veg and Dangi Cafe menu photos; replace any of the five existing gallery photos; update the room preview photo and room price.
- Menu section intentionally shows only the category, `See Menu`, and a download icon; no individual dish list or prices.
- This prototype stores compressed image data in browser localStorage. Changes are local to that browser/device and do not sync to visitors or the owner's MAIN website. A backend/cloud storage and real authentication are needed for shared live updates.
- MAIN/original website is not modified by this package.


## DANGY Admin Panel (TEST build)
Open `admin.html` using Live Server. The temporary local access code is `dangtest`. The panel includes menu photo replacement for Veg/Non-Veg/Dangi Cafe, product CRUD, gallery replacement/add/delete, offers management, feedback/complaint review, contact details, room details, and dashboard totals.

**Important implementation limit:** Supabase/backend has not been connected. Content is saved in this browser's local storage and is not secure, not cross-device synced, and not a production authentication system. Password reset, secure admin login, and public multi-device publishing require the backend phase. Do not deploy this local admin as a secure owner panel yet. The owner MAIN site is not part of this TEST ZIP.


## DANGY package notes
- ZIP/package name: `DANGY_Admin_Panel_TEST.zip`.
- The original MAIN/owner package is not included as a modified deployment; this is a separate TEST copy.
- Admin sections: dashboard, menu photo manager (Veg/Non-Veg/Dangi Cafe), Dangi Products CRUD, gallery replace/add/delete, offers CRUD, feedback/complaints review and status, contact details, and Rooms/Stay details.
- Menu photo manager controls the photo files shown on the website; the site provides See Menu and Download controls for the three categories. It does not provide dish-by-dish price editing.
- Frontend-only persistence uses this browser's localStorage. It is not secure authentication, cannot reliably store large images beyond browser quota, and cannot publish changes to other customers/devices. Production-grade owner login, reset-password, shared feedback storage, and live publishing require a backend/cloud storage integration. Do not treat the local access code as secure.
