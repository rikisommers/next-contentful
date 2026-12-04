/**
 * Composes all application context providers into a single wrapper.
 * ThemeProvider is outermost: other providers (e.g. the cursor tracker) read the theme.
 * @component
 * @category layout
 * @param {Object} props
 * @param {React.ReactNode} props.children - Application content
 * @param {Object} [props.globalData] - Global site settings from Contentful
 * @param {Object} [props.footerData] - Footer entry (social links feed the profile)
 */
import { MousePosProvider } from './context/mousePosContext';
import { ToastProvider } from './context/toastContext';
import { ThemeProvider } from './context/themeContext';
import { MenuProvider } from './context/menuContext';
import type { ReactNode } from 'react';
import type { ContentfulEntry } from '../lib/contentful/api';
import { SiteProvider } from './context/siteContext';
import { MotionConfig } from '../utils/motion';

// reducedMotion="user": with the OS "reduce motion" setting, Motion skips transform and
// layout animations (opacity still fades).
interface AppProvidersProps {
  children?: ReactNode;
  globalData?: ContentfulEntry | null;
  footerData?: ContentfulEntry | null;
}

const AppProviders = ({ children, globalData, footerData }: AppProvidersProps) => (
  <MotionConfig reducedMotion="user">
  <SiteProvider settings={globalData} footer={footerData}>
    <ThemeProvider initialTheme={globalData?.currentTheme}>
      <MousePosProvider>
        <ToastProvider>
          <MenuProvider menuData={globalData?.menuCollection?.items}>{children}</MenuProvider>
        </ToastProvider>
      </MousePosProvider>
    </ThemeProvider>
  </SiteProvider>
  </MotionConfig>
);

export default AppProviders;
