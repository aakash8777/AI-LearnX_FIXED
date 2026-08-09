import json
import os
from groq import Groq


def _client():
    key = os.getenv("GROQ_API_KEY")

    if not key:
        return None

    return Groq(api_key=key)


def ask_gemini(prompt):
    client = _client()

    if not client:
        return "Groq is not configured. Add GROQ_API_KEY to backend/.env."

    response = client.chat.completions.create(
        model=os.getenv(
            "GROQ_MODEL",
            "llama-3.3-70b-versatile"
        ),
        messages=[
            {
                "role": "system",
                "content": "You are AI-LearnX AI Tutor. Explain clearly for college students."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3
    )

    return response.choices[0].message.content.strip()


def _json_from_text(text):
    text = text.strip()

    if text.startswith("```"):
        text = text.replace("```json", "")
        text = text.replace("```", "")
        text = text.strip()

    return json.loads(text)


def generate_quiz(topic, count=5, source_text=""):

    prompt = f"""
Create {count} multiple-choice questions for a college student.

Topic:
{topic}

Source material:
{source_text[:12000]}

Return ONLY a JSON array.

Each item must contain:

{{
    "question": "...",
    "options": ["...", "...", "...", "..."],
    "answer": 0,
    "explanation": "..."
}}

answer must be the zero-based correct option index.
"""

    return _json_from_text(
        ask_gemini(prompt)
    )


def generate_flashcards(topic, count=8, source_text=""):

    prompt = f"""
Create {count} study flashcards.

Topic:
{topic}

Source material:
{source_text[:12000]}

Return ONLY a JSON array of objects:

[
    {{
        "front": "...",
        "back": "..."
    }}
]
"""

    return _json_from_text(
        ask_gemini(prompt)
    )