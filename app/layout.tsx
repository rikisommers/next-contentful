import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { getGlobalProps } from "../lib/contentful/global";
import { getFooter } from "../lib/contentful/api";
import LabShell from "./lab/_components/shell";
import "../styles/index.scss";
import "../elements/components/pf-button.css";
import "../elements/components/pf-field.css";
import "../elements/components/pf-controls.css";
import "../elements/components/pf-overlays.css";
import "../elements/components/pf-ticker.css";
import "../elements/components/pf-tile.css";
import "../elements/components/pf-resizable.css";
import "../elements/components/pf-message.css";
import "../elements/components/pf-badge.css";
import "../elements/components/pf-accordion.css";
import "./lab/lab.css";

/**
 * Root layout of the App Router, which so far serves only the /lab spike (issue #64) beside the
 * Pages Router. The same global data as `getGlobalProps` in every page, fetched once here.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [{ globalData }, footerData] = await Promise.all([getGlobalProps(), getFooter()]);
  return (
    <html lang="en">
      <body>
        <LabShell globalData={globalData} footerData={footerData}>
          {children}
        </LabShell>
      </body>
    </html>
  );
}
