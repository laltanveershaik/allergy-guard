from io import BytesIO
from PIL import Image, ImageOps, ImageEnhance
import pytesseract
import os
from dotenv import load_dotenv
load_dotenv()

# Windows users: install Tesseract OCR and set TESSERACT_CMD in .env
tesseract_cmd = os.getenv("TESSERACT_CMD")
if tesseract_cmd:
    pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

def extract_text(image_bytes: bytes):
    try:
        image = Image.open(BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError("The uploaded file is not a valid image.") from exc

    image = ImageOps.exif_transpose(image)
    image.thumbnail((2400, 2400))
    gray = ImageOps.grayscale(image)
    gray = ImageEnhance.Contrast(gray).enhance(1.7)
    gray = ImageEnhance.Sharpness(gray).enhance(1.4)
    data = pytesseract.image_to_data(gray, output_type=pytesseract.Output.DICT, config="--psm 6")
    words, confidences = [], []
    for word, conf in zip(data["text"], data["conf"]):
        word = word.strip()
        try:
            score = float(conf)
        except (TypeError, ValueError):
            score = -1
        if word and score >= 0:
            words.append(word)
            confidences.append(score)
    text = " ".join(words)
    confidence = round(sum(confidences) / len(confidences), 1) if confidences else 0
    return text, confidence
