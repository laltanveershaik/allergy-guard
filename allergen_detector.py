import re
import unicodedata

# Transparent starter dictionary. Add region-specific synonyms only after checking
# them against reliable food-safety references. This is a text matcher, not an ML diagnosis.
SYNONYMS = {
    "milk": ["milk", "milk powder", "whey", "casein", "caseinate", "butter", "cream", "cheese", "ghee", "lactalbumin", "lactoglobulin"],
    "eggs": ["egg", "eggs", "egg white", "egg yolk", "albumin", "ovalbumin", "mayonnaise"],
    "peanuts": ["peanut", "peanuts", "groundnut", "groundnuts", "arachis"],
    "tree nuts": ["almond", "hazelnut", "walnut", "cashew", "pistachio", "pecan", "macadamia", "brazil nut", "pine nut"],
    "soy": ["soy", "soya", "soybean", "soybeans", "soya lecithin", "soy lecithin", "tempeh", "tofu", "miso"],
    "wheat": ["wheat", "wheat flour", "semolina", "durum", "spelt", "farina", "bulgur", "triticale"],
    "fish": ["fish", "anchovy", "sardine", "salmon", "tuna", "cod", "fish sauce"],
    "crustaceans": ["crab", "prawn", "shrimp", "lobster", "crayfish", "crustacean"],
    "sesame": ["sesame", "sesame seed", "tahini", "til"],
    "mustard": ["mustard", "mustard seed"],
    "celery": ["celery", "celeriac"],
    "lupin": ["lupin", "lupine"],
    "molluscs": ["mollusc", "mollusk", "oyster", "mussel", "clam", "squid", "octopus"],
    "sulphites": ["sulphite", "sulfite", "sulphur dioxide", "sulfur dioxide", "e220", "e221", "e222", "e223", "e224", "e226", "e227", "e228"]
}

def normalize(value):
    value = unicodedata.normalize("NFKC", value or "").lower()
    return re.sub(r"\s+", " ", value)

def analyze_ingredients(extracted_text, selected_allergens, confidence=0):
    text = normalize(extracted_text)
    matches = []
    for selected in selected_allergens:
        key = normalize(str(selected))
        terms = SYNONYMS.get(key, [key])
        for term in terms:
            pattern = r"(?<![a-z0-9])" + re.escape(normalize(term)) + r"(?![a-z0-9])"
            found = re.search(pattern, text)
            if found:
                matches.append({"allergen": str(selected), "matched_text": found.group(0)})
                break

    # Conservative review state when OCR found almost nothing.
    if len(text.strip()) < 12:
        status = "UNCERTAIN"
    elif matches:
        status = "MATCH"
    else:
        status = "CLEAR"
    return {
        "status": status,
        "matches": matches,
        "extracted_text": extracted_text,
        "ocr_confidence": confidence,
        "notice": "Text screening only. Verify the complete label and precautionary statements; this cannot rule out allergens or cross-contact."
    }
