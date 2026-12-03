# AllergyGuard AI

A full-stack food ingredient label screening demo using HTML/CSS/JavaScript, Flask, Tesseract OCR and Supabase Auth/Postgres.

## What it does
1. User signs up/signs in with Supabase Auth.
2. User selects allergens to watch.
3. User uploads a JPG/PNG/WEBP ingredient-label photo.
4. Flask uses Tesseract OCR to extract visible text.
5. A transparent synonym matcher checks the text against selected allergens.
6. Results and extracted text are saved to Supabase under the signed-in user.

**Important safety limitation:** This is a prototype text-screening aid, not a clinically validated allergy detector. OCR can misread labels; the dictionary is incomplete; ingredient names and allergen disclosure rules vary by country; and the system cannot determine cross-contact or guarantee safety. A "no match" result is not a "safe to eat" result. Always inspect the full packaging and consult a qualified clinician/manufacturer where needed.

## 1. Create Supabase project
1. Create a project at https://supabase.com/.
2. In Project Settings → API, copy the Project URL and `anon` / publishable key.
3. Open SQL Editor and run all contents of `supabase/schema.sql`.
4. In Authentication → Providers, ensure Email is enabled.
5. For local testing, Authentication → URL Configuration: set Site URL to `http://127.0.0.1:5500`. Add `http://localhost:5500` to Redirect URLs if needed.
6. Email confirmation may be enabled. If enabled, confirm the signup email before signing in.

## 2. Configure frontend
Open `config.js` and replace:
- `https://YOUR-PROJECT.supabase.co` with your Supabase Project URL.
- `YOUR_SUPABASE_ANON_KEY` with the Supabase anon/publishable key.

Never use the `service_role` key in frontend code.

## 3. Install Tesseract OCR
Tesseract is a separate system program; installing the Python package alone is not enough.
- Windows: install Tesseract OCR using the UB Mannheim Windows installer: https://github.com/UB-Mannheim/tesseract/wiki
- During installation, note the path to `tesseract.exe` (commonly `C:\\Program Files\\Tesseract-OCR\\tesseract.exe`).
- If it is not on PATH, copy `backend/.env.example` to `backend/.env`, then set `TESSERACT_CMD` to that path. `python-dotenv` is included; `app.py` loads it if you add the two lines below near the top: `from dotenv import load_dotenv` and `load_dotenv()`.

## 4. Install Python packages
Open a terminal in the project folder:
```bash
cd backend
python -m venv venv
```
Windows:
```bash
venv\\Scripts\\activate
```
macOS/Linux:
```bash
source venv/bin/activate
```
Then:
```bash
pip install -r requirements.txt
```

## 5. Start backend
From the `backend` folder with the virtual environment active:
```bash
python app.py
```
Expected local API: `http://127.0.0.1:5000`
Test in a browser: `http://127.0.0.1:5000/api/health`

## 6. Start frontend
Open a second terminal at the project root:
```bash
python -m http.server 5500
```
Open `http://127.0.0.1:5500` in your browser. Do not double-click `index.html`; use the local server so the app runs from a consistent origin.

## 7. First use
1. Create an account and confirm email if required.
2. Sign in.
3. Open Allergy profile and select the allergens to check; save.
4. Open Food scanner and upload a clear, close-up photo of the ingredients list.
5. Review extracted text and matches carefully. The app saves the scan to your Supabase account.
<img width="1440" height="1000" alt="01-dashboard" src="https://github.com/user-attachments/assets/fd204ad7-a17f-40eb-9c42-1d5c746c0f62" />
<img width="1440" height="1000" alt="02-food-scanner" src="https://github.com/user-attachments/assets/21e8a3e0-375b-49e0-b4a1-4019e8414540" />
<img width="1440" height="1000" alt="04-scan-history" src="https://github.com/user-attachments/assets/bcb4fc46-6eed-40b1-89a2-0ad39dafa630" />


## Troubleshooting
- **"Add Supabase URL and anon key"**: check `config.js` values; refresh page.
- **Invalid API key / 401**: use the project's anon/publishable key, not service role.
- **Email not confirmed**: open the Supabase confirmation email or adjust email confirmation settings for local demo testing.
- **TesseractNotFoundError**: install Tesseract and set `TESSERACT_CMD` in `backend/.env`; ensure `app.py` loads dotenv.
- **CORS / failed fetch**: keep frontend on port 5500 and Flask on port 5000.
- **No text detected**: retake the photo in bright light, keep the label flat, in focus and filling most of the image.
- **Supabase RLS error**: run the complete `schema.sql`; verify you are signed in.

## Project structure
```text
AllergyGuard-AI/
├── index.html
├── style.css
├── script.js
├── config.js
├── backend/
│   ├── app.py
│   ├── scanner.py
│   ├── allergen_detector.py
│   ├── requirements.txt
│   └── .env.example
└── supabase/
    └── schema.sql
```
