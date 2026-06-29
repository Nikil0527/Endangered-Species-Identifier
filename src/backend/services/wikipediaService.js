import fetch from "node-fetch";

// cheap gate before the expensive group-suggestion lookup, so non-biological labels don't burn wasted requests
export function isTaxonomicDescription(description) {
  if (!description) return false;
  const desc = description.toLowerCase();

  if (/\b(species|genus|family|order|class|clade|taxon|group) of\b/.test(desc)) {
    return true;
  }

  // class noun must be the head/last word (e.g. "large bird"), not just mentioned via "of a mammal"
  if (
    !desc.includes(" of ") &&
    /\b(mammal|bird|insect|reptile|amphibian|fish|arachnid|crustacean|mollusk)s?$/.test(desc)
  ) {
    return true;
  }

  // requires both an animal-ish word and a rank word together, avoiding "instrument in the violin family"
  if (
    /\b(animal|creature|species)\b/.test(desc) &&
    /\b(family|order|genus|class|clade)\b/.test(desc)
  ) {
    return true;
  }

  return false;
}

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

// manually walks bracket depth to strip [[File:...]] blocks, since regex can't track nesting (e.g. captions with nested [[links]])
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

// strips wikitext markup down to plain readable text without a full parsing library
function cleanWikitext(text) {
  return removeImageEmbeds(text)
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    // convert {{cvt|10|cm}}-style measurement templates to plain text before the generic stripper deletes them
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
// excludes body-part measurements (e.g. "claws ... 10 cm long") that would otherwise match SIZE_CONTEXT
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

async function getFallbackImageUrl(claims) {
  const fileName = claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  return resolveCommonsFileUrl(fileName);
}

// pulls Habitat/Behaviour sections + range map from the full article; canonical title is
// resolved once up front since species pages are often titled by common name (redirects)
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

    const size = extractFacts(description, isSizeSentence) ?? extractFacts(behavior, isSizeSentence);
    const diet = extractFacts(dietSectionText ?? behavior, isDietSentence);

    return { habitat, behavior, rangeMapUrl, fallbackImageUrl, size, diet };
  } catch {
    return empty;
  }
}
