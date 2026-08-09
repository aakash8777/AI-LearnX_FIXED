import json
import os
import uuid
from pathlib import Path
from functools import wraps

import jwt
from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

from models import get_db, init_db
from services.gemini_service import (
    ask_gemini,
    generate_quiz,
    generate_flashcards,
)


# =========================================================
# ENVIRONMENT
# =========================================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


# =========================================================
# FLASK APP
# =========================================================

app = Flask(__name__)

app.config["SECRET_KEY"] = os.getenv(
    "SECRET_KEY",
    "change-this-secret"
)

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)


# =========================================================
# CORS
# =========================================================

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                FRONTEND_URL,
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ]
        }
    },
    supports_credentials=True,
)


# =========================================================
# UPLOADS
# =========================================================

UPLOAD_DIR = BASE_DIR.parent / "uploads"

UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True
)

ALLOWED_EXT = {
    ".pdf",
    ".ppt",
    ".pptx",
    ".doc",
    ".docx",
    ".txt",
    ".md",
}


# =========================================================
# DATABASE
# =========================================================

init_db()


# =========================================================
# JWT TOKEN
# =========================================================

def make_token(user):

    return jwt.encode(
        {
            "id": user["id"],
            "name": user["name"],
            "role": user["role"],
        },
        app.config["SECRET_KEY"],
        algorithm="HS256",
    )


# =========================================================
# AUTH MIDDLEWARE
# =========================================================

def auth_required(fn):

    @wraps(fn)
    def wrapper(*args, **kwargs):

        header = request.headers.get(
            "Authorization",
            ""
        )

        if not header.startswith("Bearer "):

            return jsonify(
                message="Login required"
            ), 401

        token = header[7:]

        try:

            request.user = jwt.decode(
                token,
                app.config["SECRET_KEY"],
                algorithms=["HS256"],
            )

        except jwt.ExpiredSignatureError:

            return jsonify(
                message="Token expired"
            ), 401

        except jwt.InvalidTokenError:

            return jsonify(
                message="Invalid token"
            ), 401

        except Exception:

            return jsonify(
                message="Authentication failed"
            ), 401

        return fn(*args, **kwargs)

    return wrapper


# =========================================================
# ROLE MIDDLEWARE
# =========================================================

def faculty_only(fn):

    @wraps(fn)
    def wrapper(*args, **kwargs):

        if request.user["role"] != "faculty":

            return jsonify(
                message="Faculty access required"
            ), 403

        return fn(*args, **kwargs)

    return wrapper


def student_only(fn):

    @wraps(fn)
    def wrapper(*args, **kwargs):

        if request.user["role"] != "student":

            return jsonify(
                message="Student access required"
            ), 403

        return fn(*args, **kwargs)

    return wrapper


# =========================================================
# FILE TEXT EXTRACTION
# =========================================================

def extract_text(path):

    suffix = path.suffix.lower()

    try:

        # TXT / MD
        if suffix in {".txt", ".md"}:

            return path.read_text(
                encoding="utf-8",
                errors="ignore"
            )


        # PDF
        if suffix == ".pdf":

            from pypdf import PdfReader

            reader = PdfReader(str(path))

            return "\n".join(
                page.extract_text() or ""
                for page in reader.pages
            )


        # DOC / DOCX
        if suffix in {".doc", ".docx"}:

            from docx import Document

            document = Document(str(path))

            return "\n".join(
                paragraph.text
                for paragraph in document.paragraphs
            )


        # PPT / PPTX
        if suffix in {".ppt", ".pptx"}:

            from pptx import Presentation

            presentation = Presentation(
                str(path)
            )

            return "\n".join(
                shape.text
                for slide in presentation.slides
                for shape in slide.shapes
                if hasattr(shape, "text")
            )

    except Exception as exc:

        return f"Text extraction unavailable: {exc}"

    return ""


# =========================================================
# HEALTH
# =========================================================

@app.get("/api/health")
def health():

    return jsonify(
        status="ok",
        app="AI-LearnX"
    )


# =========================================================
# AUTH - REGISTER
# =========================================================

@app.post("/api/auth/register")
def register():

    data = request.get_json(
        silent=True
    ) or {}

    name = str(
        data.get("name", "")
    ).strip()

    email = str(
        data.get("email", "")
    ).strip().lower()

    password = str(
        data.get("password", "")
    )

    role = data.get(
        "role",
        "student"
    )


    if (
        not name
        or "@" not in email
        or len(password) < 6
        or role not in ("student", "faculty")
    ):

        return jsonify(
            message="Enter valid details. Password must be at least 6 characters."
        ), 400


    conn = get_db()

    try:

        cur = conn.execute(
            """
            INSERT INTO users
            (
                name,
                email,
                password_hash,
                role
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                name,
                email,
                generate_password_hash(password),
                role,
            ),
        )

        conn.commit()

        user = conn.execute(
            """
            SELECT
                id,
                name,
                email,
                role
            FROM users
            WHERE id=?
            """,
            (cur.lastrowid,),
        ).fetchone()

    except Exception:

        conn.rollback()
        conn.close()

        return jsonify(
            message="Email already registered"
        ), 409

    conn.close()

    safe_user = dict(user)

    return jsonify(
        token=make_token(safe_user),
        user=safe_user
    ), 201


# =========================================================
# AUTH - LOGIN
# =========================================================

@app.post("/api/auth/login")
def login():

    data = request.get_json(
        silent=True
    ) or {}

    email = str(
        data.get("email", "")
    ).strip().lower()

    password = str(
        data.get("password", "")
    )


    conn = get_db()

    user = conn.execute(
        """
        SELECT *
        FROM users
        WHERE email=?
        """,
        (email,),
    ).fetchone()

    conn.close()


    if (
        not user
        or not check_password_hash(
            user["password_hash"],
            password
        )
    ):

        return jsonify(
            message="Invalid email or password"
        ), 401


    safe_user = {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
    }


    return jsonify(
        token=make_token(safe_user),
        user=safe_user
    )


# =========================================================
# AUTH - CURRENT USER
# =========================================================

@app.get("/api/auth/me")
@auth_required
def me():

    conn = get_db()

    user = conn.execute(
        """
        SELECT
            id,
            name,
            email,
            role
        FROM users
        WHERE id=?
        """,
        (request.user["id"],),
    ).fetchone()

    conn.close()


    if not user:

        return jsonify(
            message="User not found"
        ), 404


    return jsonify(
        dict(user)
    )


# =========================================================
# COURSES - LIST
# =========================================================

@app.get("/api/courses")
@auth_required
def courses():

    conn = get_db()


    if request.user["role"] == "student":

        rows = conn.execute(
            """
            SELECT
                c.*,
                u.name AS faculty_name,

                EXISTS(
                    SELECT 1
                    FROM enrollments e
                    WHERE e.course_id = c.id
                    AND e.student_id = ?
                ) AS enrolled,

                (
                    SELECT COUNT(*)
                    FROM materials m
                    WHERE m.course_id = c.id
                ) AS material_count,

                (
                    SELECT COUNT(*)
                    FROM assignments a
                    WHERE a.course_id = c.id
                ) AS assignment_count

            FROM courses c

            JOIN users u
                ON u.id = c.faculty_id

            ORDER BY c.id DESC
            """,
            (request.user["id"],),
        ).fetchall()

    else:

        rows = conn.execute(
            """
            SELECT
                c.*,
                u.name AS faculty_name,

                0 AS enrolled,

                (
                    SELECT COUNT(*)
                    FROM materials m
                    WHERE m.course_id = c.id
                ) AS material_count,

                (
                    SELECT COUNT(*)
                    FROM assignments a
                    WHERE a.course_id = c.id
                ) AS assignment_count

            FROM courses c

            JOIN users u
                ON u.id = c.faculty_id

            WHERE c.faculty_id=?

            ORDER BY c.id DESC
            """,
            (request.user["id"],),
        ).fetchall()


    conn.close()

    return jsonify(
        [dict(row) for row in rows]
    )


# =========================================================
# COURSES - CREATE
# =========================================================

@app.post("/api/courses")
@auth_required
@faculty_only
def create_course():

    data = request.get_json(
        silent=True
    ) or {}


    if (
        not data.get("title")
        or not data.get("code")
    ):

        return jsonify(
            message="Title and code are required"
        ), 400


    conn = get_db()


    try:

        cur = conn.execute(
            """
            INSERT INTO courses
            (
                title,
                code,
                description,
                faculty_id
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                data["title"].strip(),
                data["code"].strip().upper(),
                data.get("description", ""),
                request.user["id"],
            ),
        )

        conn.commit()

        row = conn.execute(
            """
            SELECT *
            FROM courses
            WHERE id=?
            """,
            (cur.lastrowid,),
        ).fetchone()

    except Exception:

        conn.rollback()
        conn.close()

        return jsonify(
            message="Course code already exists"
        ), 409


    conn.close()

    return jsonify(
        dict(row)
    ), 201


# =========================================================
# COURSE - ENROLL
# =========================================================

@app.post("/api/courses/<int:course_id>/enroll")
@auth_required
@student_only
def enroll(course_id):

    conn = get_db()


    course = conn.execute(
        """
        SELECT id
        FROM courses
        WHERE id=?
        """,
        (course_id,),
    ).fetchone()


    if not course:

        conn.close()

        return jsonify(
            message="Course not found"
        ), 404


    try:

        conn.execute(
            """
            INSERT INTO enrollments
            (
                course_id,
                student_id
            )
            VALUES (?, ?)
            """,
            (
                course_id,
                request.user["id"],
            ),
        )

        conn.commit()

    except Exception:

        conn.rollback()


    conn.close()

    return jsonify(
        message="Course enrolled successfully"
    )


# =========================================================
# COURSE DETAIL
# =========================================================

@app.get("/api/courses/<int:course_id>")
@auth_required
def course_detail(course_id):

    conn = get_db()


    course = conn.execute(
        """
        SELECT
            c.*,
            u.name AS faculty_name

        FROM courses c

        JOIN users u
            ON u.id = c.faculty_id

        WHERE c.id=?
        """,
        (course_id,),
    ).fetchone()


    if not course:

        conn.close()

        return jsonify(
            message="Course not found"
        ), 404


    materials = conn.execute(
        """
        SELECT
            id,
            title,
            filename,
            file_url,
            description,
            created_at

        FROM materials

        WHERE course_id=?

        ORDER BY id DESC
        """,
        (course_id,),
    ).fetchall()


    assignments = conn.execute(
        """
        SELECT *
        FROM assignments
        WHERE course_id=?
        ORDER BY id DESC
        """,
        (course_id,),
    ).fetchall()


    conn.close()


    return jsonify(
        course=dict(course),
        materials=[
            dict(x)
            for x in materials
        ],
        assignments=[
            dict(x)
            for x in assignments
        ],
    )


# =========================================================
# MATERIAL UPLOAD
# =========================================================

@app.post("/api/materials")
@auth_required
@faculty_only
def upload_material():

    course_id = request.form.get(
        "course_id"
    )

    title = request.form.get(
        "title",
        ""
    ).strip()

    file = request.files.get(
        "file"
    )


    if (
        not course_id
        or not title
        or not file
    ):

        return jsonify(
            message="Course, title and file are required"
        ), 400


    suffix = Path(
        file.filename
    ).suffix.lower()


    if suffix not in ALLOWED_EXT:

        return jsonify(
            message="Allowed: PDF, PPT/PPTX, DOC/DOCX, TXT, MD"
        ), 400


    filename = (
        uuid.uuid4().hex
        + "_"
        + secure_filename(
            file.filename
        )
    )


    target = UPLOAD_DIR / filename

    file.save(target)


    text = extract_text(
        target
    )


    conn = get_db()


    cur = conn.execute(
        """
        INSERT INTO materials
        (
            course_id,
            title,
            filename,
            file_url,
            description,
            extracted_text,
            uploaded_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            course_id,
            title,
            file.filename,
            "/uploads/" + filename,
            request.form.get(
                "description",
                ""
            ),
            text,
            request.user["id"],
        ),
    )


    conn.commit()


    row = conn.execute(
        """
        SELECT *
        FROM materials
        WHERE id=?
        """,
        (cur.lastrowid,),
    ).fetchone()


    conn.close()


    return jsonify(
        dict(row)
    ), 201


# =========================================================
# SERVE UPLOADED FILE
# =========================================================

@app.get("/uploads/<path:name>")
def uploaded_file(name):

    return send_from_directory(
        UPLOAD_DIR,
        name
    )


# =========================================================
# ASSIGNMENTS - CREATE
# =========================================================

@app.post("/api/assignments")
@auth_required
@faculty_only
def create_assignment():

    data = request.get_json(
        silent=True
    ) or {}


    if (
        not data.get("course_id")
        or not data.get("title")
    ):

        return jsonify(
            message="Course and title are required"
        ), 400


    conn = get_db()


    owns = conn.execute(
        """
        SELECT id
        FROM courses
        WHERE id=?
        AND faculty_id=?
        """,
        (
            data["course_id"],
            request.user["id"],
        ),
    ).fetchone()


    if not owns:

        conn.close()

        return jsonify(
            message="Course not found"
        ), 404


    cur = conn.execute(
        """
        INSERT INTO assignments
        (
            course_id,
            title,
            description,
            due_date,
            max_marks
        )
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            data["course_id"],
            data["title"],
            data.get(
                "description",
                ""
            ),
            data.get(
                "due_date"
            ),
            data.get(
                "max_marks",
                100
            ),
        ),
    )


    conn.commit()


    row = conn.execute(
        """
        SELECT *
        FROM assignments
        WHERE id=?
        """,
        (cur.lastrowid,),
    ).fetchone()


    conn.close()


    return jsonify(
        dict(row)
    ), 201


# =========================================================
# ASSIGNMENTS - LIST
# =========================================================

@app.get("/api/assignments")
@auth_required
def list_assignments():

    conn = get_db()


    # =========================
    # FACULTY
    # =========================

    if request.user["role"] == "faculty":

        rows = conn.execute(
            """
            SELECT
                a.*,
                c.title AS course_title

            FROM assignments a

            JOIN courses c
                ON c.id = a.course_id

            WHERE c.faculty_id=?

            ORDER BY a.id DESC
            """,
            (request.user["id"],),
        ).fetchall()


    # =========================
    # STUDENT
    # =========================

    else:

        rows = conn.execute(
            """
            SELECT
                a.*,
                c.title AS course_title,

                s.id AS submission_id,
                s.answer,
                s.marks,
                s.feedback,
                s.submitted_at

            FROM assignments a

            JOIN courses c
                ON c.id = a.course_id

            LEFT JOIN submissions s
                ON s.assignment_id = a.id
                AND s.student_id = ?

            WHERE EXISTS(
                SELECT 1
                FROM enrollments e
                WHERE e.course_id = c.id
                AND e.student_id = ?
            )

            ORDER BY a.id DESC
            """,
            (
                request.user["id"],
                request.user["id"],
            ),
        ).fetchall()


    conn.close()


    return jsonify(
        [dict(row) for row in rows]
    )


# =========================================================
# ASSIGNMENT SUBMIT
# =========================================================

@app.post(
    "/api/assignments/<int:assignment_id>/submit"
)
@auth_required
@student_only
def submit_assignment(
    assignment_id
):

    data = request.get_json(
        silent=True
    ) or {}


    answer = str(
        data.get(
            "answer",
            ""
        )
    ).strip()


    if not answer:

        return jsonify(
            message="Answer is required"
        ), 400


    conn = get_db()


    assignment = conn.execute(
        """
        SELECT
            a.*

        FROM assignments a

        JOIN enrollments e
            ON e.course_id = a.course_id

        WHERE a.id=?
        AND e.student_id=?
        """,
        (
            assignment_id,
            request.user["id"],
        ),
    ).fetchone()


    if not assignment:

        conn.close()

        return jsonify(
            message="Assignment not found or course not enrolled"
        ), 404


    conn.execute(
        """
        INSERT INTO submissions
        (
            assignment_id,
            student_id,
            answer
        )
        VALUES (?, ?, ?)

        ON CONFLICT(
            assignment_id,
            student_id
        )

        DO UPDATE SET
            answer = excluded.answer,
            submitted_at = CURRENT_TIMESTAMP
        """,
        (
            assignment_id,
            request.user["id"],
            answer,
        ),
    )


    conn.commit()


    conn.close()


    return jsonify(
        message="Assignment submitted successfully"
    )


# =========================================================
# FACULTY - ALL SUBMISSIONS
# =========================================================

@app.get("/api/submissions")
@auth_required
@faculty_only
def submissions():

    conn = get_db()


    rows = conn.execute(
        """
        SELECT
            s.id,
            s.assignment_id,
            s.student_id,
            s.answer,
            s.marks,
            s.feedback,
            s.submitted_at,

            a.title AS assignment_title,
            a.max_marks,

            c.title AS course_title,
            c.code AS course_code,

            u.name AS student_name,
            u.email AS student_email

        FROM submissions s

        JOIN assignments a
            ON a.id = s.assignment_id

        JOIN courses c
            ON c.id = a.course_id

        JOIN users u
            ON u.id = s.student_id

        WHERE c.faculty_id=?

        ORDER BY s.id DESC
        """,
        (request.user["id"],),
    ).fetchall()


    conn.close()


    return jsonify(
        [dict(row) for row in rows]
    )


# =========================================================
# FACULTY - GRADE SUBMISSION
# =========================================================

@app.put(
    "/api/submissions/<int:submission_id>/grade"
)
@auth_required
@faculty_only
def grade_submission(
    submission_id
):

    data = request.get_json(
        silent=True
    ) or {}


    try:

        marks = int(
            data.get(
                "marks",
                0
            )
        )

    except Exception:

        return jsonify(
            message="Marks must be a number"
        ), 400


    feedback = str(
        data.get(
            "feedback",
            ""
        )
    ).strip()


    conn = get_db()


    row = conn.execute(
        """
        SELECT
            s.id,
            a.max_marks

        FROM submissions s

        JOIN assignments a
            ON a.id = s.assignment_id

        JOIN courses c
            ON c.id = a.course_id

        WHERE s.id=?
        AND c.faculty_id=?
        """,
        (
            submission_id,
            request.user["id"],
        ),
    ).fetchone()


    if not row:

        conn.close()

        return jsonify(
            message="Submission not found"
        ), 404


    if marks < 0:

        conn.close()

        return jsonify(
            message="Marks cannot be negative"
        ), 400


    if marks > row["max_marks"]:

        conn.close()

        return jsonify(
            message=f"Marks cannot exceed {row['max_marks']}"
        ), 400


    conn.execute(
        """
        UPDATE submissions

        SET
            marks=?,
            feedback=?

        WHERE id=?
        """,
        (
            marks,
            feedback,
            submission_id,
        ),
    )


    conn.commit()


    conn.close()


    return jsonify(
        message="Submission graded successfully"
    )


# =========================================================
# AI TUTOR
# =========================================================

@app.post("/api/ai/tutor")
@auth_required
def ai_tutor():

    data = request.get_json(
        silent=True
    ) or {}


    question = str(
        data.get(
            "prompt",
            ""
        )
    ).strip()


    material_id = data.get(
        "material_id"
    )


    if not question:

        return jsonify(
            message="Ask a question"
        ), 400


    context = ""


    if material_id:

        conn = get_db()


        material = conn.execute(
            """
            SELECT
                title,
                extracted_text

            FROM materials

            WHERE id=?
            """,
            (material_id,),
        ).fetchone()


        conn.close()


        if material:

            context = (
                "\nUse this uploaded material "
                "as context:\n"
                + material["extracted_text"][:14000]
            )


    answer = ask_gemini(
        "You are AI-LearnX Tutor. "
        "Answer accurately for a college student. "
        "Use simple language, examples and headings. "
        "If context is supplied, base the answer on it. "
        f"{context}\n"
        f"Student question: {question}"
    )


    conn = get_db()


    conn.execute(
        """
        INSERT INTO chat_history
        (
            user_id,
            material_id,
            prompt,
            response
        )
        VALUES (?, ?, ?, ?)
        """,
        (
            request.user["id"],
            material_id,
            question,
            answer,
        ),
    )


    conn.commit()

    conn.close()


    return jsonify(
        answer=answer
    )


# =========================================================
# AI SUMMARIZE
# =========================================================

@app.post("/api/ai/summarize")
@auth_required
def ai_summarize():

    data = request.get_json(
        silent=True
    ) or {}


    material_id = data.get(
        "material_id"
    )


    conn = get_db()


    material = conn.execute(
        """
        SELECT
            title,
            extracted_text

        FROM materials

        WHERE id=?
        """,
        (material_id,),
    ).fetchone()


    conn.close()


    if not material:

        return jsonify(
            message="Material not found"
        ), 404


    answer = ask_gemini(
        "Summarize this study material "
        "into concise headings, key points "
        "and exam tips:\n"
        + material["extracted_text"][:18000]
    )


    return jsonify(
        summary=answer
    )


# =========================================================
# AI QUIZ
# =========================================================

@app.post("/api/ai/quiz")
@auth_required
def ai_quiz():

    data = request.get_json(
        silent=True
    ) or {}


    topic = data.get(
        "topic",
        "Artificial Intelligence"
    )


    try:

        count = int(
            data.get(
                "count",
                5
            )
        )

    except Exception:

        count = 5


    count = max(
        1,
        min(count, 15)
    )


    try:

        questions = generate_quiz(
            topic,
            count,
            data.get(
                "source_text",
                ""
            )
        )


        return jsonify(
            questions=questions
        )


    except Exception as exc:

        return jsonify(
            message=f"Quiz generation failed: {exc}"
        ), 502


# =========================================================
# AI FLASHCARDS
# =========================================================

@app.post("/api/ai/flashcards")
@auth_required
def ai_flashcards():

    data = request.get_json(
        silent=True
    ) or {}


    topic = data.get(
        "topic",
        "Machine Learning"
    )


    try:

        count = int(
            data.get(
                "count",
                8
            )
        )

    except Exception:

        count = 8


    count = max(
        1,
        min(count, 20)
    )


    try:

        cards = generate_flashcards(
            topic,
            count,
            data.get(
                "source_text",
                ""
            )
        )


        conn = get_db()


        conn.execute(
            """
            INSERT INTO flashcard_sets
            (
                user_id,
                topic,
                cards_json
            )
            VALUES (?, ?, ?)
            """,
            (
                request.user["id"],
                topic,
                json.dumps(cards),
            ),
        )


        conn.commit()

        conn.close()


        return jsonify(
            cards=cards
        )


    except Exception as exc:

        return jsonify(
            message=f"Flashcard generation failed: {exc}"
        ), 502


# =========================================================
# SAVE QUIZ
# =========================================================

@app.post("/api/quizzes")
@auth_required
def save_quiz():

    data = request.get_json(
        silent=True
    ) or {}


    questions = data.get(
        "questions"
    ) or []


    if not questions:

        return jsonify(
            message="Questions are required"
        ), 400


    conn = get_db()


    cur = conn.execute(
        """
        INSERT INTO quizzes
        (
            course_id,
            title,
            questions_json,
            created_by
        )
        VALUES (?, ?, ?, ?)
        """,
        (
            data.get(
                "course_id"
            ),
            data.get(
                "title",
                "AI Generated Quiz"
            ),
            json.dumps(
                questions
            ),
            request.user["id"],
        ),
    )


    conn.commit()

    conn.close()


    return jsonify(
        id=cur.lastrowid
    ), 201


# =========================================================
# LIST QUIZZES
# =========================================================

@app.get("/api/quizzes")
@auth_required
def list_quizzes():

    conn = get_db()


    rows = conn.execute(
        """
        SELECT
            q.id,
            q.title,
            q.course_id,
            q.created_at,
            c.title AS course_title,
            q.questions_json

        FROM quizzes q

        LEFT JOIN courses c
            ON c.id = q.course_id

        ORDER BY q.id DESC
        """
    ).fetchall()


    result = []


    for row in rows:

        item = dict(row)

        item["questions"] = json.loads(
            item.pop(
                "questions_json"
            )
        )

        result.append(item)


    conn.close()


    return jsonify(
        result
    )


# =========================================================
# SUBMIT QUIZ
# =========================================================

@app.post(
    "/api/quizzes/<int:quiz_id>/submit"
)
@auth_required
@student_only
def submit_quiz(quiz_id):

    data = request.get_json(
        silent=True
    ) or {}


    conn = get_db()


    quiz = conn.execute(
        """
        SELECT
            questions_json

        FROM quizzes

        WHERE id=?
        """,
        (quiz_id,),
    ).fetchone()


    if not quiz:

        conn.close()

        return jsonify(
            message="Quiz not found"
        ), 404


    questions = json.loads(
        quiz["questions_json"]
    )


    answers = data.get(
        "answers",
        []
    )


    score = 0


    for index, question in enumerate(
        questions
    ):

        if index >= len(answers):
            continue

        try:

            selected = int(
                answers[index]
            )

            correct = int(
                question.get(
                    "answer",
                    -1
                )
            )

            if selected == correct:
                score += 1

        except Exception:

            continue


    cur = conn.execute(
        """
        INSERT INTO quiz_results
        (
            quiz_id,
            student_id,
            score,
            total
        )
        VALUES (?, ?, ?, ?)
        """,
        (
            quiz_id,
            request.user["id"],
            score,
            len(questions),
        ),
    )


    conn.commit()

    conn.close()


    return jsonify(
        score=score,
        total=len(questions),
        result_id=cur.lastrowid
    )


# =========================================================
# QUIZ RESULTS
# =========================================================

@app.get("/api/quiz-results")
@auth_required
@student_only
def quiz_results():

    conn = get_db()


    rows = conn.execute(
        """
        SELECT
            r.*,
            q.title AS quiz_title

        FROM quiz_results r

        LEFT JOIN quizzes q
            ON q.id = r.quiz_id

        WHERE r.student_id=?

        ORDER BY r.id DESC
        """,
        (
            request.user["id"],
        ),
    ).fetchall()


    conn.close()


    return jsonify(
        [dict(row) for row in rows]
    )


# =========================================================
# ANALYTICS
# =========================================================

@app.get("/api/analytics")
@auth_required
def analytics():

    conn = get_db()


    # =========================
    # STUDENT ANALYTICS
    # =========================

    if request.user["role"] == "student":

        quiz_data = conn.execute(
            """
            SELECT
                COUNT(*) AS n,

                COALESCE(
                    AVG(
                        score * 100.0
                        / NULLIF(total, 0)
                    ),
                    0
                ) AS avg

            FROM quiz_results

            WHERE student_id=?
            """,
            (
                request.user["id"],
            ),
        ).fetchone()


        submissions = conn.execute(
            """
            SELECT COUNT(*) AS n
            FROM submissions
            WHERE student_id=?
            """,
            (
                request.user["id"],
            ),
        ).fetchone()["n"]


        chats = conn.execute(
            """
            SELECT COUNT(*) AS n
            FROM chat_history
            WHERE user_id=?
            """,
            (
                request.user["id"],
            ),
        ).fetchone()["n"]


        enrolled = conn.execute(
            """
            SELECT COUNT(*) AS n
            FROM enrollments
            WHERE student_id=?
            """,
            (
                request.user["id"],
            ),
        ).fetchone()["n"]


        conn.close()


        return jsonify(
            quizzes=quiz_data["n"],
            average_score=round(
                quiz_data["avg"],
                1
            ),
            submissions=submissions,
            ai_sessions=chats,
            enrolled_courses=enrolled,
        )


    # =========================
    # FACULTY ANALYTICS
    # =========================

    students = conn.execute(
        """
        SELECT COUNT(*) AS n
        FROM users
        WHERE role='student'
        """
    ).fetchone()["n"]


    courses = conn.execute(
        """
        SELECT COUNT(*) AS n
        FROM courses
        WHERE faculty_id=?
        """,
        (
            request.user["id"],
        ),
    ).fetchone()["n"]


    assignments = conn.execute(
        """
        SELECT COUNT(*) AS n

        FROM assignments a

        JOIN courses c
            ON c.id = a.course_id

        WHERE c.faculty_id=?
        """,
        (
            request.user["id"],
        ),
    ).fetchone()["n"]


    materials = conn.execute(
        """
        SELECT COUNT(*) AS n

        FROM materials m

        JOIN courses c
            ON c.id = m.course_id

        WHERE c.faculty_id=?
        """,
        (
            request.user["id"],
        ),
    ).fetchone()["n"]


    submissions_count = conn.execute(
        """
        SELECT COUNT(*) AS n

        FROM submissions s

        JOIN assignments a
            ON a.id = s.assignment_id

        JOIN courses c
            ON c.id = a.course_id

        WHERE c.faculty_id=?
        """,
        (
            request.user["id"],
        ),
    ).fetchone()["n"]


    graded = conn.execute(
        """
        SELECT COUNT(*) AS n

        FROM submissions s

        JOIN assignments a
            ON a.id = s.assignment_id

        JOIN courses c
            ON c.id = a.course_id

        WHERE c.faculty_id=?
        AND s.marks IS NOT NULL
        """,
        (
            request.user["id"],
        ),
    ).fetchone()["n"]


    conn.close()


    return jsonify(
        students=students,
        courses=courses,
        assignments=assignments,
        materials=materials,
        submissions=submissions_count,
        graded_submissions=graded,
    )


# =========================================================
# RUN SERVER
# =========================================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )