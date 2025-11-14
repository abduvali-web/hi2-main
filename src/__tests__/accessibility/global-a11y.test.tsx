import { render } from '@testing-library/react'
import { testAccessibility, testColorContrast, testKeyboardNavigation, testAriaCompliance } from './setup'

// Import all components to test
import { Button } from '@/components/ui/button'
import { FormInput } from '@/components/forms/FormInput'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs } from '@/components/ui/tabs'
import { Dialog } from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { Tooltip } from '@/components/ui/tooltip'
import { Popover } from '@/components/ui/popover'
import { Breadcrumb } from '@/components/ui/breadcrumb'
import { Pagination } from '@/components/ui/pagination'
import { Table } from '@/components/ui/table'

describe('Global Accessibility Tests', () => {
  describe('UI Components', () => {
    test('Button component accessibility', async () => {
      const { container } = render(
        <div>
          <Button>Default Button</Button>
          <Button variant="destructive">Destructive Button</Button>
          <Button variant="outline">Outline Button</Button>
          <Button variant="secondary">Secondary Button</Button>
          <Button variant="ghost">Ghost Button</Button>
          <Button variant="link">Link Button</Button>
          <Button size="sm">Small Button</Button>
          <Button size="lg">Large Button</Button>
          <Button loading>Loading Button</Button>
          <Button disabled>Disabled Button</Button>
        </div>
      )
      
      const comprehensiveResults = await testComprehensiveAccessibility(container)
      
      // Test individual accessibility aspects
      await testAccessibility(container)
      await testColorContrast(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
      
      // Test comprehensive accessibility
      expect(comprehensiveResults.isCompliant).toBe(true)
      expect(comprehensiveResults.allViolations).toHaveLength(0)
      
      // Log specific violations for debugging
      if (comprehensiveResults.allViolations.length > 0) {
        console.log('Accessibility violations found:', comprehensiveResults.allViolations)
      }
    })

    test('FormInput component accessibility', async () => {
      const { container } = render(
        <div>
          <FormInput label="Text Input" id="text" name="text" />
          <FormInput label="Email Input" id="email" name="email" type="email" required />
          <FormInput label="Password Input" id="password" name="password" type="password" showPasswordToggle />
          <FormInput label="Disabled Input" id="disabled" name="disabled" disabled />
          <FormInput label="Error Input" id="error" name="error" error={{ message: 'Error message', type: 'required' }} />
          <FormInput label="Validating Input" id="validating" name="validating" validating />
          <FormInput label="With Helper" id="helper" name="helper" helperText="Helper text" />
        </div>
      )
      
      await testAccessibility(container)
      await testColorContrast(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Alert component accessibility', async () => {
      const { container } = render(
        <div>
          <Alert>Default alert message</Alert>
          <Alert variant="destructive">Destructive alert message</Alert>
        </div>
      )
      
      await testAccessibility(container)
      await testColorContrast(container)
      await testAriaCompliance(container)
    })

    test('Card component accessibility', async () => {
      const { container } = render(
        <Card>
          <div className="p-4">
            <h3 className="font-semibold">Card Title</h3>
            <p>Card content goes here</p>
          </div>
        </Card>
      )
      
      await testAccessibility(container)
      await testColorContrast(container)
    })

    test('Badge component accessibility', async () => {
      const { container } = render(
        <div>
          <Badge>Default Badge</Badge>
          <Badge variant="secondary">Secondary Badge</Badge>
          <Badge variant="destructive">Destructive Badge</Badge>
          <Badge variant="outline">Outline Badge</Badge>
        </div>
      )
      
      await testAccessibility(container)
      await testColorContrast(container)
    })

    test('Tabs component accessibility', async () => {
      const { container } = render(
        <Tabs defaultValue="tab1">
          <Tabs.List>
            <Tabs.Trigger value="tab1">Tab 1</Tabs.Trigger>
            <Tabs.Trigger value="tab2">Tab 2</Tabs.Trigger>
            <Tabs.Trigger value="tab3">Tab 3</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="tab1">Content 1</Tabs.Content>
          <Tabs.Content value="tab2">Content 2</Tabs.Content>
          <Tabs.Content value="tab3">Content 3</Tabs.Content>
        </Tabs>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Dialog component accessibility', async () => {
      const { container } = render(
        <Dialog open>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Dialog Title</Dialog.Title>
              <Dialog.Description>Dialog description</Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <Button>Cancel</Button>
              <Button>Confirm</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Select component accessibility', async () => {
      const { container } = render(
        <Select>
          <Select.Trigger>
            <Select.Value placeholder="Select an option" />
          </Select.Trigger>
          <Select.Content>
            <Select.Item value="option1">Option 1</Select.Item>
            <Select.Item value="option2">Option 2</Select.Item>
            <Select.Item value="option3">Option 3</Select.Item>
          </Select.Content>
        </Select>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Checkbox component accessibility', async () => {
      const { container } = render(
        <div>
          <Checkbox id="check1">Default checkbox</Checkbox>
          <Checkbox id="check2" disabled>Disabled checkbox</Checkbox>
          <Checkbox id="check3" checked>Checked checkbox</Checkbox>
        </div>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('RadioGroup component accessibility', async () => {
      const { container } = render(
        <RadioGroup defaultValue="option1">
          <div className="flex items-center space-x-2">
            <RadioGroup.Item value="option1" id="option1" />
            <label htmlFor="option1">Option 1</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroup.Item value="option2" id="option2" />
            <label htmlFor="option2">Option 2</label>
          </div>
        </RadioGroup>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Switch component accessibility', async () => {
      const { container } = render(
        <div>
          <Switch id="switch1">Default switch</Switch>
          <Switch id="switch2" disabled>Disabled switch</Switch>
          <Switch id="switch3" checked>Checked switch</Switch>
        </div>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Progress component accessibility', async () => {
      const { container } = render(
        <Progress value={75} max={100} />
      )
      
      await testAccessibility(container)
      await testAriaCompliance(container)
    })

    test('Slider component accessibility', async () => {
      const { container } = render(
        <Slider defaultValue={[50]} max={100} step={1} />
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Tooltip component accessibility', async () => {
      const { container } = render(
        <Tooltip>
          <Tooltip.Trigger>Hover me</Tooltip.Trigger>
          <Tooltip.Content>Tooltip content</Tooltip.Content>
        </Tooltip>
      )
      
      await testAccessibility(container)
      await testAriaCompliance(container)
    })

    test('Popover component accessibility', async () => {
      const { container } = render(
        <Popover open>
          <Popover.Trigger>Open Popover</Popover.Trigger>
          <Popover.Content>Popover content</Popover.Content>
        </Popover>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Breadcrumb component accessibility', async () => {
      const { container } = render(
        <Breadcrumb>
          <Breadcrumb.List>
            <Breadcrumb.Item>
              <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
            </Breadcrumb.Item>
            <Breadcrumb.Separator />
            <Breadcrumb.Item>
              <Breadcrumb.Link href="/products">Products</Breadcrumb.Link>
            </Breadcrumb.Item>
            <Breadcrumb.Separator />
            <Breadcrumb.Item current>Current Page</Breadcrumb.Item>
          </Breadcrumb.List>
        </Breadcrumb>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Pagination component accessibility', async () => {
      const { container } = render(
        <Pagination>
          <Pagination.Content>
            <Pagination.Item>
              <Pagination.Previous href="#">Previous</Pagination.Previous>
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Link href="#">1</Pagination.Link>
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Link href="#" isActive>2</Pagination.Link>
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Link href="#">3</Pagination.Link>
            </Pagination.Item>
            <Pagination.Item>
              <Pagination.Next href="#">Next</Pagination.Next>
            </Pagination.Item>
          </Pagination.Content>
        </Pagination>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Table component accessibility', async () => {
      const { container } = render(
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.Head>Name</Table.Head>
              <Table.Head>Email</Table.Head>
              <Table.Head>Role</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>John Doe</Table.Cell>
              <Table.Cell>john@example.com</Table.Cell>
              <Table.Cell>Admin</Table.Cell>
            </Table.Row>
            <Table.Row>
              <Table.Cell>Jane Smith</Table.Cell>
              <Table.Cell>jane@example.com</Table.Cell>
              <Table.Cell>User</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })
  })

  describe('Component Combinations', () => {
    test('Form with multiple inputs accessibility', async () => {
      const { container } = render(
        <form>
          <FormInput label="Name" id="name" name="name" required />
          <FormInput label="Email" id="email" name="email" type="email" required />
          <FormInput label="Message" id="message" name="message" />
          <div className="flex gap-2">
            <Button type="submit">Submit</Button>
            <Button type="button" variant="outline">Cancel</Button>
          </div>
        </form>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })

    test('Complex layout with cards and buttons accessibility', async () => {
      const { container } = render(
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <div className="p-4">
              <h3 className="font-semibold mb-2">Card 1</h3>
              <p className="text-sm text-muted-foreground mb-4">Description for card 1</p>
              <Button size="sm">Action 1</Button>
            </div>
          </Card>
          <Card>
            <div className="p-4">
              <h3 className="font-semibold mb-2">Card 2</h3>
              <p className="text-sm text-muted-foreground mb-4">Description for card 2</p>
              <Button size="sm">Action 2</Button>
            </div>
          </Card>
          <Card>
            <div className="p-4">
              <h3 className="font-semibold mb-2">Card 3</h3>
              <p className="text-sm text-muted-foreground mb-4">Description for card 3</p>
              <Button size="sm">Action 3</Button>
            </div>
          </Card>
        </div>
      )
      
      await testAccessibility(container)
      await testKeyboardNavigation(container)
      await testAriaCompliance(container)
    })
  })
})