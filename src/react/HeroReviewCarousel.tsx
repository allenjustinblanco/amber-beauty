import { useCallback, useEffect, useRef, useState } from 'react';

export type HeroReview = {
  quote: string;
  attribution: string;
  context: string;
};

type Props = {
  rating: string;
  stat: string;
  reviews: readonly HeroReview[];
  avatars: Array<{ src: string }>;
  intervalMs?: number;
};

export default function HeroReviewCarousel({
  rating,
  stat,
  reviews,
  avatars,
  intervalMs = 5500,
}: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const dragging = useRef(false);

  const count = reviews.length;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      setActive((next + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused || reducedMotion) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, paused, reducedMotion, intervalMs, active]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || count < 2) return;
    dragStartX.current = e.clientX;
    dragging.current = true;
    setPaused(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging.current || dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    setDragOffset(Math.max(-48, Math.min(48, delta * 0.45)));
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    const delta = dragStartX.current !== null ? e.clientX - dragStartX.current : 0;
    dragging.current = false;
    dragStartX.current = null;
    setDragOffset(0);
    setPaused(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (Math.abs(delta) > 36) {
      goTo(delta < 0 ? active + 1 : active - 1);
    }
  }

  return (
    <figure
      className="hero-proof hero-carousel hero-fade"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="hero-carousel-top">
        <div className="hero-carousel-meta">
          <div className="hero-avatars" aria-hidden="true">
            {avatars.map((avatar, i) => (
              <img
                key={i}
                src={avatar.src}
                width={48}
                height={48}
                alt=""
                loading="eager"
                decoding="async"
              />
            ))}
          </div>
          <p className="hero-rating">
            <span className="hero-stars" aria-label={`Rated ${rating} out of 5`}>
              ★★★★★
            </span>
            <span>
              {rating} · {stat}
            </span>
          </p>
        </div>

        {count > 1 && (
          <div className="hero-carousel-controls" aria-label="Review navigation">
            <button
              type="button"
              className="hero-carousel-arrow"
              aria-label="Previous review"
              onClick={() => goTo(active - 1)}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M10 3.5L5.5 8 10 12.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="hero-carousel-arrow"
              aria-label="Next review"
              onClick={() => goTo(active + 1)}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M6 3.5L10.5 8 6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div
        className="hero-reviews-stage hero-carousel-stage"
        aria-live="polite"
        aria-atomic="true"
        style={dragOffset ? { transform: `translateX(${dragOffset}px)` } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {reviews.map((review, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={review.attribution}
              className={`hero-review${isCurrent ? ' is-active' : ''}`}
              aria-hidden={!isCurrent || undefined}
            >
              <blockquote>“{review.quote}”</blockquote>
              <figcaption>
                <span className="hero-review-author">{review.attribution}</span>
                <span className="hero-review-sep" aria-hidden="true">
                  ·
                </span>
                <span>{review.context}</span>
              </figcaption>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="hero-carousel-bars" role="group" aria-label="Select client review">
          {reviews.map((review, i) => {
            const isCurrent = i === active;
            return (
              <button
                key={review.attribution}
                type="button"
                className={`hero-carousel-bar${isCurrent ? ' is-active' : ''}`}
                aria-label={`Show review ${i + 1} of ${count}`}
                aria-pressed={isCurrent}
                onClick={() => goTo(i)}
              >
                <span className="hero-carousel-track">
                  <span
                    key={isCurrent ? `fill-${active}` : `idle-${i}`}
                    className={`hero-carousel-fill${isCurrent && !paused && !reducedMotion ? ' is-running' : ''}`}
                    style={
                      isCurrent && !reducedMotion
                        ? { animationDuration: `${intervalMs}ms` }
                        : undefined
                    }
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </figure>
  );
}
