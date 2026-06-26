# Endangered Species Identifier

## Status
On and off progress since creating the repository, pushing occasional updates/improvements as needed

Web app that can identify animals in user-uploaded photos and reports their real-world species information and conservation status

## What it does
- Upload or take a photo of an animal
- The app detects the species in the image
- Returns the animal's common/scientific name, IUCN Red List conservation status (e.g., Endangered, Vulnerable, Least Concern), and supporting details
- Caches lookups so repeat species are returned instantly

## Tech Stack
**Frontend**
- React (Vite)
- Axios (API)

**Backend**
- Node.js + Express
- Multer for in-memory image upload handling (no images are stored on disk)

**Database**
- MongoDB (Atlas) with Mongoose — used as a cache for species/conservation lookups

**External APIs**
- Google Cloud Vision API — image label/object detection to identify species in photos
- IUCN Red List API — conservation status and species details

## Setup
1. `npm install` in both `src/frontend` and `src/backend`
2. Create `src/backend/.env` with:
   ```
   PORT=5000
   MONGODB_URI=your_mongodb_atlas_connection_string
   GOOGLE_APPLICATION_CREDENTIALS=./google-credentials.json
   IUCN_API_TOKEN=your_iucn_red_list_api_token
   ```
3. Place your Google Cloud service account key at `src/backend/google-credentials.json`
4. Run `npm run dev` in `src/backend` (port 5000)
5. Run `npm run dev` in `src/frontend` (Vite dev server, proxies `/api` to the backend)
