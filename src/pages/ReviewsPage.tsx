import { CheckCircle2, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { StudentAvatar } from '../components/AcademyVisuals';
import { PageHeader, StarRating } from '../components/PageHeader';
import { useAcademy } from '../context/AcademyContext';

export function ReviewsPage() {
  const { reviews, courses, addReview } = useAcademy();
  const publishedReviews = reviews.filter((r) => r.published);

  const [studentName, setStudentName] = useState('');
  const [courseName, setCourseName] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const avgRating =
    publishedReviews.length > 0
      ? (
          publishedReviews.reduce((sum, item) => sum + item.rating, 0) / publishedReviews.length
        ).toFixed(1)
      : '5.0';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedSuccess(false);

    if (!studentName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (feedback.trim().length < 12) {
      setError('Please write a brief review (at least 12 characters).');
      return;
    }

    addReview({
      studentName,
      rating,
      reviewText: feedback,
      courseName: courseName || undefined,
    });

    setStudentName('');
    setCourseName('');
    setRating(5);
    setFeedback('');
    setSubmittedSuccess(true);
  };

  return (
    <div className="bg-white min-h-[75vh]">
      <PageHeader
        eyebrow="Student Feedback"
        title="Reviews from PMS Academy Learners"
        description="Read verified student perspectives and share your own feedback about our courses, mentors, and learning atmosphere."
        actions={
          <div className="rounded-2xl bg-white border border-[#DCEBFA] px-5 py-3.5 flex items-center gap-4">
            <div>
              <p className="font-display font-bold text-2xl text-[#173B63] tabular-nums">
                {avgRating} / 5.0
              </p>
              <p className="text-xs text-[#173B63]/70 tabular-nums">
                Based on {publishedReviews.length} student reviews
              </p>
            </div>
            <StarRating rating={5} size="md" />
          </div>
        }
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Reviews List */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display font-bold text-xl text-[#173B63]">
              Recent Student Reviews
            </h2>

            {publishedReviews.length === 0 ? (
              <div className="rounded-2xl border border-[#DCEBFA] bg-[#F5F9FD] p-10 text-center">
                <p className="font-display font-semibold text-[#173B63]">No reviews published yet</p>
                <p className="text-sm text-[#173B63]/70 mt-1">
                  Submit the first student review using the form.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {publishedReviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-2xl bg-white border border-[#DCEBFA] p-6 space-y-3.5 hover:border-[#69B7F7] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <StudentAvatar initials={review.initials} tone="sky" size="sm" />
                        <div>
                          <h3 className="font-display font-bold text-base text-[#173B63]">
                            {review.studentName}
                          </h3>
                          <p className="text-xs text-[#1677D2] font-medium">
                            {review.courseName || 'PMS Academy Learner'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StarRating rating={review.rating} />
                        <span className="text-xs text-[#173B63]/60">{review.reviewDate}</span>
                      </div>
                    </div>

                    <p className="text-sm text-[#173B63]/85 leading-relaxed">
                      “{review.reviewText}”
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Review Submission Form */}
          <aside className="lg:col-span-5 bg-[#F5F9FD] rounded-2xl border border-[#DCEBFA] p-6 sm:p-8 lg:sticky lg:top-24">
            <div className="space-y-2 mb-6">
              <h2 className="font-display font-bold text-xl text-[#173B63]">
                Submit Your Review
              </h2>
              <p className="text-sm text-[#173B63]/75">
                Share your learning experience. Submissions appear immediately in this local session preview.
              </p>
            </div>

            {submittedSuccess && (
              <div
                role="status"
                className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-900"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold">Thank you for your review!</p>
                  <p className="text-emerald-800/85 mt-0.5">
                    Your feedback has been added to the local reviews list (frontend demo state, ready for future backend sync).
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="review-name" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Your Name *
                </label>
                <input
                  id="review-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    if (error) setError('');
                    if (submittedSuccess) setSubmittedSuccess(false);
                  }}
                  placeholder="e.g., Bilal Khan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCEBFA] text-sm text-[#173B63] focus:border-[#1677D2] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="review-course" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Course Completed (Optional)
                </label>
                <select
                  id="review-course"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCEBFA] text-sm text-[#173B63] focus:border-[#1677D2] focus:outline-none"
                >
                  <option value="">Select a course (optional)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.title}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Rating *
                </span>
                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5 stars`}
                      aria-checked={rating === value}
                      role="radio"
                      className="p-1.5 rounded-lg hover:bg-white transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-white text-[#CFE3F8]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium text-[#173B63]/75 tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="review-feedback" className="block text-sm font-semibold text-[#173B63] mb-1.5">
                  Your Feedback *
                </label>
                <textarea
                  id="review-feedback"
                  rows={4}
                  value={feedback}
                  onChange={(e) => {
                    setFeedback(e.target.value);
                    if (error) setError('');
                    if (submittedSuccess) setSubmittedSuccess(false);
                  }}
                  placeholder="Share what you learned, instructor support, and project experience..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCEBFA] text-sm text-[#173B63] focus:border-[#1677D2] focus:outline-none resize-y"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-[#1677D2] text-white font-semibold text-sm hover:bg-[#1362B0] transition-colors"
              >
                Submit Review
              </button>
            </form>
          </aside>
        </div>
      </section>
    </div>
  );
}
