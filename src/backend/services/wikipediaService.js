import fetch from "node-fetch";

// real taxonomic Wikipedia pages describe themselves this way ("Genus of snakes",
// "Family of insects", "Herbivorous mammal") - generic/non-animal pages (e.g. "Snout"
// -> "extended part of an animal's mouth", "Blue" -> a color) merely mention an
// animal-class word in passing, so checking for the word alone isn't enough.
// Used as a cheap gate before the expensive group-suggestion lookup in
// routes/identify.js, so non-biological Vision labels (colors, body parts, etc.)
// don't each burn ~15 wasted requests trying to find species suggestions for them
export function isTaxonomicDescription(description) {
  if (!description) return false;
  const desc = description.toLowerCase();

  // "genus of snakes", "family of insects", "order of amphibians", "group of birds..."
  if (/\b(species|genus|family|order|class|clade|taxon|group) of\b/.test(desc)) {
    return true;
  }

  // "herbivorous mammal", "large bird" - the class noun is the head/last word, not
  // just mentioned via "of a mammal" (which is excluded by the " of " check below)
  if (
    !desc.includes(" of ") &&
    /\b(mammal|bird|insect|reptile|amphibian|fish|arachnid|crustacean|mollusk)s?$/.test(desc)
  ) {
    return true;
  }

  // "striped animal in the equid family", "creature in the cat genus" - requires
  // both an animal-ish word and a rank word together, to avoid false positives
  // like "instrument in the violin family"
  if (
    /\b(animal|creature|species)\b/.test(desc) &&
    /\b(family|order|genus|class|clade)\b/.test(desc)
  ) {
    return true;
  }

  return false;
}

// fetches a short descriptive summary + photo for a species, since Vision/IUCN
// only provide identification and status, not habitat/diet/appearance detail
export async function getSpeciesSummary(name) {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`,
      { headers: { "User-Agent": "EndangeredSpeciesIdentifier/1.0" } }
    );
    if (!res.ok) return null;

    const data = await res.json();
    if (data.type === "disambiguation") return null;

    return {
      extract: data.extract ?? null,
      imageUrl: data.thumbnail?.source ?? null,
      description: data.description ?? null,
    };
  } catch {
    return null;
  }
}

// removes every [[File:...]]/[[Image:...]] block, correctly handling brackets
// nested inside the caption (e.g. "[[File:x.jpg|alt=...|seen in [[Russia]]]]") -
// a regex can't track nesting depth, so this walks the string manually
function removeImageEmbeds(text) {
  const FILE_START = /\[\[(File|Image):/gi;
  let result = "";
  let cursor = 0;
  let match;

  while ((match = FILE_START.exec(text))) {
    result += text.slice(cursor, match.index);
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < text.length && depth > 0) {
      if (text.startsWith("[[", i)) {
        depth++;
        i += 2;
      } else if (text.startsWith("]]", i)) {
        depth--;
        i += 2;
      } else {
        i++;
      }
    }
    cursor = i;
    FILE_START.lastIndex = i;
  }
  result += text.slice(cursor);
  return result;
}

// strips common wikitext markup ([[links]], <ref> citations, {{templates}}, bold/italic,
// headers) down to plain readable text - good enough for displaying real article
// content without pulling in a full wikitext-parsing library
function cleanWikitext(text) {
  return removeImageEmbeds(text)
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    // {{cvt|10|cm}} / {{cvt|200|-|260|kg}} / {{convert|300|kg|lb}} encode real
    // measurements as template params - convert to plain "10 cm" / "200-260 kg"
    // before the generic template stripper below would delete them entirely
    .replace(/\{\{c(?:vt|onvert)\|([\d.]+)\|[-–]\|([\d.]+)\|(\w+)[^}]*\}\}/gi, "$1-$2 $3")
    .replace(/\{\{c(?:vt|onvert)\|([\d.]+)\|(\w+)[^}]*\}\}/gi, "$1 $2")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "") // run twice to catch one level of nesting
    .replace(/\[\[([^\]]*)\]\]/g, (_, inner) => inner.split("|").pop()) // [[a|b|display]] -> display
    .replace(/'''([^']*)'''/g, "$1")
    .replace(/''([^']*)''/g, "$1")
    .replace(/==+\s*[^=]+\s*==+/g, "")
    .replace(/\[\[|\]\]/g, "") // any leftover unmatched brackets
    .replace(/\n{2,}/g, "\n\n")
    .trim();
}

const HABITAT_SECTION = /habitat|distribution|range|geograph/i;
const BEHAVIOR_SECTION = /behaviou?r|social|ecology/i;
const DESCRIPTION_SECTION = /^description$|appearance|physical/i;
const DIET_SECTION = /diet|hunting|feeding|food/i;

const SIZE_UNIT = /\b\d+(\.\d+)?\s?(cm|mm|kg|g|grams?|kilograms?|lbs?|pounds?|ft|feet|in|inches|m)\b/i;
const SIZE_CONTEXT =
  /\b(weigh\w*|weight|length|long|tall|height|mass|head-to-body|shoulder|reach(es|ed)?|grows?|measures?|averages?|span|snout-to-vent|wingspan)\b/i;
// a sentence with a unit alone often refers to a body part (claw/fur length), not
// overall body size - exclude those even if they happen to also match SIZE_CONTEXT
// (e.g. "claws ... can reach 10 cm long" matches "long" but isn't body size)
const BODY_PART_EXCLUDE =
  /\b(claws?|teeth|tooth|tails?|ears?|furs?|hairs?|paws?|noses?|tongues?|horns?|fins?|whiskers?|wings?|beaks?|feathers?)\b/i;
const DIET_PATTERN = /\b(eats?|feeds? on|prey|diet|carnivor\w*|herbivor\w*|omnivor\w*|hunts?|forages?|consumes?)\b/i;

const isSizeSentence = (s) => SIZE_UNIT.test(s) && SIZE_CONTEXT.test(s) && !BODY_PART_EXCLUDE.test(s);
const isDietSentence = (s) => DIET_PATTERN.test(s);

function splitSentences(text) {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// pulls just 1-2 sentences matching a predicate out of a longer text, rather than
// showing the whole section - keeps the "size"/"diet" facts short, as requested
function extractFacts(text, predicate, max = 2) {
  if (!text) return null;
  const matches = splitSentences(text).filter(predicate).slice(0, max);
  return matches.length ? matches.join(" ") : null;
}

async function fetchSectionText(canonicalTitle, section) {
  if (!section) return null;
  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
      canonicalTitle
    )}&prop=wikitext&section=${section.index}&format=json`,
    { headers: { "User-Agent": "EndangeredSpeciesIdentifier/1.0" } }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const raw = data.parse?.wikitext?.["*"];
  return raw ? cleanWikitext(raw) : null;
}

async function resolveCommonsFileUrl(fileName) {
  if (!fileName) return null;
  const fileRes = await fetch(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      "File:" + fileName
    )}&prop=imageinfo&iiprop=url&format=json`
  );
  if (!fileRes.ok) return null;
  const fileData = await fileRes.json();
  const page = Object.values(fileData.query?.pages ?? {})[0];
  return page?.imageinfo?.[0]?.url ?? null;
}

async function getWikidataClaims(canonicalTitle) {
  const entityRes = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&titles=${encodeURIComponent(
      canonicalTitle
    )}&props=claims&format=json`
  );
  if (!entityRes.ok) return null;
  const entityData = await entityRes.json();
  return Object.values(entityData.entities ?? {})[0]?.claims ?? null;
}

async function getRangeMapUrl(canonicalTitle, claims) {
  const fileName = claims?.P181?.[0]?.mainsnak?.datavalue?.value;
  return resolveCommonsFileUrl(fileName);
}

// fallback photo source for species whose Wikipedia article lacks a lead image
// (the REST summary's thumbnail) but still has a Wikidata-recorded image (P18) -
// real data either way, never a placeholder/fabricated photo
async function getFallbackImageUrl(claims) {
  const fileName = claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  return resolveCommonsFileUrl(fileName);
}

// pulls real "Habitat/Distribution" and "Behaviour/Ecology" sections from the full
// Wikipedia article (not just the lead summary), plus a real range map image (via
// Wikidata's P181) if one exists - returns null fields rather than guessing/fabricating
// when the article genuinely doesn't have that section/map.
//
// many species pages are titled by common name (e.g. "Panthera tigris" redirects to
// "Tiger"), so the canonical title is resolved once up front and reused for every
// subsequent call - otherwise each API independently fails to follow the redirect
export async function getEnrichedDetails(scientificName) {
  const empty = {
    habitat: null,
    behavior: null,
    rangeMapUrl: null,
    fallbackImageUrl: null,
    size: null,
    diet: null,
  };
  try {
    const listRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
        scientificName
      )}&prop=sections&redirects=1&format=json`,
      { headers: { "User-Agent": "EndangeredSpeciesIdentifier/1.0" } }
    );
    if (!listRes.ok) return empty;
    const listData = await listRes.json();
    const canonicalTitle = listData.parse?.title ?? scientificName;
    const sections = listData.parse?.sections ?? [];

    const habitatSection = sections.find((s) => HABITAT_SECTION.test(s.line));
    const behaviorSection = sections.find((s) => BEHAVIOR_SECTION.test(s.line));
    const descriptionSection = sections.find((s) => DESCRIPTION_SECTION.test(s.line));
    // a dedicated "Hunting and diet" section (when one exists) beats mining the
    // general behavior text, which often only covers timing/territory, not food
    const dietSection = sections.find((s) => DIET_SECTION.test(s.line)) ?? behaviorSection;
    const claims = await getWikidataClaims(canonicalTitle);

    const [habitat, behavior, description, dietSectionText, rangeMapUrl, fallbackImageUrl] =
      await Promise.all([
        fetchSectionText(canonicalTitle, habitatSection),
        fetchSectionText(canonicalTitle, behaviorSection),
        fetchSectionText(canonicalTitle, descriptionSection),
        dietSection === behaviorSection ? null : fetchSectionText(canonicalTitle, dietSection),
        getRangeMapUrl(canonicalTitle, claims),
        getFallbackImageUrl(claims),
      ]);

    // "size"/"diet" are a couple of fact-bearing sentences pulled out of the fuller
    // sections above, not a separate fetch - keeps these short, as requested
    const size = extractFacts(description, isSizeSentence) ?? extractFacts(behavior, isSizeSentence);
    const diet = extractFacts(dietSectionText ?? behavior, isDietSentence);

    return { habitat, behavior, rangeMapUrl, fallbackImageUrl, size, diet };
  } catch {
    return empty;
  }
}
