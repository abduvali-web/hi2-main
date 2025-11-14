/**
 * Hreflang Tags for Internationalization
 * Provides comprehensive hreflang tag management for better international SEO
 */

export interface HreflangConfig {
  /** Default locale */
  defaultLocale: string
  /** Supported locales */
  locales: Array<{
    code: string
    name: string
    region?: string
    language: string
    rtl?: boolean
    flag?: string
  }>
  /** Base URL */
  baseUrl: string
  /** URL pattern */
  urlPattern: string
  /** Exclude patterns */
  excludePatterns?: RegExp[]
  /** Custom hreflang entries */
  customEntries?: Array<{
    locale: string
    url: string
    title: string
    description: string
  }>
}

export interface HreflangEntry {
  /** Locale code */
  locale: string
  /** Page URL */
  url: string
  /** Page title */
  title: string
  /** Page description */
  description: string
  /** Page language */
  language: string
  /** Page region */
  region?: string
  /** Page direction */
  dir?: 'ltr' | 'rtl'
  /** Page flag */
  flag?: string
}

/**
 * Hreflang Manager
 * Manages hreflang tags for better international SEO
 */
export class HreflangManager {
  private static instance: HreflangManager
  private config: Required<HreflangConfig>

  static getInstance(config?: HreflangConfig): HreflangManager {
    if (!HreflangManager.instance) {
      HreflangManager.instance = new HreflangManager(config)
    }
    return HreflangManager.instance
  }

  private constructor(config: HreflangConfig = {}) {
    this.config = {
      defaultLocale: config.defaultLocale || 'en',
      locales: config.locales || [
        { code: 'en', name: 'English', language: 'English' },
        { code: 'es', name: 'Español', language: 'Spanish' },
        { code: 'fr', name: 'Français', language: 'French' },
        { code: 'de', name: 'Deutsch', language: 'German' },
        { code: 'it', name: 'Italiano', language: 'Italian' },
        { code: 'pt', name: 'Português', language: 'Portuguese' },
        { code: 'ru', name: 'Русский', language: 'Russian' },
        { code: 'ar', name: 'العربية', language: 'Arabic', rtl: true },
        { code: 'zh', name: '中文', language: 'Chinese' },
        { code: 'ja', name: '日本語', language: 'Japanese' },
        { code: 'ko', name: '한국어', language: 'Korean' },
        { code: 'hi', name: 'हिन्दी', language: 'Hindi' },
        { code: 'tr', name: 'Türkçe', language: 'Turkish' },
        { code: 'nl', name: 'Nederlands', language: 'Dutch' },
        { code: 'pl', name: 'Polski', language: 'Polish' },
        { code: 'sv', name: 'Svenska', language: 'Swedish' },
        { code: 'da', name: 'Dansk', language: 'Danish' },
        { code: 'no', name: 'Norsk', language: 'Norwegian' },
        { code: 'fi', name: 'Suomi', language: 'Finnish' },
        { code: 'el', name: 'Ελληνικά', language: 'Greek' },
        { code: 'he', name: 'עברית', language: 'Hebrew', rtl: true },
        { code: 'th', name: 'ไทย', language: 'Thai' },
        { code: 'vi', name: 'Tiếng Việt', language: 'Vietnamese' },
        { code: 'id', name: 'Bahasa Indonesia', language: 'Indonesian' },
        { code: 'ms', name: 'Bahasa Melayu', language: 'Malay' },
        { code: 'cs', name: 'Čeština', language: 'Czech' },
        { code: 'hu', name: 'Magyar', language: 'Hungarian' },
        { code: 'ro', name: 'Română', language: 'Romanian' },
        { code: 'bg', name: 'Български', language: 'Bulgarian' },
        { code: 'hr', name: 'Hrvatski', language: 'Croatian' },
        { code: 'sk', name: 'Slovenčina', language: 'Slovak' },
        { code: 'sl', name: 'Slovenščina', language: 'Slovenian' },
        { code: 'et', name: 'Eesti', language: 'Estonian' },
        { code: 'lv', name: 'Latviešu', language: 'Latvian' },
        { code: 'lt', name: 'Lietuvių', language: 'Lithuanian' },
        { code: 'uk', name: 'Українська', language: 'Ukrainian' },
        { code: 'be', name: 'Беларуская', language: 'Belarusian' },
        { code: 'ka', name: 'ქართული', language: 'Georgian' },
        { code: 'hy', name: 'Հայերեն', language: 'Armenian' },
        { code: 'az', name: 'Azərbaycan', language: 'Azerbaijani' },
        { code: 'kk', name: 'Қазақша', language: 'Kazakh' },
        { code: 'ky', name: 'Кыргызча', language: 'Kyrgyz' },
        { code: 'uz', name: 'O'zbekcha', language: 'Uzbek' },
        { code: 'mn', name: 'Монгол', language: 'Mongolian' },
        { code: 'ne', name: 'नेपाली', language: 'Nepali' },
        { code: 'si', name: 'සිංහළ', language: 'Sinhala' },
        { code: 'my', name: 'မြန်မာ', language: 'Myanmar' },
        { code: 'km', name: 'ខ្មែរ', language: 'Khmer' },
        { code: 'lo', name: 'ລາວ', language: 'Lao' },
        { code: 'bn', name: 'বাংলা', language: 'Bengali' },
        { code: 'ta', name: 'தமிழ்', language: 'Tamil' },
        { code: 'te', name: 'తెలుగు', language: 'Telugu' },
        { code: 'ml', name: 'മലയാളം', language: 'Malayalam' },
        { code: 'kn', name: 'ಕನ್ಡ', language: 'Kannada' },
        { code: 'gu', name: 'ગુજરાતી', language: 'Gujarati' },
        { code: 'pa', name: 'ਪੰਜਾਬੀ', language: 'Punjabi' },
        { code: 'mr', name: 'मराठी', language: 'Marathi' },
        { code: 'ur', name: 'اردو', language: 'Urdu', rtl: true },
        { code: 'fa', name: 'فارسی', language: 'Persian', rtl: true },
        { code: 'ps', name: 'پښتو', language: 'Pashto', rtl: true },
        { code: 'sd', name: 'سنڌي', language: 'Sindhi', rtl: true },
        { code: 'am', name: 'አዛ�', language: 'Amharic' }
      ],
      baseUrl: config.baseUrl || 'https://z.ai',
      urlPattern: config.urlPattern || '/{locale}{path}',
      excludePatterns: config.excludePatterns || [],
      customEntries: config.customEntries || []
    }
  }

  /**
   * Generate hreflang entries for page
   */
  generateHreflangEntries(path: string, title: string, description: string): HreflangEntry[] {
    const entries: HreflangEntry[] = []
    
    // Add default locale
    const defaultLocale = this.config.locales.find(locale => locale.code === this.config.defaultLocale)
    if (defaultLocale) {
      entries.push({
        locale: 'x-default',
        url: this.generateUrl(path, this.config.defaultLocale),
        title: title,
        description: description,
        language: defaultLocale.language,
        dir: defaultLocale.rtl ? 'rtl' : 'ltr'
      })
    }
    
    // Add all supported locales
    this.config.locales.forEach(locale => {
      // Skip if excluded
      if (this.config.excludePatterns.some(pattern => pattern.test(locale.code))) {
        return
      }
      
      entries.push({
        locale: locale.code,
        url: this.generateUrl(path, locale.code),
        title: title,
        description: description,
        language: locale.language,
        region: locale.region,
        dir: locale.rtl ? 'rtl' : 'ltr',
        flag: locale.flag
      })
    })
    
    // Add custom entries
    this.config.customEntries.forEach(entry => {
      entries.push({
        locale: entry.locale,
        url: entry.url,
        title: entry.title,
        description: entry.description,
        language: this.config.locales.find(l => l.code === entry.locale)?.language || 'English'
      })
    })
    
    return entries
  }

  /**
   * Generate URL for locale and path
   */
  private generateUrl(path: string, locale: string): string {
    // Replace locale placeholder in URL pattern
    let url = this.config.urlPattern.replace('{locale}', locale).replace('{path}', path)
    
    // Remove double slashes
    url = url.replace(/\/+/g, '/')
    
    // Ensure URL starts with /
    if (!url.startsWith('/')) {
      url = '/' + url
    }
    
    return this.config.baseUrl + url
  }

  /**
   * Add hreflang tags to page
   */
  addHreflangTagsToPage(path: string, title: string, description: string): void {
    if (typeof window !== 'undefined') {
      // Remove existing hreflang tags
      document.querySelectorAll('link[rel="alternate"][data-hreflang]').forEach(tag => {
        tag.remove()
      })
      
      // Add new hreflang tags
      const entries = this.generateHreflangEntries(path, title, description)
      
      entries.forEach(entry => {
        const link = document.createElement('link')
        link.rel = 'alternate'
        link.hrefLang = entry.locale
        link.href = entry.url
        link.setAttribute('data-hreflang', 'true')
        
        // Add title and description attributes
        link.setAttribute('title', entry.title)
        link.setAttribute('description', entry.description)
        link.setAttribute('language', entry.language)
        
        if (entry.region) {
          link.setAttribute('region', entry.region)
        }
        
        if (entry.dir) {
          link.setAttribute('dir', entry.dir)
        }
        
        if (entry.flag) {
          link.setAttribute('flag', entry.flag)
        }
        
        document.head.appendChild(link)
      })
    }
  }

  /**
   * Remove hreflang tags from page
   */
  removeHreflangTagsFromPage(): void {
    if (typeof window !== 'undefined') {
      document.querySelectorAll('link[rel="alternate"][data-hreflang]').forEach(tag => {
        tag.remove()
      })
    }
  }

  /**
   * Get all hreflang tags from page
   */
  getHreflangTagsFromPage(): HreflangEntry[] {
    if (typeof window !== 'undefined') {
      const tags = document.querySelectorAll('link[rel="alternate"][data-hreflang]')
      return Array.from(tags).map(tag => ({
        locale: tag.getAttribute('hreflang') || '',
        url: tag.getAttribute('href') || '',
        title: tag.getAttribute('title') || '',
        description: tag.getAttribute('description') || '',
        language: tag.getAttribute('language') || '',
        region: tag.getAttribute('region') || undefined,
        dir: tag.getAttribute('dir') as 'ltr' | 'rtl' | undefined,
        flag: tag.getAttribute('flag') || undefined
      }))
    }
    
    return []
  }

  /**
   * Generate hreflang tags for current page
   */
  generateHreflangTagsForCurrentPage(): HreflangEntry[] {
    if (typeof window !== 'undefined') {
      const title = document.title
      const description = document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
      const path = window.location.pathname
      
      return this.generateHreflangEntries(path, title, description)
    }
    
    return []
  }

  /**
   * Add hreflang tags to current page
   */
  addHreflangTagsToCurrentPage(): void {
    const tags = this.generateHreflangTagsForCurrentPage()
    
    if (typeof window !== 'undefined') {
      // Remove existing hreflang tags
      document.querySelectorAll('link[rel="alternate"][data-hreflang]').forEach(tag => {
        tag.remove()
      })
      
      // Add new hreflang tags
      tags.forEach(tag => {
        const link = document.createElement('link')
        link.rel = 'alternate'
        link.hrefLang = tag.locale
        link.href = tag.url
        link.setAttribute('data-hreflang', 'true')
        
        // Add title and description attributes
        link.setAttribute('title', tag.title)
        link.setAttribute('description', tag.description)
        link.setAttribute('language', tag.language)
        
        if (tag.region) {
          link.setAttribute('region', tag.region)
        }
        
        if (tag.dir) {
          link.setAttribute('dir', tag.dir)
        }
        
        if (tag.flag) {
          link.setAttribute('flag', tag.flag)
        }
        
        document.head.appendChild(link)
      })
    }
  }

  /**
   * Detect user's preferred locale
   */
  detectUserLocale(): string {
    if (typeof window !== 'undefined') {
      // Get browser language
      const browserLanguage = navigator.language || (navigator as any).userLanguage || ''
      
      // Extract language code (first part of locale)
      const languageCode = browserLanguage.split('-')[0]
      
      // Find matching locale
      const matchingLocale = this.config.locales.find(locale => 
        locale.code === browserLanguage || 
        locale.code === languageCode ||
        locale.code.startsWith(languageCode)
      )
      
      return matchingLocale?.code || this.config.defaultLocale
    }
    
    return this.config.defaultLocale
  }

  /**
   * Redirect to user's preferred locale
   */
  redirectToUserLocale(): void {
    if (typeof window !== 'undefined') {
      const userLocale = this.detectUserLocale()
      const currentPath = window.location.pathname
      
      // Extract path without locale
      const pathWithoutLocale = currentPath.replace(/^\/([a-z]{2})(?=\/|$)/, '')
      
      // Redirect to user's preferred locale
      if (userLocale !== this.config.defaultLocale) {
        const newUrl = this.generateUrl(pathWithoutLocale, userLocale)
        window.location.href = newUrl
      }
    }
  }

  /**
   * Destroy hreflang manager
   */
  destroy() {
    this.removeHreflangTagsFromPage()
  }
}

/**
 * React Hook for hreflang management
 */
export function useHreflang(config?: HreflangConfig) {
  const manager = React.useMemo(() => {
    return HreflangManager.getInstance(config)
  }, [config])
  
  React.useEffect(() => {
    // Add hreflang tags to current page on mount
    manager.addHreflangTagsToCurrentPage()
    
    return () => {
      manager.removeHreflangTagsFromPage()
    }
  }, [manager])
  
  return {
    addHreflangTagsToPage: manager.addHreflangTagsToPage.bind(manager),
    removeHreflangTagsFromPage: manager.removeHreflangTagsFromPage.bind(manager),
    getHreflangTagsFromPage: manager.getHreflangTagsFromPage.bind(manager),
    generateHreflangEntries: manager.generateHreflangEntries.bind(manager),
    generateHreflangTagsForCurrentPage: manager.generateHreflangTagsForCurrentPage.bind(manager),
    addHreflangTagsToCurrentPage: manager.addHreflangTagsToCurrentPage.bind(manager),
    detectUserLocale: manager.detectUserLocale.bind(manager),
    redirectToUserLocale: manager.redirectToUserLocale.bind(manager)
  }
}

/**
 * Utility functions for hreflang optimization
 */
export const HreflangUtils = {
  /**
   * Create hreflang entry
   */
  createHreflangEntry: (locale: string, url: string, title: string, description: string, options: Partial<HreflangEntry> = {}) => {
    return {
      locale,
      url,
      title,
      description,
      language: 'English',
      ...options
    }
  },

  /**
   * Create hreflang entry for page
   */
  createPageHreflangEntry: (locale: string, path: string, title: string, description: string, baseUrl: string, options: Partial<HreflangEntry> = {}) => {
    return {
      locale,
      url: `${baseUrl}/${locale}${path}`,
      title,
      description,
      language: 'English',
      ...options
    }
  },

  /**
   * Generate hreflang URL
   */
  generateHreflangUrl: (baseUrl: string, locale: string, path: string) => {
    return `${baseUrl}/${locale}${path}`
  },

  /**
   * Detect user's preferred locale
   */
  detectUserLocale: (supportedLocales: string[]): string => {
    if (typeof window !== 'undefined') {
      // Get browser language
      const browserLanguage = navigator.language || (navigator as any).userLanguage || ''
      
      // Extract language code (first part of locale)
      const languageCode = browserLanguage.split('-')[0]
      
      // Find matching locale
      const matchingLocale = supportedLocales.find(locale => 
        locale === browserLanguage || 
        locale === languageCode ||
        locale.startsWith(languageCode)
      )
      
      return matchingLocale || 'en'
    }
    
    return 'en'
  },

  /**
   * Validate hreflang entry
   */
  validateHreflangEntry: (entry: HreflangEntry): boolean => {
    if (!entry.locale) {
      console.error('[Hreflang] Entry missing locale')
      return false
    }
    
    if (!entry.url) {
      console.error('[Hreflang] Entry missing URL')
      return false
    }
    
    if (!entry.title) {
      console.error('[Hreflang] Entry missing title')
      return false
    }
    
    if (!entry.description) {
      console.error('[Hreflang] Entry missing description')
      return false
    }
    
    if (!entry.language) {
      console.error('[Hreflang] Entry missing language')
      return false
    }
    
    return true
  },

  /**
   * Format hreflang locale
   */
  formatHreflangLocale: (locale: string): string => {
    // Ensure locale is in correct format (language-region)
    return locale.toLowerCase()
  },

  /**
   * Format hreflang URL
   */
  formatHreflangUrl: (url: string): string => {
    // Ensure URL is properly formatted
    return url.replace(/\/+/g, '/')
  },

  /**
   * Get locale direction
   */
  getLocaleDirection: (locale: string, locales: Array<{ code: string; rtl?: boolean }>): 'ltr' | 'rtl' => {
    const localeData = locales.find(l => l.code === locale)
    return localeData?.rtl ? 'rtl' : 'ltr'
  },

  /**
   * Get locale flag
   */
  getLocaleFlag: (locale: string, locales: Array<{ code: string; flag?: string }>): string | undefined => {
    const localeData = locales.find(l => l.code === locale)
    return localeData?.flag
  },

  /**
   * Get locale language
   */
  getLocaleLanguage: (locale: string, locales: Array<{ code: string; language: string }>): string => {
    const localeData = locales.find(l => l.code === locale)
    return localeData?.language || 'English'
  },

  /**
   * Get locale region
   */
  getLocaleRegion: (locale: string, locales: Array<{ code: string; region?: string }>): string | undefined => {
    const localeData = locales.find(l => l.code === locale)
    return localeData?.region
  }
}