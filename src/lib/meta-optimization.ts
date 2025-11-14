/**
 * Dynamic Meta Tags for All Pages
 * Provides comprehensive meta tag management for better SEO
 */

export interface MetaTag {
  /** Tag name */
  name: string
  /** Tag content */
  content: string
  /** Tag property */
  property: string
  /** Tag charset */
  charset?: string
  /** Tag http-equiv */
  httpEquiv?: string
  /** Tag name */
  itemProp?: string
  /** Tag media */
  media?: string
  /** Tag scheme */
  scheme?: string
  /** Tag rel */
  rel?: string
  /** Tag href */
  href?: string
  /** Tag sizes */
  sizes?: string
  /** Tag type */
  type?: string
  /** Tag color */
  color?: string
  /** Tag as */
  as?: string
  /** Tag crossOrigin */
  crossOrigin?: string
  /** Tag referrerPolicy */
  referrerPolicy?: string
  /** Tag viewport */
  viewport?: string
  /** Tag robots */
  robots?: string
  /** Tag author */
  author?: string
  /** Tag description */
  description?: string
  /** Tag keywords */
  keywords?: string
  /** Tag generator */
  generator?: string
  /** Tag rating */
  rating?: string
  /** Tag theme-color */
  themeColor?: string
  /** Tag msapplication-TileColor */
  msapplicationTileColor?: string
  /** Tag msapplication-config */
  msapplicationConfig?: string
  /** Tag canonical */
  canonical?: string
  /** Tag alternate */
  alternate?: string
  /** Tag hreflang */
  hrefLang?: string
  /** Tag og:title */
  ogTitle?: string
  /** Tag og:description */
  ogDescription?: string
  /** Tag og:image */
  ogImage?: string
  /** Tag og:url */
  ogUrl?: string
  /** Tag og:type */
  ogType?: string
  /** Tag og:locale */
  ogLocale?: string
  /** Tag og:site_name */
  ogSiteName?: string
  /** Tag twitter:card */
  twitterCard?: string
  /** Tag twitter:title */
  twitterTitle?: string
  /** Tag twitter:description */
  twitterDescription?: string
  /** Tag twitter:image */
  twitterImage?: string
  /** Tag twitter:site */
  twitterSite?: string
  /** Tag twitter:creator */
  twitterCreator?: string
  /** Tag article:published_time */
  articlePublishedTime?: string
  /** Tag article:modified_time */
  articleModifiedTime?: string
  /** Tag article:author */
  articleAuthor?: string
  /** Tag article:section */
  articleSection?: string
  /** Tag article:tag */
  articleTag?: string
  /** Tag json-ld */
  jsonLd?: string
}

export interface PageMeta {
  /** Page title */
  title: string
  /** Page description */
  description: string
  /** Page keywords */
  keywords: string
  /** Page author */
  author?: string
  /** Page URL */
  url: string
  /** Page image */
  image?: string
  /** Page locale */
  locale?: string
  /** Page site name */
  siteName?: string
  /** Page type */
  type?: string
  /** Page category */
  category?: string
  /** Page tags */
  tags?: string[]
  /** Open Graph data */
  openGraph?: Record<string, any>
  /** Twitter Card data */
  twitterCard?: Record<string, any>
  /** JSON-LD data */
  jsonLd?: Record<string, any>
  /** Canonical URL */
  canonical?: string
  /** Alternate URLs */
  alternate?: Array<{ url: string; locale: string; title: string }>
  /** Hreflang tags */
  hrefLang?: Array<{ locale: string; url: string }>
  /** Robots meta */
  robots?: string
  /** Custom meta tags */
  custom?: Record<string, string>
}

/**
 * Meta Tag Manager
 * Manages dynamic meta tags for better SEO
 */
export class MetaTagManager {
  private static instance: MetaTagManager
  private defaultMeta: PageMeta = {
    title: 'Z.ai - Courier & Delivery Management',
    description: 'AI-powered courier and delivery management system with real-time tracking and optimization',
    keywords: 'courier, delivery, AI, management, tracking, optimization',
    author: 'Z.ai Team',
    locale: 'en',
    siteName: 'Z.ai',
    type: 'website',
    category: 'business',
    tags: ['courier', 'delivery', 'AI', 'management', 'tracking', 'optimization']
  }

  static getInstance(): MetaTagManager {
    if (!MetaTagManager.instance) {
      MetaTagManager.instance = new MetaTagManager()
    }
    return MetaTagManager.instance
  }

  private constructor() {
    this.setupEventListeners()
  }

  /**
   * Setup event listeners for meta tag updates
   */
  private setupEventListeners() {
    // Listen for route changes
    window.addEventListener('popstate', this.handleRouteChange.bind(this))
  }

  /**
   * Handle route changes
   */
  private handleRouteChange(): void {
    // Update meta tags when route changes
    this.updateMetaTags()
  }

  /**
   * Generate meta tags for page
   */
  generateMetaTags(pageMeta: Partial<PageMeta>): MetaTag[] {
    const tags: MetaTag[] = []
    
    // Basic meta tags
    if (pageMeta.title) {
      tags.push({
        name: 'title',
        content: pageMeta.title,
        property: 'og:title'
      })
    }
    
    if (pageMeta.description) {
      tags.push({
        name: 'description',
        content: pageMeta.description,
        property: 'og:description'
      })
    }
    
    if (pageMeta.keywords) {
      tags.push({
        name: 'keywords',
        content: pageMeta.keywords,
        property: 'og:keywords'
      })
    }
    
    if (pageMeta.author) {
      tags.push({
        name: 'author',
        content: pageMeta.author,
        property: 'article:author'
      })
    }
    
    if (pageMeta.image) {
      tags.push({
        name: 'og:image',
        content: pageMeta.image,
        property: 'og:image'
      })
    }
    
    if (pageMeta.url) {
      tags.push({
        name: 'og:url',
        content: pageMeta.url,
        property: 'og:url'
      })
    }
    
    if (pageMeta.locale) {
      tags.push({
        name: 'og:locale',
        content: pageMeta.locale,
        property: 'og:locale'
      })
    }
    
    if (pageMeta.siteName) {
      tags.push({
        name: 'og:site_name',
        content: pageMeta.siteName,
        property: 'og:site_name'
      })
    }
    
    if (pageMeta.type) {
      tags.push({
        name: 'og:type',
        content: pageMeta.type,
        property: 'og:type'
      })
    }
    
    if (pageMeta.category) {
      tags.push({
        name: 'article:section',
        content: pageMeta.category,
        property: 'article:section'
      })
    }
    
    if (pageMeta.tags) {
      pageMeta.tags.forEach(tag => {
        tags.push({
          name: 'article:tag',
          content: tag,
          property: 'article:tag'
        })
      })
    }
    
    if (pageMeta.openGraph) {
      Object.entries(pageMeta.openGraph).forEach(([key, value]) => {
        tags.push({
          name: `og:${key}`,
          content: value,
          property: `og:${key}`
        })
      })
    }
    
    if (pageMeta.twitterCard) {
      Object.entries(pageMeta.twitterCard).forEach(([key, value]) => {
        tags.push({
          name: `twitter:${key}`,
          content: value,
          property: `twitter:${key}`
        })
      })
    }
    
    if (pageMeta.jsonLd) {
      tags.push({
        name: 'json-ld',
        content: JSON.stringify(pageMeta.jsonLd),
        type: 'application/ld+json'
      })
    }
    
    if (pageMeta.canonical) {
      tags.push({
        name: 'canonical',
        content: pageMeta.canonical,
        property: 'canonical'
      })
    }
    
    if (pageMeta.alternate) {
      pageMeta.alternate.forEach(alt => {
        tags.push({
          name: 'alternate',
          content: alt.url,
          property: 'alternate',
          hrefLang: alt.locale
        })
      })
    }
    
    if (pageMeta.hrefLang) {
      pageMeta.hrefLang.forEach(lang => {
        tags.push({
          name: 'hreflang',
          content: lang.url,
          hrefLang: lang.locale
        })
      })
    }
    
    if (pageMeta.robots) {
      tags.push({
        name: 'robots',
        content: pageMeta.robots,
        property: 'robots'
      })
    }
    
    if (pageMeta.custom) {
      Object.entries(pageMeta.custom).forEach(([key, value]) => {
        tags.push({
          name: key,
          content: value,
          property: key
        })
      })
    }
    
    return tags
  }

  /**
   * Update meta tags in document head
   */
  private updateMetaTags(): void {
    const tags = this.generateMetaTags(this.getCurrentPageMeta())
    
    // Remove existing meta tags
    document.querySelectorAll('meta[data-dynamic-meta]').forEach(tag => {
      tag.remove()
    })
    
    // Add new meta tags
    tags.forEach(tag => {
      const meta = document.createElement('meta')
      meta.setAttribute('data-dynamic-meta', 'true')
      
      Object.entries(tag).forEach(([key, value]) => {
        if (key === 'content') {
          meta.content = value
        } else {
          meta.setAttribute(key, value)
        }
      })
      
      document.head.appendChild(meta)
    })
  }

  /**
   * Get current page meta
   */
  private getCurrentPageMeta(): Partial<PageMeta> {
    // This would be implemented based on current route
    return {
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
      url: window.location.href,
      locale: document.documentElement.lang || 'en'
      // Add more meta as needed
    }
  }

  /**
   * Set page meta
   */
  setPageMeta(meta: Partial<PageMeta>): void {
    // Update document title
    if (meta.title) {
      document.title = meta.title
    }
    
    // Update document description
    if (meta.description) {
      let descMeta = document.querySelector('meta[name="description"]')
      if (descMeta) {
        descMeta.setAttribute('content', meta.description)
      } else {
        const newDescMeta = document.createElement('meta')
        newDescMeta.setAttribute('name', 'description')
        newDescMeta.setAttribute('content', meta.description)
        document.head.appendChild(newDescMeta)
      }
    }
    
    // Update other meta tags
    this.updateMetaTags()
  }

  /**
   * Destroy meta tag manager
   */
  destroy() {
    // Clean up event listeners
    window.removeEventListener('popstate', this.handleRouteChange.bind(this))
  }
}

/**
 * React Hook for meta tag management
 */
export function useMetaTags(initialMeta: Partial<PageMeta> = {}) {
  const [meta, setMeta] = React.useState<Partial<PageMeta>>(initialMeta)
  const manager = React.useMemo(() => {
    return MetaTagManager.getInstance()
  }, [])
  
  React.useEffect(() => {
    manager.setPageMeta(meta)
  }, [manager, meta])
  
  return {
    meta,
    setMeta
  }
}

/**
 * Utility functions for meta tag optimization
 */
export const MetaTagUtils = {
  /**
   * Generate structured data for breadcrumbs
   */
  generateBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        'position': index + 1,
        'name': item.name,
        'item': item.url
      }))
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate article schema
   */
  generateArticleSchema(article: {
    title: string
    description: string
    author: string
    publishedTime: string
    modifiedTime?: string
    url: string
    image?: string
    tags?: string[]
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      'headline': article.title,
      'description': article.description,
      'author': article.author,
      'datePublished': article.publishedTime,
      'dateModified': article.modifiedTime,
      'url': article.url,
      'image': article.image,
      'keywords': article.tags?.join(', '),
      'mainEntityOfPage': {
        '@type': 'WebPage',
        '@id': article.url
      }
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate organization schema
   */
  generateOrganizationSchema(organization: {
    name: string
    description: string
    url: string
    logo?: string
    contactPoint?: {
      email?: string
      telephone?: string
      address?: {
        streetAddress?: string
        addressLocality?: string
        addressRegion?: string
        postalCode?: string
        addressCountry?: string
      }
    }
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      'name': organization.name,
      'description': organization.description,
      'url': organization.url,
      'logo': organization.logo,
      'contactPoint': organization.contactPoint
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate product schema
   */
  generateProductSchema(product: {
    name: string
    description: string
    image: string
    price?: string
    currency?: string
    availability?: string
    brand?: string
    sku?: string
    review?: {
      rating: string
      author: string
      datePublished?: string
    }
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      'name': product.name,
      'description': product.description,
      'image': product.image,
      'price': product.price,
      'priceCurrency': product.currency,
      'availability': product.availability,
      'brand': product.brand,
      'sku': product.sku,
      'review': product.review,
      'aggregateRating': product.review?.rating,
      'reviewCount': product.review?.count,
      'author': product.author,
      'datePublished': product.datePublished
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate local business schema
   */
  generateLocalBusinessSchema(business: {
    name: string
    description: string
    image: string
    url: string
    telephone?: string
    address: {
      streetAddress?: string
      addressLocality?: string
      addressRegion?: string
      postalCode?: string
      addressCountry?: string
    }
    openingHours?: string
    priceRange?: string
    servesCuisine?: string
    geo?: {
      latitude?: number
      longitude?: number
    }
    rating?: {
      ratingValue: number
      ratingCount: number
    review?: {
        author: string
        datePublished?: string
        ratingValue: number
      }
    }
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      'name': business.name,
      'description': business.description,
      'image': business.image,
      'url': business.url,
      'telephone': business.telephone,
      'address': business.address,
      'openingHours': business.openingHours,
      'priceRange': business.priceRange,
      'servesCuisine': business.servesCuisine,
      'geo': business.geo,
      'aggregateRating': business.rating?.ratingValue,
      'ratingCount': business.rating?.ratingCount,
      'review': business.review,
      'author': business.review?.author,
      'datePublished': business.review?.datePublished
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate FAQ schema
   */
  generateFAQSchema(faqs: Array<{ question: string; answer: string }>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': {
        '@type': 'Question',
        'name': 'Frequently Asked Questions'
      },
      'about': {
        '@type': 'ItemList',
        'itemListElement': faqs.map((faq, index) => ({
          '@type': 'Question',
          'position': index + 1,
          'name': faq.question,
          'text': faq.answer
        }))
      }
    }
    
    return JSON.stringify(schema)
  },

  /**
   * Generate website schema
   */
  generateWebsiteSchema(website: {
    name: string
    description: string
    url: string
    logo?: string
    sameAs?: string
    potentialAction?: string
    publisher?: {
      name: string
      url: string
      logo?: string
    }
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      'name': website.name,
      'description': website.description,
      'url': website.url,
      'logo': website.logo,
      'sameAs': website.sameAs,
      'potentialAction': website.potentialAction,
      'publisher': website.publisher
    }
    
    return JSON.stringify(schema)
  }
}

/**
 * Enhanced Meta Tag Management with Dynamic SEO Optimization
 */
export class EnhancedMetaTagManager {
  private static instance: EnhancedMetaTagManager
  private currentMeta: PageMeta = {}
  private defaultMeta: PageMeta = {
    title: 'Z.ai - Courier & Delivery Management',
    description: 'AI-powered courier and delivery management system with real-time tracking and optimization',
    keywords: 'courier, delivery, AI, management, tracking, optimization, logistics, shipping',
    author: 'Z.ai Team',
    locale: 'en',
    siteName: 'Z.ai',
    type: 'website',
    category: 'business',
    tags: ['courier', 'delivery', 'AI', 'management', 'tracking', 'optimization', 'logistics', 'shipping'],
    robots: 'index, follow',
    canonical: '',
    openGraph: {
      type: 'website',
      siteName: 'Z.ai',
      title: '',
      description: '',
      image: '',
      url: ''
    },
    twitterCard: {
      card: 'summary_large_image',
      site: '@z_ai',
      creator: '@z_ai',
      title: '',
      description: '',
      image: ''
    },
    alternate: [],
    hrefLang: [],
    custom: {}
  }

  static getInstance(): EnhancedMetaTagManager {
    if (!EnhancedMetaTagManager.instance) {
      EnhancedMetaTagManager.instance = new EnhancedMetaTagManager()
    }
    return EnhancedMetaTagManager.instance
  }

  private constructor() {
    this.setupEventListeners()
  }

  private setupEventListeners() {
    // Listen for route changes
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', this.handleRouteChange.bind(this))
      window.addEventListener('hashchange', this.handleRouteChange.bind(this))
    }
  }

  private handleRouteChange() {
    // Update meta tags when route changes
    this.updateMetaTagsForCurrentPage()
  }

  /**
   * Generate comprehensive meta tags for page
   */
  generateMetaTags(pageMeta: Partial<PageMeta>): MetaTag[] {
    const tags: MetaTag[] = []
    const meta = { ...this.defaultMeta, ...pageMeta }
    
    // Basic meta tags
    if (meta.title) {
      tags.push({
        name: 'title',
        content: meta.title
      })
    }
    
    if (meta.description) {
      tags.push({
        name: 'description',
        content: meta.description
      })
    }
    
    if (meta.keywords) {
      tags.push({
        name: 'keywords',
        content: meta.keywords
      })
    }
    
    if (meta.author) {
      tags.push({
        name: 'author',
        content: meta.author
      })
    }
    
    if (meta.robots) {
      tags.push({
        name: 'robots',
        content: meta.robots
      })
    }
    
    if (meta.canonical) {
      tags.push({
        rel: 'canonical',
        href: meta.canonical
      })
    }
    
    // Open Graph meta tags
    if (meta.openGraph) {
      const og = meta.openGraph
      
      tags.push({
        property: 'og:type',
        content: og.type || meta.type
      })
      
      tags.push({
        property: 'og:site_name',
        content: og.siteName || meta.siteName
      })
      
      tags.push({
        property: 'og:title',
        content: og.title || meta.title
      })
      
      tags.push({
        property: 'og:description',
        content: og.description || meta.description
      })
      
      tags.push({
        property: 'og:url',
        content: og.url || meta.url
      })
      
      tags.push({
        property: 'og:image',
        content: og.image || meta.image
      })
      
      tags.push({
        property: 'og:locale',
        content: meta.locale
      })
    }
    
    // Twitter Card meta tags
    if (meta.twitterCard) {
      const twitter = meta.twitterCard
      
      tags.push({
        name: 'twitter:card',
        content: twitter.card || 'summary_large_image'
      })
      
      tags.push({
        name: 'twitter:site',
        content: twitter.site || '@z_ai'
      })
      
      tags.push({
        name: 'twitter:creator',
        content: twitter.creator || '@z_ai'
      })
      
      tags.push({
        name: 'twitter:title',
        content: twitter.title || meta.title
      })
      
      tags.push({
        name: 'twitter:description',
        content: twitter.description || meta.description
      })
      
      tags.push({
        name: 'twitter:image',
        content: twitter.image || meta.image
      })
    }
    
    // Alternate language links
    if (meta.alternate && meta.alternate.length > 0) {
      meta.alternate.forEach((alt) => {
        tags.push({
          rel: 'alternate',
          href: alt.url,
          hrefLang: alt.locale
        })
      })
    }
    
    // Hreflang tags
    if (meta.hrefLang && meta.hrefLang.length > 0) {
      meta.hrefLang.forEach((hrefLang) => {
        tags.push({
          rel: 'alternate',
          href: hrefLang.url,
          hrefLang: hrefLang.locale
        })
      })
    }
    
    // Custom meta tags
    if (meta.custom) {
      Object.entries(meta.custom).forEach(([key, value]) => {
        tags.push({
          name: key,
          content: value.toString()
        })
      })
    }
    
    // JSON-LD structured data
    if (meta.jsonLd) {
      tags.push({
        type: 'application/ld+json',
        content: JSON.stringify(meta.jsonLd)
      })
    }
    
    return tags
  }

  /**
   * Update meta tags in document head
   */
  updateMetaTagsInDocument(tags: MetaTag[]): void {
    if (typeof document === 'undefined') return
    
    // Remove existing meta tags
    const existingMeta = document.querySelectorAll('meta[data-dynamic-meta]')
    existingMeta.forEach((meta) => meta.remove())
    
    // Remove existing JSON-LD
    const existingJsonLd = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
    existingJsonLd.forEach((script) => script.remove())
    
    // Add new meta tags
    tags.forEach((tag) => {
      const meta = document.createElement('meta')
      meta.setAttribute('data-dynamic-meta', 'true')
      
      if (tag.name) {
        meta.name = tag.name
        meta.content = tag.content
      } else if (tag.property) {
        meta.property = tag.property
        meta.content = tag.content
      } else if (tag.rel) {
        meta.rel = tag.rel
        meta.href = tag.content
      } else if (tag.hrefLang) {
        meta.rel = tag.rel
        meta.href = tag.content
        meta.hrefLang = tag.hrefLang
      }
      
      document.head.appendChild(meta)
    })
    
    // Add JSON-LD
    const jsonLdTag = tags.find(tag => tag.type === 'application/ld+json')
    if (jsonLdTag) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-structured-data', 'true')
      script.textContent = jsonLdTag.content
      document.head.appendChild(script)
    }
    
    // Update document title
    const titleTag = tags.find(tag => tag.name === 'title')
    if (titleTag) {
      document.title = titleTag.content
    }
  }

  /**
   * Update meta tags for current page
   */
  updateMetaTagsForCurrentPage(): void {
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
    const pageMeta = this.getPageMetaForPath(currentPath)
    
    if (pageMeta) {
      const tags = this.generateMetaTags(pageMeta)
      this.updateMetaTagsInDocument(tags)
      this.currentMeta = pageMeta
    }
  }

  /**
   * Get page meta based on path
   */
  private getPageMetaForPath(path: string): Partial<PageMeta> | null {
    const metaConfig: Record<string, Partial<PageMeta>> = {
      '/': {
        title: 'Z.ai - AI-Powered Delivery Management',
        description: 'Revolutionize your delivery operations with AI-powered courier management system. Real-time tracking, route optimization, and analytics for maximum efficiency.',
        keywords: 'delivery management, AI courier, logistics optimization, real-time tracking, route planning, delivery analytics',
        openGraph: {
          type: 'website',
          title: 'Z.ai - AI-Powered Delivery Management',
          description: 'Revolutionize your delivery operations with AI-powered courier management system. Real-time tracking, route optimization, and analytics for maximum efficiency.',
          image: '/og-home.png'
        },
        twitterCard: {
          card: 'summary_large_image',
          title: 'Z.ai - AI-Powered Delivery Management',
          description: 'Revolutionize your delivery operations with AI-powered courier management system. Real-time tracking, route optimization, and analytics for maximum efficiency.',
          image: '/og-home.png'
        }
      },
      '/about': {
        title: 'About Z.ai - AI-Powered Delivery Platform',
        description: 'Learn about our AI-powered delivery management platform and how we\'re revolutionizing logistics with cutting-edge technology.',
        keywords: 'about z.ai, AI delivery platform, logistics technology, courier management innovation',
        openGraph: {
          type: 'website',
          title: 'About Z.ai - AI-Powered Delivery Platform',
          description: 'Learn about our AI-powered delivery management platform and how we\'re revolutionizing logistics with cutting-edge technology.',
          image: '/og-about.png'
        },
        twitterCard: {
          card: 'summary_large_image',
          title: 'About Z.ai - AI-Powered Delivery Platform',
          description: 'Learn about our AI-powered delivery management platform and how we\'re revolutionizing logistics with cutting-edge technology.',
          image: '/og-about.png'
        }
      },
      '/contact': {
        title: 'Contact Z.ai - Get Started Today',
        description: 'Get in touch with our team to learn how AI-powered delivery management can transform your logistics operations. Free consultation available.',
        keywords: 'contact z.ai, delivery management consultation, AI logistics, free consultation, get started',
        openGraph: {
          type: 'website',
          title: 'Contact Z.ai - Get Started Today',
          description: 'Get in touch with our team to learn how AI-powered delivery management can transform your logistics operations. Free consultation available.',
          image: '/og-contact.png'
        },
        twitterCard: {
          card: 'summary_large_image',
          title: 'Contact Z.ai - Get Started Today',
          description: 'Get in touch with our team to learn how AI-powered delivery management can transform your logistics operations. Free consultation available.',
          image: '/og-contact.png'
        }
      },
      '/features': {
        title: 'Features - Z.ai AI-Powered Delivery Management',
        description: 'Explore all features of our AI-powered delivery management system including real-time tracking, route optimization, analytics, and more.',
        keywords: 'z.ai features, AI delivery management, real-time tracking, route optimization, delivery analytics, logistics features',
        openGraph: {
          type: 'website',
          title: 'Features - Z.ai AI-Powered Delivery Management',
          description: 'Explore all features of our AI-powered delivery management system including real-time tracking, route optimization, analytics, and more.',
          image: '/og-features.png'
        },
        twitterCard: {
          card: 'summary_large_image',
          title: 'Features - Z.ai AI-Powered Delivery Management',
          description: 'Explore all features of our AI-powered delivery management system including real-time tracking, route optimization, analytics, and more.',
          image: '/og-features.png'
        }
      },
      '/pricing': {
        title: 'Pricing - Z.ai AI-Powered Delivery Management',
        description: 'Flexible pricing plans for businesses of all sizes. Get started with our AI-powered delivery management platform with transparent pricing.',
        keywords: 'z.ai pricing, delivery management pricing, AI logistics pricing, affordable delivery software, business pricing plans',
        openGraph: {
          type: 'website',
          title: 'Pricing - Z.ai AI-Powered Delivery Management',
          description: 'Flexible pricing plans for businesses of all sizes. Get started with our AI-powered delivery management platform with transparent pricing.',
          image: '/og-pricing.png'
        },
        twitterCard: {
          card: 'summary_large_image',
          title: 'Pricing - Z.ai AI-Powered Delivery Management',
          description: 'Flexible pricing plans for businesses of all sizes. Get started with our AI-powered delivery management platform with transparent pricing.',
          image: '/og-pricing.png'
        }
      },
      '/admin/login': {
        title: 'Admin Login - Z.ai Delivery Management',
        description: 'Secure admin login for Z.ai AI-powered delivery management system. Access your dashboard to manage deliveries, couriers, and analytics.',
        keywords: 'z.ai admin login, delivery management admin, secure login, dashboard access',
        robots: 'noindex, nofollow'
      },
      '/courier/dashboard': {
        title: 'Courier Dashboard - Z.ai Delivery Management',
        description: 'Courier dashboard for Z.ai AI-powered delivery management system. View your assigned deliveries, track earnings, and manage your schedule.',
        keywords: 'z.ai courier dashboard, delivery courier dashboard, courier earnings, delivery schedule management',
        robots: 'noindex, nofollow'
      },
      '/low-admin/dashboard': {
        title: 'Low Admin Dashboard - Z.ai Delivery Management',
        description: 'Low-level admin dashboard for Z.ai AI-powered delivery management system. Manage operations, view analytics, and oversee team performance.',
        keywords: 'z.ai low admin dashboard, delivery management admin, operations management, team analytics',
        robots: 'noindex, nofollow'
      },
      '/middle-admin/dashboard': {
        title: 'Middle Admin Dashboard - Z.ai Delivery Management',
        description: 'Middle-level admin dashboard for Z.ai AI-powered delivery management system. Manage teams, view comprehensive analytics, and oversee operations.',
        keywords: 'z.ai middle admin dashboard, delivery management admin, team management, comprehensive analytics',
        robots: 'noindex, nofollow'
      },
      '/super-admin/dashboard': {
        title: 'Super Admin Dashboard - Z.ai Delivery Management',
        description: 'Super admin dashboard for Z.ai AI-powered delivery management system. Full system control, user management, and enterprise-level analytics.',
        keywords: 'z.ai super admin dashboard, delivery management admin, enterprise analytics, system administration',
        robots: 'noindex, nofollow'
      }
    }
    
    return metaConfig[path] || null
  }

  /**
   * Set page meta
   */
  setPageMeta(meta: Partial<PageMeta>): void {
    this.currentMeta = { ...this.currentMeta, ...meta }
    this.updateMetaTagsForCurrentPage()
  }

  /**
   * Get current page meta
   */
  getCurrentPageMeta(): Partial<PageMeta> {
    return this.currentMeta
  }

  /**
   * Update page title
   */
  updatePageTitle(title: string): void {
    this.setPageMeta({ title })
  }

  /**
   * Update page description
   */
  updatePageDescription(description: string): void {
    this.setPageMeta({ description })
  }

  /**
   * Update canonical URL
   */
  updateCanonicalUrl(url: string): void {
    this.setPageMeta({ canonical: url })
  }

  /**
   * Add alternate language link
   */
  addAlternateLanguage(url: string, locale: string, title?: string): void {
    const current = this.getCurrentPageMeta()
    const alternates = current?.alternate || []
    alternates.push({ url, locale, title })
    this.setPageMeta({ alternate: alternates })
  }

  /**
   * Add hreflang link
   */
  addHreflangLink(url: string, locale: string): void {
    const current = this.getCurrentPageMeta()
    const hrefLangs = current?.hrefLang || []
    hrefLangs.push({ url, locale })
    this.setPageMeta({ hrefLang: hrefLangs })
  }

  /**
   * Update Open Graph meta
   */
  updateOpenGraph(og: Partial<PageMeta['openGraph']>): void {
    const current = this.getCurrentPageMeta()
    this.setPageMeta({
      openGraph: { ...current?.openGraph, ...og }
    })
  }

  /**
   * Update Twitter Card meta
   */
  updateTwitterCard(twitter: Partial<PageMeta['twitterCard']>): void {
    const current = this.getCurrentPageMeta()
    this.setPageMeta({
      twitterCard: { ...current?.twitterCard, ...twitter }
    })
  }

  /**
   * Update JSON-LD structured data
   */
  updateJsonLd(jsonLd: Record<string, any>): void {
    const current = this.getCurrentPageMeta()
    this.setPageMeta({
      jsonLd: { ...current?.jsonLd, ...jsonLd }
    })
  }

  /**
   * Update robots meta
   */
  updateRobots(robots: string): void {
    this.setPageMeta({ robots })
  }

  /**
   * Update custom meta
   */
  updateCustomMeta(key: string, value: string): void {
    const current = this.getCurrentPageMeta()
    this.setPageMeta({
      custom: { ...current?.custom, [key]: value }
    })
  }

  /**
   * Generate sitemap links for meta
   */
  generateSitemapLinks(): string[] {
    const pages = [
      { path: '/', priority: 1.0, changeFreq: 'weekly' },
      { path: '/about', priority: 0.8, changeFreq: 'monthly' },
      { path: '/contact', priority: 0.8, changeFreq: 'monthly' },
      { path: '/features', priority: 0.9, changeFreq: 'weekly' },
      { path: '/pricing', priority: 0.9, changeFreq: 'monthly' }
    ]
    
    return pages.map(page => ({
      url: `${this.defaultMeta.url}${page.path}`,
      lastmod: new Date().toISOString(),
      changeFrequency: page.changeFreq,
      priority: page.priority
    }))
  }

  /**
   * Generate robots.txt content
   */
  generateRobotsContent(): string {
    return `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nDisallow: /private/\nSitemap: ${this.defaultMeta.url}/sitemap.xml`
  }

  /**
   * Destroy meta tag manager
   */
  destroy() {
    if (typeof document !== 'undefined') {
      const existingMeta = document.querySelectorAll('meta[data-dynamic-meta]')
      existingMeta.forEach((meta) => meta.remove())
      
      const existingJsonLd = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
      existingJsonLd.forEach((script) => script.remove())
    }
  }
}

/**
 * React Hook for enhanced meta tag management
 */
export function useEnhancedMetaTags(initialMeta: Partial<PageMeta> = {}) {
  const [metaManager] = React.useState(() => EnhancedMetaTagManager.getInstance())
  
  React.useEffect(() => {
    if (metaManager) {
      metaManager.setPageMeta(initialMeta)
    }
  }, [metaManager])
  
  return {
    updateMeta: metaManager?.setPageMeta.bind(metaManager),
    updateTitle: metaManager?.updatePageTitle.bind(metaManager),
    updateDescription: metaManager?.updatePageDescription.bind(metaManager),
    updateCanonicalUrl: metaManager?.updateCanonicalUrl.bind(metaManager),
    addAlternateLanguage: metaManager?.addAlternateLanguage.bind(metaManager),
    addHreflangLink: metaManager?.addHreflangLink.bind(metaManager),
    updateOpenGraph: metaManager?.updateOpenGraph.bind(metaManager),
    updateTwitterCard: metaManager?.updateTwitterCard.bind(metaManager),
    updateJsonLd: metaManager?.updateJsonLd.bind(metaManager),
    updateRobots: metaManager?.updateRobots.bind(metaManager),
    getCurrentMeta: metaManager?.getCurrentPageMeta.bind(metaManager),
    generateSitemapLinks: metaManager?.generateSitemapLinks.bind(metaManager),
    generateRobotsContent: metaManager?.generateRobotsContent.bind(metaManager)
  }
}