'use client';

/** Shown instead of a blank crash page when something on a page fails. No technical details reach the visitor. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="doc" style={{ textAlign: 'center', paddingTop: 80 }}>
      <h1>Something went wrong</h1>
      <p>Please try again. If it keeps happening, write to us from the Contact link at the bottom of the home page.</p>
      <p>
        <button className="btn" onClick={() => reset()}>Try again</button>{' '}
        <a className="btn ghost" href="/">Home</a>
      </p>
    </div>
  );
}
