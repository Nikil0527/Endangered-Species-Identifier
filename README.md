# Endangered Species Identifier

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

## Project Structure
```
client/   React frontend (image upload UI, results display)
server/   Express backend (API routes, Vision/IUCN integration, MongoDB cache)
```

## Status
Not Completed yet
