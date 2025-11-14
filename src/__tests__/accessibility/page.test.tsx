import { render, screen } from '@testing-library/react'
import { testAccessibility, testColorContrast, testHeadingStructure } from './setup'
import Home from '@/app/page'

// Mock the next/navigation and next/headers modules
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}))

jest.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers({ host: 'localhost:3000' })),
}))

// Mock the i18n modules
jest.mock('@/i18n/server', () => ({
  getLangFromCookies: () => Promise.resolve('en'),
}))

jest.mock('@/i18n/get-dictionary', () => ({
  getDictionary: () => Promise.resolve({
    meta: {
      siteName: 'Z.ai',
      tagline: 'AI-powered development with modern React stack'
    },
    hero: {
      title: 'Welcome to Z.ai',
      subtitle: 'AI-powered development with modern React stack',
      cta: 'Get Started'
    },
    trust: {
      title: 'Why Choose Us',
      items: ['Fast Delivery', 'Secure Platform', '24/7 Support']
    },
    steps: {
      title: 'How It Works',
      items: ['Create Order', 'Track Delivery', 'Receive Package']
    },
    footer: {
      rights: '© 2024 Z.ai. All rights reserved.'
    }
  }),
}))

describe('Page Accessibility', () => {
  it('should have no accessibility violations', async () => {
    const { container } = render(<Home />)
    
    await testAccessibility(container)
  })

  it('should have proper color contrast', async () => {
    const { container } = render(<Home />)
    
    const results = await testColorContrast(container)
    expect(results.violations).toHaveLength(0)
  })

  it('should have proper heading structure', async () => {
    const { container } = render(<Home />)
    
    const results = await testHeadingStructure(container)
    expect(results.violations).toHaveLength(0)
  })

  it('should have proper semantic landmarks', () => {
    render(<Home />)
    
    // Check for main landmark
    expect(screen.getByRole('main')).toBeInTheDocument()
    
    // Check for banner landmark
    expect(screen.getByRole('banner')).toBeInTheDocument()
    
    // Check for contentinfo landmark
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('should have proper heading hierarchy', () => {
    render(<Home />)
    
    // Check for h1
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toBeInTheDocument()
    
    // Check for h2 elements
    const h2s = screen.getAllByRole('heading', { level: 2 })
    expect(h2s.length).toBeGreaterThan(0)
  })

  it('should have accessible navigation links', () => {
    render(<Home />)
    
    // Check for skip link
    const skipLink = screen.getByText('Skip to main content')
    expect(skipLink).toBeInTheDocument()
    expect(skipLink).toHaveAttribute('href', '#main-content')
    
    // Check for language switch links
    const uzLink = screen.getByText('UZ')
    const ruLink = screen.getByText('RU')
    
    expect(uzLink).toBeInTheDocument()
    expect(uzLink).toHaveAttribute('lang', 'uz')
    expect(ruLink).toBeInTheDocument()
    expect(ruLink).toHaveAttribute('lang', 'ru')
  })

  it('should have accessible buttons and links', () => {
    render(<Home />)
    
    // Check for CTA button
    const ctaButton = screen.getByRole('link', { name: /get started/i })
    expect(ctaButton).toBeInTheDocument()
    expect(ctaButton).toHaveAttribute('href', '#order')
  })

  it('should have proper ARIA labels and descriptions', () => {
    render(<Home />)
    
    // Check for ARIA labels on interactive elements
    const languageLinks = screen.getAllByRole('link', { name: /switch to/i })
    languageLinks.forEach(link => {
      expect(link).toHaveAttribute('aria-label')
    })
  })

  it('should have accessible lists', () => {
    render(<Home />)
    
    // Check for trust items list
    const trustList = screen.getByRole('list')
    expect(trustList).toBeInTheDocument()
    
    const trustItems = screen.getAllByRole('listitem')
    expect(trustItems.length).toBeGreaterThan(0)
    
    // Check for steps list (ordered list)
    const stepsList = screen.getByRole('list')
    expect(stepsList).toBeInTheDocument()
  })

  it('should have proper focus management', () => {
    render(<Home />)
    
    // Check that focusable elements have proper focus indicators
    const focusableElements = screen.getAllByRole('link')
    focusableElements.forEach(element => {
      expect(element).toHaveClass('focus:outline-none')
    })
  })
})