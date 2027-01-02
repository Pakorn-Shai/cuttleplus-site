export default function PublicLoading() {
  return (
    <div className="container section-block" aria-busy="true" aria-label="กำลังโหลดเนื้อหา">
      <div className="public-skeleton-header">
        <div className="public-skeleton-line short" />
        <div className="public-skeleton-line title" />
        <div className="public-skeleton-line medium" />
      </div>
      <div className="public-skeleton-grid">
        <div className="public-skeleton-card" />
        <div className="public-skeleton-card" />
        <div className="public-skeleton-card" />
      </div>
    </div>
  );
}
