/**
 * Color Contrast Compliance System
 * Ensures all components meet WCAG 2.1 AA color contrast standards
 */

export interface ColorContrastRatio {
  /** Contrast ratio between foreground and background */
  ratio: number
  /** WCAG AA compliance for normal text */
  wcagAA: boolean
  /** WCAG AA compliance for large text */
  wcagAALarge: boolean
  /** WCAG AAA compliance for normal text */
  wcagAAA: boolean
  /** WCAG AAA compliance for large text */
  wcagAAALarge: boolean
}

export interface ColorInfo {
  /** Hex color value */
  hex: string
  /** RGB color values */
  rgb: { r: number; g: number; b: number }
  /** Relative luminance */
  luminance: number
}

/**
 * Color Contrast Calculator
 * Calculates contrast ratios and WCAG compliance
 */
export class ColorContrastCalculator {
  /**
   * Convert hex color to RGB
   */
  static hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 }
  }

  /**
   * Convert RGB to relative luminance
   */
  static rgbToLuminance(r: number, g: number, b: number): number {
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
  }

  /**
   * Calculate contrast ratio between two colors
   */
  static getContrastRatio(color1: ColorInfo, color2: ColorInfo): number {
    const l1 = color1.luminance
    const l2 = color2.luminance
    const lighter = Math.max(l1, l2)
    const darker = Math.min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)
  }

  /**
   * Get comprehensive color information
   */
  static getColorInfo(color: string): ColorInfo {
    const rgb = this.hexToRgb(color)
    const luminance = this.rgbToLuminance(rgb.r, rgb.g, rgb.b)
    
    return {
      hex: color,
      rgb,
      luminance
    }
  }

  /**
   * Calculate WCAG compliance for color pair
   */
  static getWCAGCompliance(foreground: string, background: string): ColorContrastRatio {
    const fgColor = this.getColorInfo(foreground)
    const bgColor = this.getColorInfo(background)
    const ratio = this.getContrastRatio(fgColor, bgColor)
    
    return {
      ratio,
      wcagAA: ratio >= 4.5,
      wcagAALarge: ratio >= 3.0,
      wcagAAA: ratio >= 7.0,
      wcagAAALarge: ratio >= 4.5
    }
  }

  /**
   * Suggest improved color combinations
   */
  static suggestImprovedColors(
    foreground: string,
    background: string,
    targetRatio: number = 4.5
  ): { improvedForeground: string[]; improvedBackground: string[] } {
    const fgColor = this.getColorInfo(foreground)
    const bgColor = this.getColorInfo(background)
    
    const improvedForeground: string[] = []
    const improvedBackground: string[] = []
    
    // Generate lighter/darker variations
    const variations = [
      { r: Math.min(255, fgColor.rgb.r + 30), g: Math.min(255, fgColor.rgb.g + 30), b: Math.min(255, fgColor.rgb.b + 30) },
      { r: Math.max(0, fgColor.rgb.r - 30), g: Math.max(0, fgColor.rgb.g - 30), b: Math.max(0, fgColor.rgb.b - 30) },
      { r: Math.min(255, bgColor.rgb.r + 30), g: Math.min(255, bgColor.rgb.g + 30), b: Math.min(255, bgColor.rgb.b + 30) },
      { r: Math.max(0, bgColor.rgb.r - 30), g: Math.max(0, bgColor.rgb.g - 30), b: Math.max(0, bgColor.rgb.b - 30) }
    ]
    
    variations.forEach(variation => {
      const hex = this.rgbToHex(variation.r, variation.g, variation.b)
      const compliance = this.getWCAGCompliance(foreground, hex)
      
      if (compliance.wcagAA) {
        improvedForeground.push(hex)
      }
      
      const bgCompliance = this.getWCAGCompliance(hex, background)
      if (bgCompliance.wcagAA) {
        improvedBackground.push(hex)
      }
    })
    
    return {
      improvedForeground: [...new Set(improvedForeground)],
      improvedBackground: [...new Set(improvedBackground)]
    }
  }

  /**
   * Convert RGB to hex
   */
  static rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16)
      return hex.length === 1 ? '0' + hex : hex
    }).join('')
  }

  /**
   * Validate color value
   */
  static isValidColor(color: string): boolean {
    const style = new Option().style
    style.color = color
    return style.color !== ''
  }

  /**
   * Get text size classification
   */
  static getTextSizeClassification(fontSize: number, fontWeight: string = 'normal'): 'normal' | 'large' {
    const isBold = fontWeight === 'bold' || fontWeight === '700' || fontWeight === '600'
    const size = fontSize >= 18 || (fontSize >= 14 && isBold)
    return size ? 'large' : 'normal'
  }
}

/**
 * Color Contrast Validator
 * Validates color combinations against WCAG standards
 */
export class ColorContrastValidator {
  private static instance: ColorContrastValidator
  private contrastCache: Map<string, ColorContrastRatio> = new Map()

  static getInstance(): ColorContrastValidator {
    if (!ColorContrastValidator.instance) {
      ColorContrastValidator.instance = new ColorContrastValidator()
    }
    return ColorContrastValidator.instance
  }

  /**
   * Validate color combination
   */
  validate(foreground: string, background: string, fontSize: number = 16, fontWeight: string = 'normal'): {
    isValid: boolean
    ratio: number
    wcagLevel: 'AA' | 'AAA' | 'FAIL'
    textSize: 'normal' | 'large'
    suggestions: { foreground: string[]; background: string[] }
    errors: string[]
  } {
    const cacheKey = `${foreground}-${background}-${fontSize}-${fontWeight}`
    
    if (this.contrastCache.has(cacheKey)) {
      const cached = this.contrastCache.get(cacheKey)!
      return {
        ...cached,
        isValid: cached.wcagAA || cached.wcagAALarge
      }
    }

    const calculator = new ColorContrastCalculator()
    const compliance = calculator.getWCAGCompliance(foreground, background)
    const textSize = calculator.getTextSizeClassification(fontSize, fontWeight)
    
    const isValid = textSize === 'large' ? compliance.wcagAALarge : compliance.wcagAA
    const wcagLevel = isValid ? (compliance.wcagAAA || compliance.wcagAAALarge) ? 'AAA' : 'AA' : 'FAIL'
    
    const suggestions = calculator.suggestImprovedColors(foreground, background)
    const errors: string[] = []
    
    if (!isValid) {
      const requiredRatio = textSize === 'large' ? 3.0 : 4.5
      errors.push(`Contrast ratio ${compliance.ratio.toFixed(2)}:1 is below WCAG ${wcagLevel} requirement of ${requiredRatio}:1`)
    }

    const result = {
      isValid,
      ratio: compliance.ratio,
      wcagLevel,
      textSize,
      suggestions,
      errors
    }

    this.contrastCache.set(cacheKey, compliance)
    return result
  }

  /**
   * Validate CSS color values
   */
  validateCSSColors(cssText: string): {
    validColors: string[]
    invalidColors: string[]
    contrastIssues: Array<{ foreground: string; background: string; ratio: number }>
  } {
    const colorRegex = /color:\s*([^;]+);?/gi
    const matches = cssText.match(colorRegex) || []
    
    const validColors: string[] = []
    const invalidColors: string[] = []
    const contrastIssues: Array<{ foreground: string; background: string; ratio: number }> = []
    
    matches.forEach(match => {
      const colorDeclaration = match[1]
      const colors = colorDeclaration.split(/\s+/)
      
      if (colors.length >= 2) {
        const [foreground, background] = colors
        const calculator = new ColorContrastCalculator()
        
        if (calculator.isValidColor(foreground) && calculator.isValidColor(background)) {
          const compliance = calculator.getWCAGCompliance(foreground, background)
          validColors.push(match[0])
          
          if (!compliance.wcagAA) {
            contrastIssues.push({
              foreground,
              background,
              ratio: compliance.ratio
            })
          }
        } else {
          invalidColors.push(match[0])
        }
      } else {
        invalidColors.push(match[0])
      }
    })
    
    return {
      validColors,
      invalidColors,
      contrastIssues
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.contrastCache.clear()
  }
}

/**
 * React Hook for color contrast validation
 */
export function useColorContrast(
  foreground: string,
  background: string,
  fontSize: number = 16,
  fontWeight: string = 'normal'
) {
  const validator = React.useMemo(() => ColorContrastValidator.getInstance(), [])
  
  return React.useMemo(() => {
    return validator.validate(foreground, background, fontSize, fontWeight)
  }, [validator, foreground, background, fontSize, fontWeight])
}

/**
 * Utility functions for color contrast
 */
export const ColorContrastUtils = {
  /**
   * Check if color combination meets WCAG AA
   */
  meetsWCAGAA(foreground: string, background: string, fontSize: number = 16, fontWeight: string = 'normal'): boolean {
    const calculator = new ColorContrastCalculator()
    const compliance = calculator.getWCAGCompliance(foreground, background)
    const textSize = calculator.getTextSizeClassification(fontSize, fontWeight)
    
    return textSize === 'large' ? compliance.wcagAALarge : compliance.wcagAA
  },

  /**
   * Check if color combination meets WCAG AAA
   */
  meetsWCAGAAA(foreground: string, background: string, fontSize: number = 16, fontWeight: string = 'normal'): boolean {
    const calculator = new ColorContrastCalculator()
    const compliance = calculator.getWCAGCompliance(foreground, background)
    const textSize = calculator.getTextSizeClassification(fontSize, fontWeight)
    
    return textSize === 'large' ? compliance.wcagAAALarge : compliance.wcagAAA
  },

  /**
   * Get contrast ratio
   */
  getContrastRatio(foreground: string, background: string): number {
    const calculator = new ColorContrastCalculator()
    const compliance = calculator.getWCAGCompliance(foreground, background)
    return compliance.ratio
  },

  /**
   * Generate accessible color palette
   */
  generateAccessiblePalette(baseColor: string): {
    primary: string
    secondary: string
    accent: string
    background: string
    text: string
    textMuted: string
  } {
    const calculator = new ColorContrastCalculator()
    const base = calculator.getColorInfo(baseColor)
    
    // Generate complementary colors with proper contrast
    const background = '#ffffff'
    const text = baseColor
    const secondary = calculator.suggestImprovedColors(text, background).improvedForeground[0] || text
    const accent = calculator.suggestImprovedColors('#0066cc', background).improvedForeground[0] || '#0066cc'
    
    return {
      primary: baseColor,
      secondary,
      accent,
      background,
      text,
      textMuted: calculator.suggestImprovedColors('#6b7280', background).improvedForeground[0] || '#6b7280'
    }
  },

  /**
   * Validate theme colors
   */
  validateTheme(theme: Record<string, string>): {
    isValid: boolean
    issues: Array<{ property: string; issue: string; ratio?: number }>
    suggestions: string[]
  } {
    const validator = ColorContrastValidator.getInstance()
    const issues: Array<{ property: string; issue: string; ratio?: number }> = []
    const suggestions: string[] = []
    
    // Check common color combinations
    const checks = [
      { property: 'primary', foreground: theme.primary || '#000000', background: theme.background || '#ffffff' },
      { property: 'secondary', foreground: theme.secondary || '#666666', background: theme.background || '#ffffff' },
      { property: 'accent', foreground: theme.accent || '#0066cc', background: theme.background || '#ffffff' },
      { property: 'muted', foreground: theme.muted || '#6b7280', background: theme.background || '#ffffff' },
      { property: 'card', foreground: theme.card || '#ffffff', background: theme.background || '#ffffff' },
      { property: 'border', foreground: theme.border || '#e5e7eb', background: theme.background || '#ffffff' }
    ]
    
    checks.forEach(check => {
      const validation = validator.validate(check.foreground, check.background)
      if (!validation.isValid) {
        issues.push({
          property: check.property,
          issue: `Poor contrast (${validation.ratio.toFixed(2)}:1)`,
          ratio: validation.ratio
        })
        
        if (validation.suggestions.foreground.length > 0) {
          suggestions.push(`Consider using ${validation.suggestions.foreground[0]} for ${check.property} text`)
        }
      }
    })
    
    return {
      isValid: issues.length === 0,
      issues,
      suggestions
    }
  }
}