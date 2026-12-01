export function ValueStrip() {
  const values = [
    "A little play",
    "A pretty detail",
    "An everyday favourite",
    "A thoughtful little gift",
  ];

  return (
    <section className="value-strip-figma" aria-label="Store values">
      <div className="value-strip-container">
        {values.map((val) => (
          <div key={val} className="value-strip-item">
            <span className="value-glyph" aria-hidden="true">
              ✿
            </span>
            <span className="value-text">{val}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

