import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { testAccessibility, testFormAccessibility, testAriaCompliance } from './setup'
import { FormInput } from '@/components/forms/FormInput'
import { Button } from '@/components/ui/button'

describe('Form Accessibility', () => {
  const user = userEvent.setup()

  describe('FormInput Component', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(
        <FormInput
          label="Test Input"
          id="test-input"
          name="test"
          required
        />
      )
      
      await testAccessibility(container)
    })

    it('should have proper form accessibility', async () => {
      const { container } = render(
        <FormInput
          label="Test Input"
          id="test-input"
          name="test"
          required
        />
      )
      
      const results = await testFormAccessibility(container)
      expect(results.violations).toHaveLength(0)
    })

    it('should have proper ARIA compliance', async () => {
      const { container } = render(
        <FormInput
          label="Test Input"
          id="test-input"
          name="test"
          required
          error={{ message: 'This field is required', type: 'required' }}
        />
      )
      
      const results = await testAriaCompliance(container)
      expect(results.violations).toHaveLength(0)
    })

    it('should have proper label association', () => {
      render(
        <FormInput
          label="Email Address"
          id="email"
          name="email"
          type="email"
          required
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Email Address' })
      expect(input).toBeInTheDocument()
      expect(input).toHaveAttribute('id', 'email')
      
      const label = screen.getByText('Email Address')
      expect(label).toHaveAttribute('for', 'email')
    })

    it('should have proper required field indication', () => {
      render(
        <FormInput
          label="Password"
          id="password"
          name="password"
          type="password"
          required
        />
      )
      
      const requiredIndicator = screen.getByText('*')
      expect(requiredIndicator).toBeInTheDocument()
      expect(requiredIndicator).toHaveClass('text-red-600')
    })

    it('should have proper error handling and announcement', () => {
      render(
        <FormInput
          label="Username"
          id="username"
          name="username"
          error={{ message: 'Username is required', type: 'required' }}
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Username' })
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAttribute('aria-describedby')
      
      const errorMessage = screen.getByText('Username is required')
      expect(errorMessage).toBeInTheDocument()
      
      const errorIcon = screen.getByRole('img') // AlertCircle icon
      expect(errorIcon).toBeInTheDocument()
    })

    it('should have proper password toggle accessibility', async () => {
      render(
        <FormInput
          label="Password"
          id="password"
          name="password"
          type="password"
          showPasswordToggle
        />
      )
      
      const toggleButton = screen.getByRole('button', { name: /show password/i })
      expect(toggleButton).toBeInTheDocument()
      expect(toggleButton).toHaveAttribute('aria-label')
      
      // Test toggle functionality
      await user.click(toggleButton)
      expect(toggleButton).toHaveAttribute('aria-label', /hide password/i)
    })

    it('should have proper validation feedback', async () => {
      let isValid = false
      const onValidationChange = jest.fn((valid) => {
        isValid = valid
      })
      
      render(
        <FormInput
          label="Email"
          id="email"
          name="email"
          type="email"
          onValidationChange={onValidationChange}
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Email' })
      
      // Test valid input
      await user.type(input, 'test@example.com')
      
      // Check for validation success indicator
      setTimeout(() => {
        const successIcon = screen.getByRole('img')
        expect(successIcon).toBeInTheDocument()
      }, 350) // Wait for debounce
    })

    it('should have proper character count for limited inputs', async () => {
      render(
        <FormInput
          label="Description"
          id="description"
          name="description"
          maxLength={50}
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Description' })
      await user.type(input, 'Test description')
      
      const characterCount = screen.getByText(/16\/50 characters/i)
      expect(characterCount).toBeInTheDocument()
    })

    it('should have proper disabled state handling', () => {
      render(
        <FormInput
          label="Disabled Field"
          id="disabled"
          name="disabled"
          disabled
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Disabled Field' })
      expect(input).toBeDisabled()
      expect(input).toHaveAttribute('aria-disabled', 'true')
    })

    it('should have proper loading state handling', () => {
      render(
        <FormInput
          label="Validating Field"
          id="validating"
          name="validating"
          validating
        />
      )
      
      const input = screen.getByRole('textbox', { name: 'Validating Field' })
      expect(input).toBeDisabled()
      expect(input).toHaveAttribute('aria-busy', 'true')
      
      const loadingIndicator = screen.getByText('(Validating...)')
      expect(loadingIndicator).toBeInTheDocument()
    })
  })

  describe('Button Component', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(
        <Button>Click me</Button>
      )
      
      await testAccessibility(container)
    })

    it('should have proper loading state accessibility', () => {
      render(
        <Button loading>Submit</Button>
      )
      
      const button = screen.getByRole('button', { name: /submit/i })
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveAttribute('aria-disabled', 'true')
      
      const loadingText = screen.getByText('Loading...')
      expect(loadingText).toBeInTheDocument()
      expect(loadingText).toHaveClass('sr-only')
    })

    it('should have proper disabled state accessibility', () => {
      render(
        <Button disabled>Disabled Button</Button>
      )
      
      const button = screen.getByRole('button', { name: 'Disabled Button' })
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })

    it('should have proper focus management', () => {
      render(
        <Button>Focusable Button</Button>
      )
      
      const button = screen.getByRole('button', { name: 'Focusable Button' })
      expect(button).toHaveFocus()
    })
  })

  describe('Form Integration', () => {
    it('should have proper form submission accessibility', async () => {
      const handleSubmit = jest.fn()
      
      render(
        <form onSubmit={handleSubmit}>
          <FormInput
            label="Name"
            id="name"
            name="name"
            required
          />
          <Button type="submit">Submit</Button>
        </form>
      )
      
      const submitButton = screen.getByRole('button', { name: 'Submit' })
      await user.click(submitButton)
      
      // Form should be accessible even with validation errors
      const form = screen.getByRole('form') || document.querySelector('form')
      if (form) {
        await testFormAccessibility(form)
      }
    })

    it('should have proper keyboard navigation', async () => {
      render(
        <form>
          <FormInput
            label="First Name"
            id="firstName"
            name="firstName"
          />
          <FormInput
            label="Last Name"
            id="lastName"
            name="lastName"
          />
          <Button>Submit</Button>
        </form>
      )
      
      // Test Tab navigation
      await user.tab()
      expect(screen.getByRole('textbox', { name: 'First Name' })).toHaveFocus()
      
      await user.tab()
      expect(screen.getByRole('textbox', { name: 'Last Name' })).toHaveFocus()
      
      await user.tab()
      expect(screen.getByRole('button', { name: 'Submit' })).toHaveFocus()
    })
  })
})