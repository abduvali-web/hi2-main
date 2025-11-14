/**
 * Tests for API Response Handler
 */

import { ApiResponseHandler } from '../api-response'

describe('ApiResponseHandler', () => {
  describe('success()', () => {
    it('should return success response with data', async () => {
      const data = { id: 1, name: 'Test' }
      const response = ApiResponseHandler.success(data)
      const json = await response.json()

      expect(json.success).toBe(true)
      expect(json.data).toEqual(data)
      expect(response.status).toBe(200)
    })

    it('should return created response with status 201', async () => {
      const data = { id: 1, name: 'Test' }
      const response = ApiResponseHandler.created(data)
      const json = await response.json()

      expect(json.success).toBe(true)
      expect(json.data).toEqual(data)
      expect(response.status).toBe(201)
    })
  })

  describe('error()', () => {
    it('should return error response with code and message', async () => {
      const response = ApiResponseHandler.error(
        'TEST_ERROR',
        'Test error message',
        400
      )
      const json = await response.json()

      expect(json.success).toBe(false)
      expect(json.error.code).toBe('TEST_ERROR')
      expect(json.error.message).toBe('Test error message')
      expect(response.status).toBe(400)
    })

    it('should include details in error response', async () => {
      const details = { field: 'email', issue: 'Invalid' }
      const response = ApiResponseHandler.error(
        'VALIDATION_ERROR',
        'Validation failed',
        422,
        details
      )
      const json = await response.json()

      expect(json.error.details).toEqual(details)
    })
  })

  describe('specific error methods', () => {
    it('unauthorized() should return 401 status', async () => {
      const response = ApiResponseHandler.unauthorized()
      expect(response.status).toBe(401)
    })

    it('forbidden() should return 403 status', async () => {
      const response = ApiResponseHandler.forbidden()
      expect(response.status).toBe(403)
    })

    it('notFound() should return 404 status', async () => {
      const response = ApiResponseHandler.notFound()
      expect(response.status).toBe(404)
    })

    it('validation() should return 422 status', async () => {
      const response = ApiResponseHandler.validation('Invalid input')
      expect(response.status).toBe(422)
    })

    it('serverError() should return 500 status', async () => {
      const response = ApiResponseHandler.serverError()
      expect(response.status).toBe(500)
    })
  })

  describe('handleException()', () => {
    it('should handle Error objects', async () => {
      const error = new Error('Something went wrong')
      const response = ApiResponseHandler.handleException(error, {
        resource: 'user',
        action: 'create',
      })

      expect(response.status).toBe(500)
    })

    it('should handle unknown errors', async () => {
      const response = ApiResponseHandler.handleException('Unknown error', {
        resource: 'user',
        action: 'create',
      })

      expect(response.status).toBe(500)
    })
  })

  describe('response meta', () => {
    it('should include timestamp in response', async () => {
      const response = ApiResponseHandler.success({ test: 'data' })
      const json = await response.json()

      expect(json.meta).toBeDefined()
      expect(json.meta.timestamp).toBeDefined()
      expect(new Date(json.meta.timestamp).getTime()).toBeGreaterThan(0)
    })
  })
})
