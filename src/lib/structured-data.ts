/**
 * Structured Data (JSON-LD) for Rich Snippets
 * Provides comprehensive structured data generation for better SEO
 */

export interface StructuredDataConfig {
  /** Schema type */
  type: string
  /** Schema context */
  context: string
  /** Schema properties */
  properties: Record<string, any>
  /** Schema graph */
  graph?: Array<{
    type: string
    id: string
    properties: Record<string, any>
  }>
}

export interface BreadcrumbSchema {
  /** Breadcrumb list */
  itemListElement: Array<{
    type: string
    position: number
    name: string
    item: string
  }>
}

export interface ArticleSchema {
  /** Article headline */
  headline: string
  /** Article description */
  description: string
  /** Article author */
  author: string
  /** Article publisher */
  publisher: {
    type: string
    name: string
    logo?: {
      type: string
      url: string
    }
  }
  /** Article published time */
  datePublished: string
  /** Article modified time */
  dateModified?: string
  /** Article URL */
  url: string
  /** Article image */
  image?: string
  /** Article keywords */
  keywords?: string
  /** Article section */
  articleSection?: string
  /** Article tags */
  articleTag?: string[]
}

export interface OrganizationSchema {
  /** Organization name */
  name: string
  /** Organization description */
  description: string
  /** Organization URL */
  url: string
  /** Organization logo */
  logo?: string
  /** Organization contact point */
  contactPoint?: {
    type: string
    telephone?: string
    email?: string
    address?: {
      type: string
      streetAddress?: string
      addressLocality?: string
      addressRegion?: string
      postalCode?: string
      addressCountry?: string
    }
  }
  /** Organization same as */
  sameAs?: string[]
}

export interface ProductSchema {
  /** Product name */
  name: string
  /** Product description */
  description: string
  /** Product image */
  image: string
  /** Product price */
  price?: string
  /** Product currency */
  currency?: string
  /** Product availability */
  availability?: string
  /** Product brand */
  brand?: string
  /** Product SKU */
  sku?: string
  /** Product review */
  review?: {
    type: string
    rating: string
    author: string
    datePublished?: string
  }
  /** Product aggregate rating */
  aggregateRating?: {
    type: string
    ratingValue: number
    ratingCount: number
  }
}

export interface LocalBusinessSchema {
  /** Business name */
  name: string
  /** Business description */
  description: string
  /** Business image */
  image: string
  /** Business URL */
  url: string
  /** Business telephone */
  telephone?: string
  /** Business address */
  address: {
    type: string
    streetAddress?: string
    addressLocality?: string
    addressRegion?: string
    postalCode?: string
    addressCountry?: string
  }
  /** Business opening hours */
  openingHours?: string
  /** Business price range */
  priceRange?: string
  /** Business serves cuisine */
  servesCuisine?: string
  /** Business geo */
  geo?: {
    type: string
    latitude?: number
    longitude?: number
  }
  /** Business rating */
  rating?: {
    type: string
    ratingValue: number
    ratingCount: number
  }
}

export interface FAQSchema {
  /** FAQ page */
  mainEntity: {
    type: string
    name: string
  }
  /** FAQ items */
  about: {
    type: string
    itemListElement: Array<{
      type: string
      position: number
      name: string
      text: string
    }>
  }
}

export interface WebsiteSchema {
  /** Website name */
  name: string
  /** Website description */
  description: string
  /** Website URL */
  url: string
  /** Website logo */
  logo?: string
  /** Website same as */
  sameAs?: string
  /** Website potential action */
  potentialAction?: {
    type: string
    target: string
    queryInput?: string
  }
  /** Website publisher */
  publisher?: {
    type: string
    name: string
    url: string
    logo?: string
  }
}

/**
 * Structured Data Generator
 * Generates JSON-LD structured data for better SEO
 */
export class StructuredDataGenerator {
  private static instance: StructuredDataGenerator
  private config: Required<StructuredDataConfig>

  static getInstance(): StructuredDataGenerator {
    if (!StructuredDataGenerator.instance) {
      StructuredDataGenerator.instance = new StructuredDataGenerator()
    }
    return StructuredDataGenerator.instance
  }

  private constructor(config: StructuredDataConfig = {}) {
    this.config = {
      type: config.type || 'WebPage',
      context: config.context || 'https://schema.org',
      properties: config.properties || {},
      graph: config.graph || []
    }
  }

  /**
   * Generate breadcrumb schema
   */
  generateBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>): string {
    const schema: BreadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate article schema
   */
  generateArticleSchema(article: ArticleSchema): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.headline,
      description: article.description,
      author: article.author,
      publisher: article.publisher,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      url: article.url,
      image: article.image,
      keywords: article.keywords,
      articleSection: article.articleSection,
      articleTag: article.articleTag,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': article.url
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate organization schema
   */
  generateOrganizationSchema(organization: OrganizationSchema): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: organization.name,
      description: organization.description,
      url: organization.url,
      logo: organization.logo,
      contactPoint: organization.contactPoint,
      sameAs: organization.sameAs
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate product schema
   */
  generateProductSchema(product: ProductSchema): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: product.image,
      price: product.price,
      priceCurrency: product.currency,
      availability: product.availability,
      brand: product.brand,
      sku: product.sku,
      review: product.review,
      aggregateRating: product.aggregateRating
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate local business schema
   */
  generateLocalBusinessSchema(business: LocalBusinessSchema): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: business.name,
      description: business.description,
      image: business.image,
      url: business.url,
      telephone: business.telephone,
      address: business.address,
      openingHours: business.openingHours,
      priceRange: business.priceRange,
      servesCuisine: business.servesCuisine,
      geo: business.geo,
      aggregateRating: business.rating
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate FAQ schema
   */
  generateFAQSchema(faqs: Array<{ question: string; answer: string }>): string {
    const schema: FAQSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: {
        '@type': 'Question',
        name: 'Frequently Asked Questions'
      },
      about: {
        '@type': 'ItemList',
        itemListElement: faqs.map((faq, index) => ({
          '@type': 'Question',
          position: index + 1,
          name: faq.question,
          text: faq.answer
        }))
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate website schema
   */
  generateWebsiteSchema(website: WebsiteSchema): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: website.name,
      description: website.description,
      url: website.url,
      logo: website.logo,
      sameAs: website.sameAs,
      potentialAction: website.potentialAction,
      publisher: website.publisher
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate custom schema
   */
  generateCustomSchema(type: string, properties: Record<string, any>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': type,
      ...properties
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate schema graph
   */
  generateSchemaGraph(graph: Array<{ type: string; id: string; properties: Record<string, any> }>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@graph': graph.map(item => ({
        '@type': item.type,
        '@id': item.id,
        ...item.properties
      }))
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Add structured data to page
   */
  addStructuredDataToPage(schema: string): void {
    if (typeof window !== 'undefined') {
      // Remove existing structured data
      const existingScript = document.querySelector('script[type="application/ld+json"][data-structured-data]')
      if (existingScript) {
        existingScript.remove()
      }
      
      // Add new structured data
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-structured-data', 'true')
      script.textContent = schema
      document.head.appendChild(script)
    }
  }

  /**
   * Remove structured data from page
   */
  removeStructuredDataFromPage(): void {
    if (typeof window !== 'undefined') {
      const script = document.querySelector('script[type="application/ld+json"][data-structured-data]')
      if (script) {
        script.remove()
      }
    }
  }

  /**
   * Get all structured data from page
   */
  getStructuredDataFromPage(): string[] {
    if (typeof window !== 'undefined') {
      const scripts = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
      return Array.from(scripts).map(script => script.textContent || '')
    }
    
    return []
  }

  /**
   * Generate all structured data for page
   */
  generateAllStructuredData(pageData: {
    breadcrumbs?: Array<{ name: string; url: string }>
    article?: ArticleSchema
    organization?: OrganizationSchema
    product?: ProductSchema
    localBusiness?: LocalBusinessSchema
    faqs?: Array<{ question: string; answer: string }>
    website?: WebsiteSchema
    custom?: Array<{ type: string; properties: Record<string, any> }>
  }): string[] {
    const schemas: string[] = []
    
    if (pageData.breadcrumbs) {
      schemas.push(this.generateBreadcrumbSchema(pageData.breadcrumbs))
    }
    
    if (pageData.article) {
      schemas.push(this.generateArticleSchema(pageData.article))
    }
    
    if (pageData.organization) {
      schemas.push(this.generateOrganizationSchema(pageData.organization))
    }
    
    if (pageData.product) {
      schemas.push(this.generateProductSchema(pageData.product))
    }
    
    if (pageData.localBusiness) {
      schemas.push(this.generateLocalBusinessSchema(pageData.localBusiness))
    }
    
    if (pageData.faqs) {
      schemas.push(this.generateFAQSchema(pageData.faqs))
    }
    
    if (pageData.website) {
      schemas.push(this.generateWebsiteSchema(pageData.website))
    }
    
    if (pageData.custom) {
      pageData.custom.forEach(custom => {
        schemas.push(this.generateCustomSchema(custom.type, custom.properties))
      })
    }
    
    return schemas
  }

  /**
   * Add all structured data to page
   */
  addAllStructuredDataToPage(pageData: {
    breadcrumbs?: Array<{ name: string; url: string }>
    article?: ArticleSchema
    organization?: OrganizationSchema
    product?: ProductSchema
    localBusiness?: LocalBusinessSchema
    faqs?: Array<{ question: string; answer: string }>
    website?: WebsiteSchema
    custom?: Array<{ type: string; properties: Record<string, any> }>
  }): void {
    const schemas = this.generateAllStructuredData(pageData)
    
    schemas.forEach(schema => {
      this.addStructuredDataToPage(schema)
    })
  }

  /**
   * Remove all structured data from page
   */
  removeAllStructuredDataFromPage(): void {
    if (typeof window !== 'undefined') {
      const scripts = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
      scripts.forEach(script => {
        script.remove()
      })
    }
  }

  /**
   * Generate structured data for current page
   */
  generateStructuredDataForCurrentPage(): string[] {
    if (typeof window !== 'undefined') {
      const title = document.title
      const description = document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
      const url = window.location.href
      
      const pageData = {
        website: {
          name: title,
          description,
          url,
          potentialAction: {
            type: 'SearchAction',
            target: `${url}/search`,
            queryInput: 'search_term_string'
          }
        }
      }
      
      return this.generateAllStructuredData(pageData)
    }
    
    return []
  }

  /**
   * Add structured data to current page
   */
  addStructuredDataToCurrentPage(): void {
    const schemas = this.generateStructuredDataForCurrentPage()
    
    schemas.forEach(schema => {
      this.addStructuredDataToPage(schema)
    })
  }

  /**
   * Destroy structured data generator
   */
  destroy() {
    this.removeAllStructuredDataFromPage()
  }
}

/**
 * React Hook for structured data
 */
export function useStructuredData(pageData: {
  breadcrumbs?: Array<{ name: string; url: string }>
  article?: ArticleSchema
  organization?: OrganizationSchema
  product?: ProductSchema
  localBusiness?: LocalBusinessSchema
  faqs?: Array<{ question: string; answer: string }>
  website?: WebsiteSchema
  custom?: Array<{ type: string; properties: Record<string, any> }>
}) {
  const generator = React.useMemo(() => {
    return StructuredDataGenerator.getInstance()
  }, [])
  
  React.useEffect(() => {
    generator.addAllStructuredDataToPage(pageData)
    
    return () => {
      generator.removeAllStructuredDataFromPage()
    }
  }, [pageData])
  
  return {
    addStructuredDataToPage: generator.addStructuredDataToPage.bind(generator),
    removeStructuredDataFromPage: generator.removeStructuredDataFromPage.bind(generator),
    generateBreadcrumbSchema: generator.generateBreadcrumbSchema.bind(generator),
    generateArticleSchema: generator.generateArticleSchema.bind(generator),
    generateOrganizationSchema: generator.generateOrganizationSchema.bind(generator),
    generateProductSchema: generator.generateProductSchema.bind(generator),
    generateLocalBusinessSchema: generator.generateLocalBusinessSchema.bind(generator),
    generateFAQSchema: generator.generateFAQSchema.bind(generator),
    generateWebsiteSchema: generator.generateWebsiteSchema.bind(generator),
    generateCustomSchema: generator.generateCustomSchema.bind(generator),
    generateSchemaGraph: generator.generateSchemaGraph.bind(generator),
    generateAllStructuredData: generator.generateAllStructuredData.bind(generator),
    addAllStructuredDataToPage: generator.addAllStructuredDataToPage.bind(generator),
    removeAllStructuredDataFromPage: generator.removeAllStructuredDataFromPage.bind(generator),
    generateStructuredDataForCurrentPage: generator.generateStructuredDataForCurrentPage.bind(generator),
    addStructuredDataToCurrentPage: generator.addStructuredDataToCurrentPage.bind(generator)
  }
}

/**
 * Utility functions for structured data
 */
export const StructuredDataUtils = {
  /**
   * Create breadcrumb schema
   */
  createBreadcrumbSchema: (breadcrumbs: Array<{ name: string; url: string }>) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    }
  },

  /**
   * Create article schema
   */
  createArticleSchema: (article: ArticleSchema) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.headline,
      description: article.description,
      author: article.author,
      publisher: article.publisher,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      url: article.url,
      image: article.image,
      keywords: article.keywords,
      articleSection: article.articleSection,
      articleTag: article.articleTag,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': article.url
      }
    }
  },

  /**
   * Create organization schema
   */
  createOrganizationSchema: (organization: OrganizationSchema) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: organization.name,
      description: organization.description,
      url: organization.url,
      logo: organization.logo,
      contactPoint: organization.contactPoint,
      sameAs: organization.sameAs
    }
  },

  /**
   * Create product schema
   */
  createProductSchema: (product: ProductSchema) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: product.image,
      price: product.price,
      priceCurrency: product.currency,
      availability: product.availability,
      brand: product.brand,
      sku: product.sku,
      review: product.review,
      aggregateRating: product.aggregateRating
    }
  },

  /**
   * Create local business schema
   */
  createLocalBusinessSchema: (business: LocalBusinessSchema) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: business.name,
      description: business.description,
      image: business.image,
      url: business.url,
      telephone: business.telephone,
      address: business.address,
      openingHours: business.openingHours,
      priceRange: business.priceRange,
      servesCuisine: business.servesCuisine,
      geo: business.geo,
      aggregateRating: business.rating
    }
  },

  /**
   * Create FAQ schema
   */
  createFAQSchema: (faqs: Array<{ question: string; answer: string }>) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: {
        '@type': 'Question',
        name: 'Frequently Asked Questions'
      },
      about: {
        '@type': 'ItemList',
        itemListElement: faqs.map((faq, index) => ({
          '@type': 'Question',
          position: index + 1,
          name: faq.question,
          text: faq.answer
        }))
      }
    }
  },

  /**
   * Create website schema
   */
  createWebsiteSchema: (website: WebsiteSchema) => {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: website.name,
      description: website.description,
      url: website.url,
      logo: website.logo,
      sameAs: website.sameAs,
      potentialAction: website.potentialAction,
      publisher: website.publisher
    }
  },

  /**
   * Create custom schema
   */
  createCustomSchema: (type: string, properties: Record<string, any>) => {
    return {
      '@context': 'https://schema.org',
      '@type': type,
      ...properties
    }
  },

  /**
   * Create schema graph
   */
  createSchemaGraph: (graph: Array<{ type: string; id: string; properties: Record<string, any> }>) => {
    return {
      '@context': 'https://schema.org',
      '@graph': graph.map(item => ({
        '@type': item.type,
        '@id': item.id,
        ...item.properties
      }))
    }
  },

  /**
   * Validate structured data
   */
  validateStructuredData: (schema: string): boolean => {
    try {
      JSON.parse(schema)
      return true
    } catch (error) {
      console.error('[StructuredData] Invalid JSON-LD:', error)
      return false
    }
  },

  /**
   * Minify structured data
   */
  minifyStructuredData: (schema: string): string => {
    try {
      return JSON.stringify(JSON.parse(schema))
    } catch (error) {
      console.error('[StructuredData] Failed to minify JSON-LD:', error)
      return schema
    }
  },

  /**
   * Format structured data
   */
  formatStructuredData: (schema: string): string => {
    try {
      return JSON.stringify(JSON.parse(schema), null, 2)
    } catch (error) {
      console.error('[StructuredData] Failed to format JSON-LD:', error)
      return schema
    }
  }
}

/**
 * Enhanced Structured Data Generator with Rich Snippets Support
 */
export class EnhancedStructuredDataGenerator {
  private static instance: EnhancedStructuredDataGenerator
  private siteConfig: SiteConfig

  static getInstance(): EnhancedStructuredDataGenerator {
    if (!EnhancedStructuredDataGenerator.instance) {
      EnhancedStructuredDataGenerator.instance = new EnhancedStructuredDataGenerator()
    }
    return EnhancedStructuredDataGenerator.instance
  }

  private constructor() {
    this.siteConfig = {
      name: 'Z.ai',
      description: 'AI-powered courier and delivery management system',
      url: process.env.NEXT_PUBLIC_SITE_URL || 'https://z.ai',
      logo: '/logo.svg',
      social: {
        twitter: 'https://twitter.com/zai',
        linkedin: 'https://linkedin.com/company/zai',
        facebook: 'https://facebook.com/zai'
      },
      contact: {
        email: 'contact@z.ai',
        phone: '+1-555-123-4567',
        address: '123 Tech Street, San Francisco, CA 94105'
      }
    }
  }

  /**
   * Generate comprehensive organization schema
   */
  generateOrganizationSchema(): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: this.siteConfig.name,
      description: this.siteConfig.description,
      url: this.siteConfig.url,
      logo: this.siteConfig.logo,
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: this.siteConfig.contact.phone,
        email: this.siteConfig.contact.email,
        contactType: 'customer service',
        availableLanguage: ['English', 'Russian', 'Uzbek'],
        address: {
          '@type': 'PostalAddress',
          streetAddress: this.siteConfig.contact.address,
          addressLocality: 'San Francisco',
          addressRegion: 'CA',
          addressCountry: 'US',
          postalCode: '94105'
        }
      },
      sameAs: Object.values(this.siteConfig.social),
      foundingDate: '2023-01-01',
      employeeCount: '50-100',
      areaServed: 'Worldwide',
      slogan: 'AI-powered delivery management for the modern world',
      knowsAbout: ['Delivery Management', 'Logistics', 'Courier Services', 'AI Optimization'],
      serviceType: 'Software as a Service (SaaS)'
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate comprehensive website schema
   */
  generateWebsiteSchema(): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: this.siteConfig.name,
      description: this.siteConfig.description,
      url: this.siteConfig.url,
      logo: this.siteConfig.logo,
      alternateName: 'Z.ai Delivery Platform',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${this.siteConfig.url}/search`,
        'query-input': 'search_term_string',
        'query-input': 'required name'
      },
      publisher: {
        '@type': 'Organization',
        name: this.siteConfig.name,
        url: this.siteConfig.url,
        logo: this.siteConfig.logo
      },
      mainEntity: {
        '@type': 'WebPage',
        name: 'Delivery Management Platform',
        description: 'Comprehensive AI-powered courier and delivery management system',
        url: `${this.siteConfig.url}/features`
      },
      about: {
        '@type': 'WebPage',
        name: 'About Z.ai',
        description: 'Learn about our AI-powered delivery management platform',
        url: `${this.siteConfig.url}/about`
      },
      contactPage: {
        '@type': 'WebPage',
        name: 'Contact Z.ai',
        description: 'Get in touch with our delivery management team',
        url: `${this.siteConfig.url}/contact`
      },
      featureList: {
        '@type': 'WebPage',
        name: 'Features',
        description: 'Explore all features of our AI-powered delivery platform',
        url: `${this.siteConfig.url}/features`
      },
      blog: {
        '@type': 'WebPage',
        name: 'Blog',
        description: 'Latest news and updates about delivery management',
        url: `${this.siteConfig.url}/blog`
      },
      careers: {
        '@type': 'WebPage',
        name: 'Careers',
        description: 'Join our team and help revolutionize delivery management',
        url: `${this.siteConfig.url}/careers`
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate service schema for delivery management
   */
  generateServiceSchema(serviceName: string, description: string, category: string): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: serviceName,
      description: description,
      provider: {
        '@type': 'Organization',
        name: this.siteConfig.name,
        url: this.siteConfig.url,
        logo: this.siteConfig.logo
      },
      serviceType: 'https://schema.org/ServiceType',
      category: category,
      areaServed: 'Worldwide',
      hasOfferCatalog: true,
      availableChannel: ['Online', 'Mobile App', 'API'],
      hoursAvailable: '24/7',
      responseTime: 'Real-time',
      acceptsReservations: true,
      offers: {
        '@type': 'Offer',
        itemOffered: `${serviceName} Subscription`,
        description: `Professional ${serviceName.toLowerCase()} with AI optimization`,
        price: 'Contact for pricing',
        priceCurrency: 'USD',
        availabilityStarts: '2024-01-01',
        availabilityEnds: '2025-12-31'
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate FAQ schema
   */
  generateFAQSchema(faqs: Array<{ question: string; answer: string }>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: {
        '@type': 'Question',
        name: 'Frequently Asked Questions',
        description: 'Common questions about our delivery management platform',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Find answers to common questions about our services'
        }
      },
      hasPart: faqs.map((faq, index) => ({
        '@type': 'Question',
        position: index + 1,
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate local business schema for delivery services
   */
  generateLocalBusinessSchema(businessName: string, address: string, phone: string, geo: { lat: number; lng: number }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: businessName,
      description: `AI-powered ${businessName.toLowerCase()} delivery service`,
      image: this.siteConfig.logo,
      telephone: phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: address,
        addressLocality: 'San Francisco',
        addressRegion: 'CA',
        addressCountry: 'US',
        postalCode: '94105'
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: geo.lat,
        longitude: geo.lng
      },
      openingHours: 'Mo-Su 00:00-24:00',
      priceRange: '$$',
      servesCuisine: 'Delivery Management',
      areaServed: 'San Francisco Bay Area',
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '150+',
        bestRating: '5',
        worstRating: '4'
      },
      review: [
        {
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: 'John Doe'
          },
          reviewRating: '5',
          reviewBody: 'Excellent AI-powered delivery management platform!',
          datePublished: '2024-03-15'
        }
      ]
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate product schema for delivery-related products
   */
  generateProductSchema(product: {
    name: string
    description: string
    image: string
    price: string
    currency: string
    availability: string
    brand: string
    sku: string
    rating?: number
    reviewCount?: number
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: product.image,
      brand: product.brand,
      sku: product.sku,
      offers: {
        '@type': 'Offer',
        price: product.price,
        priceCurrency: product.currency,
        availability: product.availability,
        seller: {
          '@type': 'Organization',
          name: this.siteConfig.name,
          url: this.siteConfig.url
        }
      },
      aggregateRating: product.rating ? {
        '@type': 'AggregateRating',
        ratingValue: product.rating.toString(),
        reviewCount: product.reviewCount?.toString() || '0',
        bestRating: '5',
        worstRating: '1'
      } : undefined,
      review: product.reviewCount ? {
        '@type': 'Review',
        reviewRating: product.rating?.toString() || '4',
        author: {
          '@type': 'Person',
          name: 'Verified Customer'
        },
        reviewBody: 'Great product, highly recommended!',
        datePublished: '2024-01-15'
      } : undefined
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate breadcrumb schema
   */
  generateBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url
      }))
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate video schema for delivery tutorials
   */
  generateVideoSchema(video: {
    name: string
    description: string
    thumbnailUrl: string
    uploadDate: string
    duration: string
    contentUrl: string
  embedUrl: string
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: video.name,
      description: video.description,
      thumbnailUrl: video.thumbnailUrl,
      uploadDate: video.uploadDate,
      duration: video.duration,
      contentUrl: video.contentUrl,
      embedUrl: video.embedUrl,
      publisher: {
        '@type': 'Organization',
        name: this.siteConfig.name,
        url: this.siteConfig.url,
        logo: this.siteConfig.logo
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate event schema for delivery-related events
   */
  generateEventSchema(event: {
    name: string
    description: string
    startDate: string
    endDate: string
    location: string
    url: string
    offers?: string
  }): string {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: event.name,
      description: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduledStatus',
      location: {
        '@type': 'Place',
        name: event.location,
        address: event.location
      },
      url: event.url,
      offers: event.offers,
      organizer: {
        '@type': 'Organization',
        name: this.siteConfig.name,
        url: this.siteConfig.url
      }
    }
    
    return JSON.stringify(schema)
  }

  /**
   * Generate all structured data for a page
   */
  generateAllStructuredData(pageData: {
    organization?: boolean
    website?: boolean
    service?: { name: string; description: string; category: string }
    faq?: Array<{ question: string; answer: string }>
    localBusiness?: { name: string; address: string; phone: string; geo: { lat: number; lng: number } }
    product?: any
    breadcrumb?: Array<{ name: string; url: string }>
    video?: any
    event?: any
    custom?: Array<{ type: string; properties: Record<string, any> }>
  }): string[] {
    const schemas: string[] = []
    
    if (pageData.organization) {
      schemas.push(this.generateOrganizationSchema())
    }
    
    if (pageData.website) {
      schemas.push(this.generateWebsiteSchema())
    }
    
    if (pageData.service) {
      schemas.push(this.generateServiceSchema(
        pageData.service.name,
        pageData.service.description,
        pageData.service.category
      ))
    }
    
    if (pageData.faq) {
      schemas.push(this.generateFAQSchema(pageData.faq))
    }
    
    if (pageData.localBusiness) {
      schemas.push(this.generateLocalBusinessSchema(
        pageData.localBusiness.name,
        pageData.localBusiness.address,
        pageData.localBusiness.phone,
        pageData.localBusiness.geo
      ))
    }
    
    if (pageData.product) {
      schemas.push(this.generateProductSchema(pageData.product))
    }
    
    if (pageData.breadcrumb) {
      schemas.push(this.generateBreadcrumbSchema(pageData.breadcrumb))
    }
    
    if (pageData.video) {
      schemas.push(this.generateVideoSchema(pageData.video))
    }
    
    if (pageData.event) {
      schemas.push(this.generateEventSchema(pageData.event))
    }
    
    if (pageData.custom) {
      pageData.custom.forEach(customSchema => {
        schemas.push(JSON.stringify(customSchema))
      })
    }
    
    return schemas
  }

  /**
   * Add structured data to page
   */
  addStructuredDataToPage(schemas: string[]): void {
    if (typeof window === 'undefined') return
    
    // Remove existing structured data
    const existingScripts = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
    existingScripts.forEach(script => script.remove())
    
    // Add new structured data
    schemas.forEach((schema, index) => {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-structured-data', 'true')
      script.textContent = schema
      document.head.appendChild(script)
    })
  }

  /**
   * Remove structured data from page
   */
  removeStructuredDataFromPage(): void {
    if (typeof window === 'undefined') return
    
    const existingScripts = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
    existingScripts.forEach(script => script.remove())
  }

  /**
   * Update structured data dynamically
   */
  updateStructuredData(pageData: any): void {
    const schemas = this.generateAllStructuredData(pageData)
    this.addStructuredDataToPage(schemas)
  }

  /**
   * Get all structured data from current page
   */
  getCurrentStructuredData(): string[] {
    if (typeof window === 'undefined') return []
    
    const scripts = document.querySelectorAll('script[type="application/ld+json"][data-structured-data]')
    return Array.from(scripts).map(script => script.textContent || '')
  }

  /**
   * Validate structured data
   */
  validateStructuredData(schema: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = []
    
    try {
      const parsed = JSON.parse(schema)
      
      // Basic validation
      if (!parsed['@context']) {
        errors.push('Missing @context')
      }
      
      if (!parsed['@type']) {
        errors.push('Missing @type')
      }
      
      // Validate specific schema types
      if (parsed['@type'] === 'Organization') {
        if (!parsed.name) errors.push('Organization missing name')
        if (!parsed.url) errors.push('Organization missing url')
      }
      
      return {
        isValid: errors.length === 0,
        errors
      }
    } catch (error) {
      return {
        isValid: false,
        errors: [`Invalid JSON: ${error.message}`]
      }
    }
  }
}

/**
 * React Hook for enhanced structured data
 */
export function useEnhancedStructuredData(pageData: any) {
  const generator = React.useMemo(() => EnhancedStructuredDataGenerator.getInstance(), [])
  
  React.useEffect(() => {
    generator.updateStructuredData(pageData)
  }, [pageData])
  
  return {
    addStructuredData: generator.addStructuredDataToPage.bind(generator),
    removeStructuredData: generator.removeStructuredDataFromPage.bind(generator),
    getCurrentStructuredData: generator.getCurrentStructuredData.bind(generator),
    validateStructuredData: generator.validateStructuredData.bind(generator)
  }
}