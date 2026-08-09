import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function AssignmentsPage() {
  const { user } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [form, setForm] = useState({
    course_id: "",
    title: "",
    description: "",
    due_date: "",
    max_marks: 100,
  });

  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  // =========================
  // LOAD DATA
  // =========================

  const loadData = async () => {
    try {
      setLoading(true);

      if (user?.role === "faculty") {
        const [courseRes, assignmentRes, submissionRes] =
          await Promise.all([
            api.get("/courses"),
            api.get("/assignments"),
            api.get("/submissions"),
          ]);

        setCourses(courseRes.data || []);
        setAssignments(assignmentRes.data || []);
        setSubmissions(submissionRes.data || []);
      } else {
        const assignmentRes = await api.get("/assignments");

        setAssignments(assignmentRes.data || []);
      }
    } catch (err) {
      console.error("Load error:", err);

      setMsg(
        err.response?.data?.message ||
          "Failed to load assignments"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  // =========================
  // CREATE ASSIGNMENT
  // =========================

  const createAssignment = async (e) => {
    e.preventDefault();
    setMsg("");

    try {
      await api.post("/assignments", {
        ...form,
        course_id: Number(form.course_id),
        max_marks: Number(form.max_marks),
      });

      setMsg("Assignment created successfully!");

      setForm({
        course_id: "",
        title: "",
        description: "",
        due_date: "",
        max_marks: 100,
      });

      await loadData();
    } catch (err) {
      console.error(err);

      setMsg(
        err.response?.data?.message ||
          "Assignment creation failed"
      );
    }
  };

  // =====================================================
  // FACULTY PAGE
  // =====================================================

  if (user?.role === "faculty") {
    return (
      <main className="max-w-6xl mx-auto p-6">

        <h1 className="text-3xl font-black">
          Assignments
        </h1>

        <p className="text-slate-500 mt-1">
          Create assignments and manage student submissions
        </p>

        {/* ================= CREATE ASSIGNMENT ================= */}

        <form
          onSubmit={createAssignment}
          className="card p-6 mt-6"
        >
          <h2 className="text-xl font-bold">
            Create Assignment
          </h2>

          <select
            className="w-full border rounded-xl p-3 mt-4"
            value={form.course_id}
            onChange={(e) =>
              setForm({
                ...form,
                course_id: e.target.value,
              })
            }
            required
          >
            <option value="">
              Select Course
            </option>

            {courses.map((course) => (
              <option
                key={course.id}
                value={course.id}
              >
                {course.code} - {course.title}
              </option>
            ))}
          </select>

          <input
            className="w-full border rounded-xl p-3 mt-3"
            placeholder="Assignment title"
            value={form.title}
            onChange={(e) =>
              setForm({
                ...form,
                title: e.target.value,
              })
            }
            required
          />

          <textarea
            className="w-full border rounded-xl p-3 mt-3"
            placeholder="Assignment description"
            rows="4"
            value={form.description}
            onChange={(e) =>
              setForm({
                ...form,
                description: e.target.value,
              })
            }
          />

          <input
            type="date"
            className="w-full border rounded-xl p-3 mt-3"
            value={form.due_date}
            onChange={(e) =>
              setForm({
                ...form,
                due_date: e.target.value,
              })
            }
          />

          <input
            type="number"
            className="w-full border rounded-xl p-3 mt-3"
            placeholder="Maximum marks"
            min="1"
            value={form.max_marks}
            onChange={(e) =>
              setForm({
                ...form,
                max_marks: e.target.value,
              })
            }
          />

          <button
            type="submit"
            className="btn bg-slate-900 text-white mt-4"
          >
            Create Assignment
          </button>

          {msg && (
            <p className="mt-4 bg-violet-50 text-violet-700 p-3 rounded-xl">
              {msg}
            </p>
          )}
        </form>

        {/* ================= ASSIGNMENT LIST ================= */}

        <section className="mt-10">

          <h2 className="text-2xl font-bold">
            My Assignments
          </h2>

          {loading ? (
            <p className="mt-5 text-slate-500">
              Loading...
            </p>
          ) : assignments.length === 0 ? (
            <div className="card p-6 mt-5">
              <p className="text-slate-500">
                No assignments created yet.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5 mt-5">

              {assignments.map((assignment) => {

                const assignmentSubmissions =
                  submissions.filter(
                    (submission) =>
                      Number(
                        submission.assignment_id
                      ) === Number(assignment.id)
                  );

                return (
                  <div
                    key={assignment.id}
                    className="card p-5"
                  >

                    {/* ASSIGNMENT */}

                    <h3 className="text-xl font-bold">
                      {assignment.title}
                    </h3>

                    <p className="text-violet-600 mt-1">
                      {assignment.course_title}
                    </p>

                    <p className="text-slate-500 mt-2">
                      {assignment.description ||
                        "No description"}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-3">

                      <span className="bg-slate-100 px-3 py-1 rounded-full text-sm">
                        Marks: {assignment.max_marks}
                      </span>

                      {assignment.due_date && (
                        <span className="bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-sm">
                          Due: {assignment.due_date}
                        </span>
                      )}

                    </div>

                    {/* SUBMISSIONS */}

                    <div className="mt-5 border-t pt-4">

                      <div className="flex justify-between items-center">

                        <h4 className="font-bold">
                          Student Submissions
                        </h4>

                        <span className="bg-cyan-50 text-cyan-700 px-3 py-1 rounded-full text-sm">
                          {assignmentSubmissions.length}
                        </span>

                      </div>

                      {assignmentSubmissions.length === 0 ? (

                        <p className="text-slate-400 mt-4">
                          No students have submitted yet.
                        </p>

                      ) : (

                        <div className="space-y-4 mt-4">

                          {assignmentSubmissions.map(
                            (submission) => (

                              <FacultySubmission
                                key={submission.id}
                                submission={submission}
                                maxMarks={
                                  assignment.max_marks
                                }
                                onGraded={loadData}
                              />

                            )
                          )}

                        </div>

                      )}

                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </section>

      </main>
    );
  }

  // =====================================================
  // STUDENT PAGE
  // =====================================================

  return (
    <main className="max-w-5xl mx-auto p-6">

      <h1 className="text-3xl font-black">
        My Assignments
      </h1>

      <p className="text-slate-500 mt-1">
        Submit assignments and check your grades
      </p>

      {loading ? (

        <p className="mt-6 text-slate-500">
          Loading assignments...
        </p>

      ) : assignments.length === 0 ? (

        <div className="card p-6 mt-6">
          <p className="text-slate-500">
            No assignments available.
          </p>
        </div>

      ) : (

        <div className="grid gap-5 mt-6">

          {assignments.map((assignment) => (

            <StudentAssignment
              key={assignment.id}
              assignment={assignment}
              onSubmitted={loadData}
            />

          ))}

        </div>

      )}

    </main>
  );
}


// =====================================================
// FACULTY SUBMISSION COMPONENT
// =====================================================

function FacultySubmission({
  submission,
  maxMarks,
  onGraded,
}) {

  const [marks, setMarks] = useState(
    submission.marks ?? ""
  );

  const [feedback, setFeedback] = useState(
    submission.feedback || ""
  );

  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // =========================
  // SAVE GRADE
  // =========================

  const grade = async () => {

    if (
      marks === "" ||
      Number(marks) < 0 ||
      Number(marks) > Number(maxMarks)
    ) {
      setMessage(
        `Marks must be between 0 and ${maxMarks}`
      );
      return;
    }

    try {

      setSaving(true);
      setMessage("");

      await api.put(
        `/submissions/${submission.id}/grade`,
        {
          marks: Number(marks),
          feedback: feedback,
        }
      );

      setMessage(
        "Grade saved successfully!"
      );

      await onGraded();

    } catch (err) {

      console.error(err);

      setMessage(
        err.response?.data?.message ||
          "Failed to save grade"
      );

    } finally {

      setSaving(false);

    }
  };

  return (
    <div className="border rounded-2xl p-4 bg-slate-50">

      {/* ================= STUDENT INFO ================= */}

      <div className="flex justify-between items-start gap-3">

        <div>

          <h5 className="font-bold text-lg">
            {submission.student_name}
          </h5>

          <p className="text-sm text-slate-500">
            {submission.student_email}
          </p>

        </div>

        {submission.marks !== null &&
        submission.marks !== undefined ? (

          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-bold">
            {submission.marks}/{maxMarks}
          </span>

        ) : (

          <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">
            Not Graded
          </span>

        )}

      </div>

      {/* ================= ANSWER ================= */}

      <div className="mt-4">

        <p className="font-semibold">
          Student Answer
        </p>

        <div className="bg-white border rounded-xl p-4 mt-2 whitespace-pre-wrap">
          {submission.answer ||
            "No answer provided"}
        </div>

      </div>

      {/* ================= SUBMITTED TIME ================= */}

      {submission.submitted_at && (

        <p className="text-xs text-slate-500 mt-3">
          Submitted: {submission.submitted_at}
        </p>

      )}

      {/* ================= GRADE INPUT ================= */}

      <div className="grid md:grid-cols-3 gap-3 mt-4">

        <input
          type="number"
          min="0"
          max={maxMarks}
          className="border rounded-xl p-3"
          placeholder={`Marks / ${maxMarks}`}
          value={marks}
          onChange={(e) =>
            setMarks(e.target.value)
          }
        />

        <input
          className="border rounded-xl p-3 md:col-span-2"
          placeholder="Faculty feedback"
          value={feedback}
          onChange={(e) =>
            setFeedback(e.target.value)
          }
        />

      </div>

      {/* ================= SAVE BUTTON ================= */}

      <button
        onClick={grade}
        disabled={saving}
        className="btn bg-violet-600 text-white mt-3"
      >
        {saving
          ? "Saving..."
          : "Save Grade"}
      </button>

      {message && (

        <p className="mt-3 bg-white border rounded-xl p-3 text-sm">
          {message}
        </p>

      )}

    </div>
  );
}


// =====================================================
// STUDENT ASSIGNMENT COMPONENT
// =====================================================

function StudentAssignment({
  assignment,
  onSubmitted,
}) {

  const [answer, setAnswer] = useState(
    assignment.answer || ""
  );

  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // =========================
  // SUBMIT ASSIGNMENT
  // =========================

  const submit = async () => {

    if (!answer.trim()) {

      setMsg(
        "Please write your answer first."
      );

      return;
    }

    try {

      setSaving(true);
      setMsg("");

      await api.post(
        `/assignments/${assignment.id}/submit`,
        {
          answer: answer,
        }
      );

      setMsg(
        "Assignment submitted successfully!"
      );

      await onSubmitted();

    } catch (err) {

      console.error(err);

      setMsg(
        err.response?.data?.message ||
          "Submission failed"
      );

    } finally {

      setSaving(false);

    }
  };

  const isGraded =
    assignment.marks !== null &&
    assignment.marks !== undefined;

  return (
    <div className="card p-6">

      {/* ================= HEADER ================= */}

      <div className="flex justify-between gap-4">

        <div>

          <h2 className="text-xl font-bold">
            {assignment.title}
          </h2>

          <p className="text-violet-600 mt-1">
            {assignment.course_title}
          </p>

        </div>

        {isGraded ? (

          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full h-fit font-bold">
            Graded
          </span>

        ) : assignment.submission_id ? (

          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full h-fit">
            Submitted
          </span>

        ) : (

          <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full h-fit">
            Pending
          </span>

        )}

      </div>

      {/* ================= DESCRIPTION ================= */}

      <p className="text-slate-600 mt-4">
        {assignment.description ||
          "No description"}
      </p>

      {/* ================= DETAILS ================= */}

      <div className="flex flex-wrap gap-2 mt-4">

        <span className="bg-slate-100 px-3 py-1 rounded-full text-sm">
          Max Marks: {assignment.max_marks}
        </span>

        {assignment.due_date && (

          <span className="bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-sm">
            Due: {assignment.due_date}
          </span>

        )}

      </div>

      {/* ================= ANSWER ================= */}

      <textarea
        className="w-full border rounded-xl p-3 mt-5"
        rows="7"
        placeholder="Write your answer..."
        value={answer}
        onChange={(e) =>
          setAnswer(e.target.value)
        }
      />

      {/* ================= SUBMIT ================= */}

      <button
        onClick={submit}
        disabled={saving}
        className="btn bg-cyan-600 text-white mt-3"
      >
        {saving
          ? "Submitting..."
          : assignment.submission_id
          ? "Update Submission"
          : "Submit Assignment"}
      </button>

      {msg && (

        <p className="mt-3 bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </p>

      )}

      {/* ================= RESULT ================= */}

      {isGraded && (

        <div className="mt-6 border-t pt-5">

          <h3 className="text-lg font-bold">
            Your Result
          </h3>

          <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-5">

            <p className="text-3xl font-black text-emerald-700">

              {assignment.marks}

              <span className="text-lg font-medium">
                {" "}
                / {assignment.max_marks}
              </span>

            </p>

            {assignment.feedback && (

              <div className="mt-4">

                <p className="font-semibold">
                  Faculty Feedback
                </p>

                <p className="mt-2 bg-white rounded-xl p-3">
                  {assignment.feedback}
                </p>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
}