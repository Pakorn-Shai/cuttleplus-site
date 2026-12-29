"use client";

import { useEffect, useState } from "react";

interface TopArticleView {
  path: string;
  slug: string;
  title: string;
  views: number;
}

interface TopPathView {
  path: string;
  label: string;
  views: number;
}

interface PageViewSummary {
  days: number;
  totalViews: number;
  articleViews: number;
  todayViews: number;
  topArticles: TopArticleView[];
  topPaths: TopPathView[];
  viewsByDay: { date: string; views: number }[];
  topReferrers: { referrer: string; views: number }[];
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<PageViewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/analytics?days=${days}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then((json: PageViewSummary) => {
        if (!cancelled) {
          setData(json);
          setError(null);
          setLoading(false);
          setRefreshing(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => { cancelled = true; };
  }, [days]);

  function handleDaysChange(nextDays: number) {
    setRefreshing(true);
    setDays(nextDays);
  }

  if (loading) {
    return (
      <div className="analytics-loading">
        <p>กำลังโหลดข้อมูล...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <p>โหลดข้อมูลไม่สำเร็จ: {error}</p>
      </div>
    );
  }

  if (!data) return null;

  const maxDailyViews = Math.max(1, ...data.viewsByDay.map((d) => d.views));
  const labelStep = Math.max(1, Math.ceil(data.viewsByDay.length / 10));
  const periodLabel = days === 365 ? "1 ปีล่าสุด" : `${days} วันล่าสุด`;

  return (
    <div className="analytics-dashboard" style={{ opacity: refreshing ? 0.65 : 1, transition: "opacity 150ms ease" }}>
      <div className="analytics-header">
        <h2>📊 Analytics</h2>
        <select
          value={days}
          onChange={(e) => handleDaysChange(Number(e.target.value))}
          className="analytics-days-select"
          aria-label="เลือกช่วงเวลา"
        >
          <option value={7}>7 วันล่าสุด</option>
          <option value={30}>30 วันล่าสุด</option>
          <option value={90}>90 วันล่าสุด</option>
          <option value={365}>1 ปีล่าสุด</option>
        </select>
      </div>

      <div className="analytics-cards">
        <div className="analytics-card">
          <span className="analytics-card-value">{data.totalViews.toLocaleString()}</span>
          <span className="analytics-card-label">เข้าหน้าเว็บทั้งหมด ({periodLabel})</span>
        </div>
        <div className="analytics-card">
          <span className="analytics-card-value">{data.articleViews.toLocaleString()}</span>
          <span className="analytics-card-label">เปิดอ่านบทความ ({periodLabel})</span>
        </div>
        <div className="analytics-card">
          <span className="analytics-card-value">{data.todayViews.toLocaleString()}</span>
          <span className="analytics-card-label">วันนี้ (เวลาไทย)</span>
        </div>
      </div>

      {data.viewsByDay.length > 0 && (
        <div className="analytics-section">
          <h3>Views รายวัน ({periodLabel})</h3>
          <div className="analytics-bar-chart">
            {data.viewsByDay.map((day, index) => (
              <div key={day.date} className="analytics-bar-item" title={`${day.date}: ${day.views} views`}>
                <div
                  className="analytics-bar"
                  style={{ height: `${(day.views / maxDailyViews) * 100}%` }}
                />
                <span className="analytics-bar-label">
                  {index % labelStep === 0
                    ? new Date(`${day.date}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" })
                    : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="analytics-section">
        <h3>บทความที่มีคนอ่านมากที่สุด ({periodLabel})</h3>
        {data.topArticles.length === 0 ? (
          <p className="analytics-empty">ยังไม่มีข้อมูลการอ่านบทความในช่วงเวลานี้</p>
        ) : (
          <ul className="analytics-list">
            {data.topArticles.slice(0, 12).map((article) => (
              <li key={article.path} className="analytics-list-item">
                <a href={article.path} target="_blank" rel="noopener noreferrer" className="analytics-path" title={article.title}>
                  {article.title}
                </a>
                <span className="analytics-count">{article.views.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="analytics-grid">
        <div className="analytics-section">
          <h3>หน้าเว็บที่มีคนดูมากที่สุด ({periodLabel})</h3>
          {data.topPaths.length === 0 ? (
            <p className="analytics-empty">ยังไม่มีข้อมูล</p>
          ) : (
            <ul className="analytics-list">
              {data.topPaths.slice(0, 10).map((item) => (
                <li key={item.path} className="analytics-list-item">
                  <a href={item.path} target="_blank" rel="noopener noreferrer" className="analytics-path" title={`${item.label} (${item.path})`}>
                    {item.label}
                  </a>
                  <span className="analytics-count">{item.views.toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="analytics-section">
          <h3>แหล่งที่มาภายนอก ({periodLabel})</h3>
          {data.topReferrers.length === 0 ? (
            <p className="analytics-empty">ยังไม่มีข้อมูลแหล่งที่มาภายนอก</p>
          ) : (
            <ul className="analytics-list">
              {data.topReferrers.map((item) => (
                <li key={item.referrer} className="analytics-list-item">
                  <span className="analytics-referrer">{item.referrer}</span>
                  <span className="analytics-count">{item.views.toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <p className="analytics-privacy-note">
        🔒 นับสูงสุด 1 ครั้งต่อหน้าในรอบ 60 นาที (กันนับซ้ำจากการคลิกไปมา/รีเฟรช แต่กลับมาอ่านรอบถัดไปในวันเดียวกันยังนับปกติ) · กรอง Bot และ Self-referral · ไม่เก็บ IP หรือข้อมูลส่วนบุคคล
      </p>
    </div>
  );
}