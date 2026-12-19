import { useEffect } from 'react';
import { useAcademy } from '../context/AcademyContext';
import { useTheme } from '../context/ThemeContext';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SiteMetaSync() {
  const { siteSettings, publicLoaded } = useAcademy();
  const { isDark, syncDefaultTheme } = useTheme();

  useEffect(() => {
    if (!publicLoaded) return;
    syncDefaultTheme(siteSettings.defaultTheme);
  }, [publicLoaded, siteSettings.defaultTheme, syncDefaultTheme]);

  useEffect(() => {
    upsertMeta('name', 'theme-color', isDark ? '#0F1829' : '#1677D2');
  }, [isDark]);

  useEffect(() => {
    const title = siteSettings.seoTitle?.trim() || `${siteSettings.academyName} — ${siteSettings.tagline}`;
    document.title = title;

    if (siteSettings.seoDescription?.trim()) {
      upsertMeta('name', 'description', siteSettings.seoDescription.trim());
      upsertMeta('property', 'og:description', siteSettings.seoDescription.trim());
    }
    if (siteSettings.seoKeywords?.trim()) {
      upsertMeta('name', 'keywords', siteSettings.seoKeywords.trim());
    }
    upsertMeta('property', 'og:title', title);

    if (siteSettings.faviconUrl?.trim()) {
      let iconEl = document.head.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
      if (!iconEl) {
        iconEl = document.createElement('link');
        iconEl.rel = 'icon';
        document.head.appendChild(iconEl);
      }
      iconEl.href = siteSettings.faviconUrl.trim();
    }
  }, [
    siteSettings.academyName,
    siteSettings.tagline,
    siteSettings.seoTitle,
    siteSettings.seoDescription,
    siteSettings.seoKeywords,
    siteSettings.faviconUrl,
  ]);

  return null;
}
