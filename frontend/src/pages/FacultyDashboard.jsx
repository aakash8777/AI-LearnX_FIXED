import React, { useEffect, useState } from "react";
import api from "../api/axios";

export default function FacultyDashboard() {
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Create Course
  const [courseForm, setCourseForm] = useState({
    title: "",
    code: "",
    description: "",
  });

  // Create Assignment
  const [assignmentForm, setAssignmentForm] = useState({
    course_id: "",
    title: "",
    description: "",
    due_date: "",
    max_marks: 100,
  });

  // Load everything
  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [courseRes, assignmentRes, submissionRes] =
        await Promise.all([
          api.get("/courses"),
          api.get("/assignments"),
          api.get("/submissions"),
        ]);

      setCourses(courseRes.data || []);
      setAssignments(assignmentRes.data || []);
      setSubmissions(submissionRes.data || []);
    } catch (err) {
      console.log("Dashboard error:", err);

      setMsg(
        err.response?.data?.message ||
          "Failed to load dashboard data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Create Course
  const createCourse = async (e) => {
    e.preventDefault();
    setMsg("");

    try {
      await api.post("/courses", {
        title: courseForm.title,
        code: courseForm.code,
        description: courseForm.description,
      });

      setMsg("Course created successfully!");

      setCourseForm({
        title: "",
        code: "",
        description: "",
      });

      await loadDashboard();
    } catch (err) {
      setMsg(
        err.response?.data?.message ||
          "Course creation failed"
      );
    }
  };

  // Create Assignment
  const createAssignment = async (e) => {
    e.preventDefault();
    setMsg("");

    try {
      await api.post("/assignments", {
        course_id: Number(assignmentForm.course_id),
        title: assignmentForm.title,
        description: assignmentForm.description,
        due_date: assignmentForm.due_date,
        max_marks: Number(assignmentForm.max_marks),
      });

      setMsg("Assignment created successfully!");

      setAssignmentForm({
        course_id: "",
        title: "",
        description: "",
        due_date: "",
        max_marks: 100,
      });

      await loadDashboard();
    } catch (err) {
      setMsg(
        err.response?.data?.message ||
          "Assignment creation failed"
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black">
              Faculty Dashboard
            </h1>

            <p className="text-slate-500 mt-1">
              Manage your courses, assignments and student submissions.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="btn bg-slate-900 text-white"
          >
            Refresh
          </button>
        </div>

        {/* MESSAGE */}
        {msg && (
          <div className="mt-5 bg-violet-50 text-violet-700 p-4 rounded-xl">
            {msg}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="card p-8 mt-6 text-center">
            Loading dashboard...
          </div>
        ) : (
          <>
            {/* STAT CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">

              {/* COURSES */}
              <div className="card p-5">
                <p className="text-sm text-slate-500">
                  Courses
                </p>

                <p className="text-3xl font-black mt-2">
                  {courses.length}
                </p>

                <p className="text-violet-600 mt-1">
                  My Courses
                </p>
              </div>

              {/* ASSIGNMENTS */}
              <div className="card p-5">
                <p className="text-sm text-slate-500">
                  Assignments
                </p>

                <p className="text-3xl font-black mt-2">
                  {assignments.length}
                </p>

                <p className="text-violet-600 mt-1">
                  Created
                </p>
              </div>

              {/* MATERIALS */}
              <div className="card p-5">
                <p className="text-sm text-slate-500">
                  Materials
                </p>

                <p className="text-3xl font-black mt-2">
                  {courses.reduce(
                    (total, course) =>
                      total +
                      Number(course.material_count || 0),
                    0
                  )}
                </p>

                <p className="text-violet-600 mt-1">
                  Uploaded
                </p>
              </div>

              {/* SUBMISSIONS */}
              <div className="card p-5">
                <p className="text-sm text-slate-500">
                  Submissions
                </p>

                <p className="text-3xl font-black mt-2">
                  {submissions.length}
                </p>

                <p className="text-emerald-600 mt-1">
                  Student submissions
                </p>
              </div>

            </div>

            {/* CREATE COURSE */}
            <section className="card p-6 mt-7">
              <h2 className="text-xl font-bold">
                Create Course
              </h2>

              <form
                onSubmit={createCourse}
                className="mt-4"
              >
                <div className="grid md:grid-cols-2 gap-3">

                  <input
                    className="border rounded-xl p-3"
                    placeholder="Course title"
                    value={courseForm.title}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        title: e.target.value,
                      })
                    }
                    required
                  />

                  <input
                    className="border rounded-xl p-3"
                    placeholder="Course code"
                    value={courseForm.code}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        code: e.target.value,
                      })
                    }
                    required
                  />

                </div>

                <textarea
                  className="w-full border rounded-xl p-3 mt-3"
                  placeholder="Course description"
                  value={courseForm.description}
                  onChange={(e) =>
                    setCourseForm({
                      ...courseForm,
                      description: e.target.value,
                    })
                  }
                />

                <button
                  type="submit"
                  className="btn bg-violet-600 text-white mt-4"
                >
                  Create Course
                </button>
              </form>
            </section>

            {/* MY COURSES */}
            <section className="mt-8">
              <h2 className="text-2xl font-bold">
                My Courses
              </h2>

              {courses.length === 0 ? (
                <div className="card p-6 mt-4 text-slate-500">
                  No courses created yet.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">

                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="card p-5"
                    >
                      <p className="text-sm text-violet-600 font-bold">
                        {course.code}
                      </p>

                      <h3 className="text-xl font-bold mt-1">
                        {course.title}
                      </h3>

                      <p className="text-slate-500 mt-2">
                        {course.description}
                      </p>

                      <div className="grid grid-cols-2 gap-3 mt-4">

                        <div className="bg-slate-50 rounded-xl p-3">
                          <p className="text-xs text-slate-500">
                            Materials
                          </p>

                          <p className="text-xl font-bold">
                            {course.material_count || 0}
                          </p>
                        </div>

                        <div className="bg-slate-50 rounded-xl p-3">
                          <p className="text-xs text-slate-500">
                            Assignments
                          </p>

                          <p className="text-xl font-bold">
                            {course.assignment_count || 0}
                          </p>
                        </div>

                      </div>
                    </div>
                  ))}

                </div>
              )}
            </section>

            {/* CREATE ASSIGNMENT */}
            <section className="card p-6 mt-8">

              <h2 className="text-xl font-bold">
                Create Assignment
              </h2>

              <form
                onSubmit={createAssignment}
                className="mt-4"
              >

                <select
                  className="w-full border rounded-xl p-3"
                  value={assignmentForm.course_id}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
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
                  value={assignmentForm.title}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      title: e.target.value,
                    })
                  }
                  required
                />

                <textarea
                  className="w-full border rounded-xl p-3 mt-3"
                  placeholder="Assignment description"
                  value={assignmentForm.description}
                  onChange={(e) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      description: e.target.value,
                    })
                  }
                />

                <div className="grid md:grid-cols-2 gap-3 mt-3">

                  <input
                    type="date"
                    className="border rounded-xl p-3"
                    value={assignmentForm.due_date}
                    onChange={(e) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        due_date: e.target.value,
                      })
                    }
                  />

                  <input
                    type="number"
                    min="1"
                    className="border rounded-xl p-3"
                    value={assignmentForm.max_marks}
                    onChange={(e) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        max_marks: e.target.value,
                      })
                    }
                  />

                </div>

                <button
                  type="submit"
                  className="btn bg-slate-900 text-white mt-4"
                >
                  Create Assignment
                </button>

              </form>
            </section>

            {/* ASSIGNMENTS */}
            <section className="mt-8">

              <h2 className="text-2xl font-bold">
                My Assignments
              </h2>

              {assignments.length === 0 ? (
                <div className="card p-6 mt-4 text-slate-500">
                  No assignments created yet.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4 mt-4">

                  {assignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="card p-5"
                    >
                      <h3 className="text-xl font-bold">
                        {assignment.title}
                      </h3>

                      <p className="text-violet-600 mt-1">
                        {assignment.course_title}
                      </p>

                      <p className="text-slate-500 mt-2">
                        {assignment.description}
                      </p>

                      <div className="flex gap-4 mt-4 text-sm">
                        <span>
                          Marks:{" "}
                          <b>{assignment.max_marks}</b>
                        </span>

                        {assignment.due_date && (
                          <span>
                            Due:{" "}
                            <b>{assignment.due_date}</b>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                </div>
              )}

            </section>

            {/* STUDENT SUBMISSIONS */}
            <section className="mt-10">

              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  Student Submissions
                </h2>

                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-bold">
                  {submissions.length} submissions
                </span>
              </div>

              {submissions.length === 0 ? (
                <div className="card p-6 mt-4 text-slate-500">
                  No student submissions yet.
                </div>
              ) : (
                <div className="grid gap-5 mt-4">

                  {submissions.map((submission) => (
                    <SubmissionCard
                      key={submission.id}
                      submission={submission}
                      onGraded={loadDashboard}
                    />
                  ))}

                </div>
              )}

            </section>

          </>
        )}

      </div>
    </main>
  );
}


/* ================================
   SUBMISSION CARD
================================ */

function SubmissionCard({
  submission,
  onGraded,
}) {
  const [marks, setMarks] = useState(
    submission.marks ?? ""
  );

  const [feedback, setFeedback] = useState(
    submission.feedback || ""
  );

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const grade = async () => {
    if (marks === "") {
      setMessage("Enter marks first.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      await api.put(
        `/submissions/${submission.id}/grade`,
        {
          marks: Number(marks),
          feedback,
        }
      );

      setMessage("Graded successfully!");

      await onGraded();
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          "Failed to grade submission"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-6">

      {/* ASSIGNMENT */}
      <div>
        <h3 className="text-xl font-bold">
          {submission.assignment_title}
        </h3>

        <p className="text-violet-600 mt-1">
          {submission.course_title}
        </p>
      </div>

      {/* STUDENT */}
      <div className="bg-slate-50 rounded-xl p-4 mt-4">

        <p>
          <b>Student:</b>{" "}
          {submission.student_name}
        </p>

        <p className="text-sm text-slate-500 mt-1">
          {submission.student_email}
        </p>

      </div>

      {/* ANSWER */}
      <div className="mt-5">

        <p className="font-bold">
          Student Answer
        </p>

        <div className="bg-slate-50 rounded-xl p-4 mt-2 whitespace-pre-wrap min-h-24">
          {submission.answer ||
            "No answer submitted"}
        </div>

      </div>

      {/* SUBMITTED TIME */}
      {submission.submitted_at && (
        <p className="text-sm text-slate-500 mt-3">
          Submitted: {submission.submitted_at}
        </p>
      )}

      {/* GRADING */}
      <div className="border-t mt-5 pt-5">

        <p className="font-bold mb-3">
          Grade Submission
        </p>

        <div className="grid md:grid-cols-3 gap-3">

          <input
            type="number"
            min="0"
            className="border rounded-xl p-3"
            placeholder="Marks"
            value={marks}
            onChange={(e) =>
              setMarks(e.target.value)
            }
          />

          <input
            className="border rounded-xl p-3 md:col-span-2"
            placeholder="Feedback"
            value={feedback}
            onChange={(e) =>
              setFeedback(e.target.value)
            }
          />

        </div>

        <button
          onClick={grade}
          disabled={saving}
          className="btn bg-emerald-600 text-white mt-3"
        >
          {saving
            ? "Saving..."
            : "Save Grade"}
        </button>

        {message && (
          <p className="mt-3 bg-emerald-50 text-emerald-700 p-3 rounded-xl">
            {message}
          </p>
        )}

      </div>

    </div>
  );
}