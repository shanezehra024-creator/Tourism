import "../trips.css";

export default function ReviewCard({ review }) {
  const rating = Math.max(0, Math.min(5, Number(review.rating) || 0));
  return (
    <article className="review-card">
      <div className="review-stars" role="img" aria-label={`${rating} / 5`}>{"★".repeat(rating)}{"☆".repeat(5 - rating)}</div>
      <p className="review-text">{review.comment}</p>
      <p className="review-author">
        <strong>{review.authorName}</strong>
        {review.authorRole ? <span> · {review.authorRole}</span> : null}
      </p>
    </article>
  );
}
