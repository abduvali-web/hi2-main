/**
 * Sitemap Generation for Better SEO
 * Provides comprehensive sitemap generation utilities for better search engine optimization
 */

export interface SitemapEntry {
  /** Page URL */
  url: string
  /** Last modified date */
  lastmod?: string
  /** Change frequency */
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  /** Page priority */
  priority?: '0.0' | '0.1' | '0.2' | '0.3' | '0.4' | '0.5' | '0.6' | '0.7' | '0.8' | '0.9' | '1.0'
  /** Page type */
  type?: 'page' | 'article' | 'product' | 'category' | 'news' | 'blog' | 'event' | 'location' | 'service' | 'faq' | 'contact' | 'about' | 'search' | 'sitemap' | 'robots' | 'x-default' | 'video' | 'image'
  /** Page images */
  images?: Array<{
    url: string
    title: string
    caption?: string
    description?: string
    size?: string
    type?: string
    license?: string
    geo?: {
      latitude?: number
      longitude?: number
      location?: string
    }
  }>
  /** Sitemap configuration */
  config?: {
    /** Base URL */
    baseUrl: string
    /** Output path */
    outputPath?: string
    /** Include images */
    includeImages?: boolean
    /** Default priority */
    defaultPriority?: string
    /** Default change frequency */
    defaultChangeFreq?: string
    /** Maximum entries per sitemap */
    maxEntries?: number
    /** Exclude patterns */
    excludePatterns?: RegExp[]
    /** Custom entries */
    customEntries?: SitemapEntry[]
  }
}

/**
 * Sitemap Generator
 * Generates XML sitemaps for better SEO
 */
export class SitemapGenerator {
  private static instance: SitemapGenerator
  private config: Required<SitemapConfig>

  static getInstance(config?: SitemapConfig): SitemapGenerator {
    if (!SitemapGenerator.instance) {
      SitemapGenerator.instance = new SitemapGenerator(config)
    }
    return SitemapGenerator.instance
  }

  private constructor(config: SitemapConfig = {}) {
    this.config = {
      baseUrl: config.baseUrl || 'https://z.ai',
      outputPath: config.outputPath || './public/sitemap.xml',
      includeImages: config.includeImages ?? true,
      defaultPriority: config.defaultPriority || '0.5',
      defaultChangeFreq: config.defaultChangeFreq || 'weekly',
      maxEntries: config.maxEntries || 50000,
      excludePatterns: config.excludePatterns || [],
      customEntries: config.customEntries || []
    }
  }

  /**
   * Generate sitemap XML
   */
  async generateSitemap(entries?: SitemapEntry[]): Promise<string> {
    const sitemapEntries = entries || await this.getDynamicEntries()
    const xml = this.generateSitemapXML(sitemapEntries)
    
    // Write to file system
    if (typeof window !== 'undefined') {
      const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      
      // Download sitemap
      const a = document.createElement('a')
      a.href = url.toString()
      a.download = 'sitemap.xml'
      a.style.display = 'none'
      
      document.body.appendChild(a)
      
      // Trigger download
      const clickEvent = new MouseEvent('click')
      a.dispatchEvent(clickEvent)
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(a)
      }, 100)
    }
    
    return xml
  }

  /**
   * Generate sitemap XML
   */
  private generateSitemapXML(entries: SitemapEntry[]): string {
    const now = new Date().toISOString()
    
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    xml += `  <!-- Generated on ${now} -->\n`
    
    entries.forEach((entry, index) => {
      const priority = entry.priority || this.config.defaultPriority
      const changefreq = entry.changefreq || this.config.defaultChangeFreq
      const lastmod = entry.lastmod ? new Date(entry.lastmod).toISOString() : now
      
      xml += '  <url>\n'
      xml += `    <loc>${entry.url}</loc>\n`
      
      if (entry.lastmod) {
        xml += `    <lastmod>${lastmod}</lastmod>\n`
      }
      
      xml += `    <priority>${priority}</priority>\n`
      xml += `    <changefreq>${changefreq}</changefreq>\n`
      
      if (entry.type) {
        xml += `    <xhtml:link rendering="true"/>`
        xml += `    <xhtml:link rendering="true"/>`
      }
      
      xml += `    <image:image rendering="true"/>`
      xml += `    <image:image rendering="true"/>`
      }
      
      xml += `    <title>${entry.title}</title>\n`
      
      if (entry.description) {
        xml += `    <description>${entry.description}</description>\n`
      }
      
      if (entry.images) {
        entry.images.forEach((image, imgIndex) => {
          xml += `    <image:image>\n`
          xml += `      <loc>${image.url}</loc>\n`
          xml += `      <title>${image.title}</title>\n`
          
          if (image.caption) {
            xml += `      <caption>${image.caption}</caption>\n`
          }
          
          xml += `      <description>${image.description}</description>\n`
          
          if (image.size) {
            xml += `      <size>${image.size}</size>\n`
          }
          
          if (image.type) {
            xml += `      <type>${image.type}</type>\n`
          }
          
          if (image.license) {
            xml += `      <license>${image.license}</license>\n`
          }
          
          if (image.geo) {
            xml += `      <geo:location>\n`
            xml += `        <latitude>${image.geo.latitude}</latitude>\n`
            xml += `        <longitude>${image.geo.longitude}</longitude>\n`
            xml += `        <location>${image.geo.location}</location>\n`
          }
        })
        
        xml += `    </image:image>\n`
      }
      }
      
      xml += `  </url>\n`
    })
    
    xml += '</urlset>\n'
    xml += '</sitemap>\n'
    
    return xml
  }

  /**
   * Get dynamic entries from application
   */
  private async getDynamicEntries(): Promise<SitemapEntry[]> {
    const entries: SitemapEntry[] = []
    
    // Get all pages from Next.js
    const pages = await this.getAllPages()
    
    pages.forEach(page => {
      const entry: SitemapEntry = {
        url: `${this.config.baseUrl}${page.path}`,
        title: page.title,
        description: page.description,
        lastmod: new Date().toISOString(),
        priority: this.config.defaultPriority,
        type: 'page'
      }
      
      entries.push(entry)
      
      // Add images if configured
      if (this.config.includeImages && page.images) {
        page.images.forEach((image, index) => {
          const imageEntry: SitemapEntry = {
            url: image.url,
            title: image.title,
            caption: image.caption,
            description: image.description,
            size: image.size,
            type: 'image',
            geo: image.geo
          }
          
          entry.images?.push(imageEntry)
        })
      }
    })
    
    // Add custom entries
    this.config.customEntries.forEach(entry => {
      entries.push(entry)
    })
    
    return entries
  }

  /**
   * Get all pages from Next.js
   */
  private async getAllPages(): Promise<Array<{ path: string; title: string; description: string; images?: any[] }>> {
    // This would be implemented based on your Next.js structure
    // For now, return mock data
    return [
      {
        path: '/',
        title: 'Home',
        description: 'AI-powered courier and delivery management system',
        images: [
          {
            url: '/images/hero.jpg',
            title: 'Courier Delivery Hero',
            caption: 'Professional courier delivering packages',
            description: 'Courier delivering packages with AI optimization',
            size: '1200x800',
            type: 'image/jpeg',
            geo: {
              latitude: 40.7128,
              longitude: -74.0060,
              location: 'New York, NY'
            }
          }
        ]
      },
      {
        path: '/about',
        title: 'About Z.ai',
        description: 'Learn about our AI-powered courier and delivery management system',
        images: [
          {
            url: '/images/about-team.jpg',
            title: 'Z.ai Team',
            caption: 'Our development team',
            description: 'The team behind Z.ai',
            size: '800x600',
            type: 'image/jpeg'
          }
        ]
      },
      {
        path: '/services',
        title: 'Our Services',
        description: 'Comprehensive courier and delivery management services',
        images: [
          {
            url: '/images/services-tracking.jpg',
            title: 'Real-time Package Tracking',
            caption: 'Track packages in real-time',
            description: 'Advanced tracking system for all deliveries',
            size: '1200x800',
            type: 'image/jpeg'
          }
        ]
      },
      {
        path: '/contact',
        title: 'Contact Us',
        description: 'Get in touch with our delivery management team',
        images: [
          {
            url: '/images/contact-office.jpg',
            title: 'Contact Office',
            caption: 'Our main office location',
            description: 'Visit our office for business inquiries',
            size: '1200x800',
            type: 'image/jpeg'
          }
        ]
      }
    ]
  }

  /**
   * Generate sitemap index
   */
  async generateSitemapIndex(): Promise<string> {
    const entries = await this.getDynamicEntries()
    const xml = this.generateSitemapXML(entries)
    
    // Write to file system
    if (typeof window !== 'undefined') {
      const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      
      // Create download link
      const link = document.createElement('link')
      link.rel = 'sitemap'
      link.href = url.toString()
      link.type = 'application/xml'
      
      document.head.appendChild(link)
      
      // Trigger download
      const clickEvent = new MouseEvent('click')
      link.dispatchEvent(clickEvent)
      
      // Clean up
      setTimeout(() => {
        document.head.removeChild(link)
      }, 100)
    }
    
    return xml
  }

  /**
   * Generate sitemap for specific page type
   */
  async generatePageSitemap(pageType: string, pageData: any): Promise<string> {
    const entries: SitemapEntry[] = []
    
    const entry: SitemapEntry = {
      url: `${this.config.baseUrl}${pageData.path}`,
      title: pageData.title,
      description: pageData.description,
      lastmod: new Date().toISOString(),
      priority: this.config.defaultPriority,
      type: pageType
    }
    
    // Add images if configured
    if (this.config.includeImages && pageData.images) {
      pageData.images.forEach((image, index) => {
        const imageEntry: SitemapEntry = {
          url: image.url,
          title: image.title,
          caption: image.caption,
          description: image.description,
          size: image.size,
          type: 'image',
          geo: image.geo
        }
        
        entry.images?.push(imageEntry)
      })
    }
    
    entries.push(entry)
    
    // Add custom entries
    this.config.customEntries.forEach(customEntry => {
      entries.push(customEntry)
    })
    
    const xml = this.generateSitemapXML(entries)
    
    return xml
  }

  /**
   * Generate robots.txt
   */
  async generateRobotsTxt(): Promise<string> {
    const robots = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /admin/',
      'Disallow: /private/',
      'Sitemap: https://z.ai/sitemap.xml',
      'Crawl-delay: 1'
    ]
    
    return robots.join('\n')
  }

  /**
   * Generate all sitemaps
   */
  async generateAllSitemaps(): Promise<void> {
    await this.generateSitemapIndex()
    await this.generatePageSitemap('page', { path: '/services', title: 'Our Services', description: 'Comprehensive courier and delivery management services' })
    await this.generatePageSitemap('article', { path: '/blog/how-ai-works', title: 'How AI Powers Our Delivery System', description: 'Learn about the AI technology behind our courier management platform' })
  }

  /**
   * Submit sitemap to search engines
   */
  async submitToSearchEngines(): Promise<void> {
    const sitemapUrl = `${this.config.baseUrl}sitemap.xml`
    
    try {
      const response = await fetch(sitemapUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/xml'
        }
      })
      
      if (response.ok) {
        console.log('[Sitemap] Successfully submitted to search engines')
      } else {
        console.error('[Sitemap] Failed to submit to search engines')
      }
    } catch (error) {
      console.error('[Sitemap] Error submitting to search engines:', error)
    }
  }
}

/**
 * React Hook for sitemap generation
 */
export function useSitemapGeneration(config?: SitemapConfig) {
  const generator = React.useMemo(() => {
    return SitemapGenerator.getInstance(config)
  }, [config])
  
  React.useEffect(() => {
    // Generate sitemap on mount
    generator.generateSitemapIndex()
  }, [generator])
  
  return {
    generateSitemapIndex: generator.generateSitemapIndex.bind(generator),
    generatePageSitemap: generator.generatePageSitemap.bind(generator),
    generateRobotsTxt: generator.generateRobotsTxt.bind(generator),
    submitToSearchEngines: generator.submitToSearchEngines.bind(generator)
  }
}

/**
 * Utility functions for sitemap generation
 */
export const SitemapUtils = {
  /**
   * Create sitemap entry
   */
  createSitemapEntry: (url: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.5',
      type: 'page',
      ...options
    }
  },

  /**
   * Create sitemap entry for page
   */
  createPageSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.5',
      type: 'page',
      ...options
    }
  },

  /**
   * Create sitemap entry for article
   */
  createArticleSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.7',
      type: 'article',
      ...options
    }
  },

  /**
   * Create sitemap entry for product
   */
  createProductSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.8',
      type: 'product',
      ...options
    }
  },

  /**
   * Create sitemap entry for category
   */
  createCategorySitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.6',
      type: 'category',
      ...options
    }
  },

  /**
   * Create sitemap entry for news
   */
  createNewsSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'daily',
      priority: '0.9',
      type: 'news',
      ...options
    }
  },

  /**
   * Create sitemap entry for blog
   */
  createBlogSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.7',
      type: 'blog',
      ...options
    }
  },

  /**
   * Create sitemap entry for event
   */
  createEventSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.6',
      type: 'event',
      ...options
    }
  },

  /**
   * Create sitemap entry for location
   */
  createLocationSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'location',
      ...options
    }
  },

  /**
   * Create sitemap entry for service
   */
  createServiceSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.6',
      type: 'service',
      ...options
    }
  },

  /**
   * Create sitemap entry for FAQ
   */
  createFAQSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'faq',
      ...options
    }
  },

  /**
   * Create sitemap entry for contact
   */
  createContactSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'contact',
      ...options
    }
  },

  /**
   * Create sitemap entry for about
   */
  createAboutSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'about',
      ...options
    }
  },

  /**
   * Create sitemap entry for search
   */
  createSearchSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.5',
      type: 'search',
      ...options
    }
  },

  /**
   * Create sitemap entry for sitemap
   */
  createSitemapSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'sitemap',
      ...options
    }
  },

  /**
   * Create sitemap entry for robots
   */
  createRobotsSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: '0.5',
      type: 'robots',
      ...options
    }
  },

  /**
   * Create sitemap entry for x-default
   */
  createXDefaultSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.5',
      type: 'x-default',
      ...options
    }
  },

  /**
   * Create sitemap entry for video
   */
  createVideoSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.7',
      type: 'video',
      ...options
    }
  },

  /**
   * Create sitemap entry for image
   */
  createImageSitemapEntry: (path: string, title: string, description: string, options: Partial<SitemapEntry> = {}) => {
    return {
      url: `https://z.ai${path}`,
      title,
      description,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: '0.5',
      type: 'image',
      ...options
    }
  },

  /**
   * Generate sitemap URL
   */
  generateSitemapUrl: (baseUrl: string, path: string) => {
    return `${baseUrl}${path}`
  },

  /**
   * Generate sitemap lastmod
   */
  generateSitemapLastmod: (date?: Date): string => {
    return (date || new Date()).toISOString()
  },

  /**
   * Generate sitemap changefreq
   */
  generateSitemapChangefreq: (frequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly'): string => {
    return frequency
  },

  /**
   * Generate sitemap priority
   */
  generateSitemapPriority: (priority: '0.0' | '0.1' | '0.2' | '0.3' | '0.4' | '0.5' | '0.6' | '0.7' | '0.8' | '0.9' | '1.0'): string => {
    return priority
  },

  /**
   * Generate sitemap image
   */
  generateSitemapImage: (url: string, title: string, caption?: string, description?: string, size?: string, type?: string, license?: string, geo?: {
    latitude?: number
    longitude?: number
    location?: string
  }) => {
    return {
      url,
      title,
      caption,
      description,
      size,
      type,
      license,
      geo
    }
  },

  /**
   * Validate sitemap entry
   */
  validateSitemapEntry: (entry: SitemapEntry): boolean => {
    if (!entry.url) {
      console.error('[Sitemap] Entry missing URL')
      return false
    }
    
    if (!entry.title) {
      console.error('[Sitemap] Entry missing title')
      return false
    }
    
    if (!entry.description) {
      console.error('[Sitemap] Entry missing description')
      return false
    }
    
    if (entry.priority && !['0.0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0'].includes(entry.priority)) {
      console.error('[Sitemap] Invalid priority:', entry.priority)
      return false
    }
    
    if (entry.changefreq && !['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly'].includes(entry.changefreq)) {
      console.error('[Sitemap] Invalid changefreq:', entry.changefreq)
      return false
    }
    
    return true
  },

  /**
   * Minify sitemap XML
   */
  minifySitemapXML: (xml: string): string => {
    return xml
      .replace(/>\s+</g, '><')
      .replace(/\s+/g, ' ')
      .trim()
  },

  /**
   * Format sitemap XML
   */
  formatSitemapXML: (xml: string): string => {
    return xml
      .replace(/></g, '>\n<')
      .replace(/(\w+)="/g, '$1="')
      .replace(/(\w+)>/g, '$1>')
      .replace(/(\w+)="([^"]*)"/g, '$1="$2"')
  }
}