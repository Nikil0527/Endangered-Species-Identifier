# Endangered Species Identifier

Web app that can identify animals in user-uploaded photos and reports their real-world species information and conservation status

## Access
https://endangered-species-identifier.vercel.app

## Status
On and off progress since creating the repository, pushing occasional updates/improvements as needed

## What it does
- Upload or take a photo of an animal
- The app detects the species in the image, cross-referencing every label Vision detects for more accurate matches
- Verifies every confident match is actually an animal (via IUCN's real taxonomic data) before showing it, not just a plausible-sounding name
- Returns the animal's common/scientific name, IUCN Red List conservation status, population trend, habitat, behavior, size, and diet
- Shows an interactive map of real IUCN-reported country presence, plus the species' official range map
- When no single species can be confidently identified, offers real species suggestions to pick from instead of guessing
- Lets you download any result as an image
- Includes a "Recent Discoveries" gallery and an "Endangered Species Wiki" to browse real IUCN species lists by conservation status or region
- Caches lookups so repeat species are returned instantly (Utilizes MongoDB efficiently to reaccess data)

## Tech Stack
**Frontend**
- React (Vite)
- Axios (API)
- React Leaflet + Leaflet — interactive species range maps
- html2canvas — downloadable result cards

**Backend**
- Node.js + Express
- Multer for in-memory image upload handling
- world-countries — real country centroid coordinates for the range map

**Database**
- MongoDB (Atlas) with Mongoose — used as a cache for species/conservation/taxonomy lookups

**External APIs**
- Google Cloud Vision API — image label/object detection to identify species in photos
- Wikidata — resolves common names to scientific names, and finds real candidate species when only a group can be identified
- Wikipedia — species summaries, photos, and habitat/behavior/size/diet details
- IUCN Red List API — conservation status, population trend, country-level range data, and taxonomic kingdom verification
