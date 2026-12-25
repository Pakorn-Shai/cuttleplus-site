import type { CSSProperties } from "react";
import type { PublicTheme, ThemeShellProps } from "@/core/themes/contracts";

function DefaultShell({ children }: ThemeShellProps) {
  const style = {
    "--surface": "#F7F5F0",
    "--surface-2": "#E8DFD0",
    "--surface-soft": "#FBF9F5",
    "--ink": "#252525",
    "--muted": "#6E6A63",
    "--line": "#E2D9C8",
    "--accent": "#F28C38",
    "--accent-soft": "#FDEBD7",
    "--accent-soft-dark": "#422A15",
    "--display-font": "var(--font-sans)",
    "--body-font": "var(--font-sans)",
    "--content-width": "760px",
    "--radius": "18px",
  } as CSSProperties;
  return <div className="public-theme theme-default" style={style}>{children}</div>;
}

function DefaultAdminPreview() {
  return (
    <div className="theme-preview clarity" aria-hidden="true">
      <div className="theme-preview-bar" />
      <div className="theme-preview-copy" />
    </div>
  );
}

export const defaultTheme: PublicTheme = {
  manifest: {
    id: "default",
    name: "Sketch Paper (Default)",
    version: "2.0.0",
    author: "Knowledge & Creation Hub",
    description: "Warm bright paper palette (#F7F5F0 / #E8DFD0 / #F28C38) designed for calm reading and creative clarity.",
    engineVersion: ">=1.0 <2.0",
    supportedFeatures: ["home", "library", "article", "series", "dark-mode"],
    settingsSchemaVersion: 1,
  },
  tokens: { accent: "#F28C38", accentSoft: "#FDEBD7", displayFont: "sans-serif", bodyFont: "sans-serif", contentWidth: "760px", radius: "18px" },
  components: { Shell: DefaultShell, AdminPreview: DefaultAdminPreview },
};
