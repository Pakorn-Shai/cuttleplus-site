import { ThemeStudio } from "@/components/admin/theme-studio";
import { getActiveThemeId, getSiteSettings } from "@/core/site/settings";
import { listAllThemeConfigs } from "@/core/themes/service";

export default async function ThemesPage() {
  const [themes, activeThemeId, settings] = await Promise.all([
    listAllThemeConfigs(),
    getActiveThemeId(),
    getSiteSettings(),
  ]);

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2>Theme Studio</h2>
          <p>ปรับแต่งสี ฟอนต์ มุมโค้ง ลิงค์ไฟล์ CSS ภายนอก และสร้างธีมใหม่ของ {settings.siteName} พร้อมดูตัวอย่างแบบเรียลไทม์</p>
        </div>
      </header>
      <ThemeStudio
        initialThemes={themes}
        initialActiveThemeId={activeThemeId}
        siteName={settings.siteName}
      />
    </main>
  );
}