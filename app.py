import json
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
load_dotenv()
from scanner import extract_text
from allergen_detector import analyze_ingredients

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": ["http://127.0.0.1:5500", "http://localhost:5500", "http://127.0.0.1:5000", "http://localhost:5000"]}})
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
ALLOWED = {"image/jpeg", "image/png", "image/webp"}

@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "AllergyGuard AI OCR API"})

@app.post("/api/scan")
def scan():
    if "image" not in request.files:
        return jsonify({"error": "Please upload an ingredient label image."}), 400
    image = request.files["image"]
    if not image.filename:
        return jsonify({"error": "No image selected."}), 400
    if image.mimetype not in ALLOWED:
        return jsonify({"error": "Only JPG, PNG and WEBP images are supported."}), 415
    try:
        allergens = json.loads(request.form.get("allergens", "[]"))
        if not isinstance(allergens, list) or not allergens:
            return jsonify({"error": "Select at least one allergen in your profile."}), 400
        allergens = [str(x).strip() for x in allergens if str(x).strip()]
        raw = image.read()
        extracted, confidence = extract_text(raw)
        result = analyze_ingredients(extracted, allergens, confidence)
        return jsonify(result)
    except json.JSONDecodeError:
        return jsonify({"error": "Allergen list was not valid JSON."}), 400
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        app.logger.exception("Scan failed")
        return jsonify({"error": "Could not process this image. Try a clearer photo."}), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5000")), debug=True)
