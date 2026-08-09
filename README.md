# AI-LearnX — Functional Version

## Stack
- Frontend: React + Vite + Tailwind
- Backend: Flask REST API
- Database: SQLite
- AI: Google Gemini

## 1. Backend
Open terminal 1:
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```
Edit `backend/.env` and add your Gemini API key.
Then:
```powershell
python app.py
```
Backend: http://127.0.0.1:5000
Health: http://127.0.0.1:5000/api/health

## 2. Frontend
Open terminal 2:
```powershell
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

## Functional flow
1. Register as Faculty.
2. Create a course.
3. Upload a PDF/PPT/DOC/TXT material.
4. Create an assignment.
5. Logout.
6. Register as Student.
7. Enroll in the course.
8. Open course, view material, ask AI and submit assignment.
9. Generate/save/attempt AI quizzes.
10. Generate flashcards and view analytics.

If Gemini is not configured, normal login/course/assignment/database features still work; AI endpoints will report that the key is missing.
