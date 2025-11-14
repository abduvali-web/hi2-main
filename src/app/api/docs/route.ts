/**
 * Interactive API documentation explorer
 */

import { NextRequest, NextResponse } from 'next/server'
import { exportOpenAPIJSON } from '@/lib/openapi-generator'
import { securityMiddleware } from '@/lib/enhanced-security-headers'

export async function GET(request: NextRequest) {
  try {
    // Apply security headers
    const response = NextResponse.next()
    securityMiddleware()(request)
    
    // Generate OpenAPI specification
    const openApiSpec = exportOpenAPIJSON()
    
    // Create HTML documentation page
    const html = createSwaggerUI(openApiSpec)
    
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
      },
    })
  } catch (error) {
    console.error('Error generating API documentation:', error)
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: {
          code: 'DOCUMENTATION_ERROR',
          message: 'Failed to generate API documentation',
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

/**
 * Create Swagger UI HTML
 */
function createSwaggerUI(spec: any): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Delivery Management System API Documentation</title>
    <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css">
    <style>
        body {
            margin: 0;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background-color: #f5f5f5;
        }
        .swagger-ui {
            max-width: 1200px;
            margin: 0 auto;
        }
        .custom-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            text-align: center;
            margin-bottom: 30px;
            border-radius: 8px;
        }
        .custom-header h1 {
            margin: 0;
            font-size: 2.5rem;
            font-weight: 700;
        }
        .custom-header p {
            margin: 10px 0 0 0;
            opacity: 0.9;
            font-size: 1.1rem;
        }
        .info-section {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .endpoint-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .endpoint-card {
            background: white;
            border: 1px solid #e1e5e9;
            border-radius: 8px;
            padding: 20px;
            transition: all 0.3s ease;
        }
        .endpoint-card:hover {
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            transform: translateY(-2px);
        }
        .method-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8rem;
            font-weight: 600;
            text-transform: uppercase;
            margin-bottom: 8px;
        }
        .method-get { background: #28a745; color: white; }
        .method-post { background: #007bff; color: white; }
        .method-put { background: #ffc107; color: #212529; }
        .method-delete { background: #dc3545; color: white; }
        .method-patch { background: #6f42c1; color: white; }
        .endpoint-path {
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            background: #f8f9fa;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 0.9rem;
            margin-bottom: 12px;
            word-break: break-all;
        }
        .auth-required {
            background: #fff3cd;
            color: #856404;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8rem;
            display: inline-block;
        }
        @media (max-width: 768px) {
            .endpoint-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="custom-header">
        <h1>🚚 Delivery Management System API</h1>
        <p>Interactive API documentation and testing interface</p>
    </div>

    <div class="info-section">
        <h2>📋 API Information</h2>
        <p><strong>Version:</strong> ${spec.info.version}</p>
        <p><strong>Description:</strong> ${spec.info.description}</p>
        <p><strong>Base URL:</strong> ${spec.servers[0]?.url || 'Not configured'}</p>
        <p><strong>Authentication:</strong> Bearer Token (JWT)</p>
    </div>

    <div class="info-section">
        <h2>🔐 Authentication</h2>
        <p>To authenticate with the API, include a JWT bearer token in the Authorization header:</p>
        <pre><code>Authorization: Bearer <your-jwt-token></code></pre>
        <p>Use the <a href="#auth-login">/api/auth/login</a> endpoint to obtain a token.</p>
    </div>

    <div class="info-section">
        <h2>📚 Quick Start</h2>
        <ol>
            <li>Get an access token from the <a href="#auth-login">Login</a> endpoint</li>
            <li>Include the token in the Authorization header: <code>Authorization: Bearer <token></code></li>
            <li>Make API requests to any endpoint</li>
            <li>Check the response format and status codes</li>
        </ol>
    </div>

    <div class="endpoint-grid">
        ${generateEndpointCards(spec)}
    </div>

    <div id="swagger-ui"></div>

    <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
    <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-standalone-preset.js"></script>
    <script>
        window.onload = function() {
            const spec = ${JSON.stringify(spec, null, 2)};
            
            SwaggerUIBundle({
                url: '/api/docs/openapi.json',
                dom_id: '#swagger-ui',
                presets: [
                    SwaggerUIStandalonePreset
                ],
                layout: "StandaloneLayout",
                deepLinking: true,
                showExtensions: true,
                showCommonExtensions: true,
                docExpansion: "list",
                defaultModelsExpandDepth: 2,
                defaultModelExpandDepth: 2,
                displayRequestDuration: true,
                filter: true,
                supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
                onComplete: function() {
                    console.log("Swagger UI loaded");
                },
                requestInterceptor: function(request) {
                    // Add authentication header if token is available
                    const token = localStorage.getItem('api_token');
                    if (token) {
                        request.headers.Authorization = 'Bearer ' + token;
                    }
                    return request;
                },
                responseInterceptor: function(response) {
                    // Log responses for debugging
                    console.log('API Response:', response);
                    return response;
                }
            });
        };
    </script>
</body>
</html>
  `
}

/**
 * Generate endpoint cards for quick overview
 */
function generateEndpointCards(spec: any): string {
  const endpoints = []
  
  // Extract endpoints from paths
  for (const [path, pathSpec] of Object.entries(spec.paths || {})) {
    for (const [method, operation] of Object.entries(pathSpec)) {
      endpoints.push({
        path,
        method: method.toUpperCase(),
        operation,
      })
    }
  }
  
  // Group by tag
  const groupedEndpoints = endpoints.reduce((groups, endpoint) => {
    const tag = endpoint.operation.tags?.[0] || 'Other'
    if (!groups[tag]) {
      groups[tag] = []
    }
    groups[tag].push(endpoint)
    return groups
  }, {})
  
  // Generate HTML for each group
  return Object.entries(groupedEndpoints)
    .map(([tag, tagEndpoints]) => `
        <div class="endpoint-card">
            <h3>${getTagEmoji(tag)} ${tag}</h3>
            ${tagEndpoints.map(endpoint => `
                <div style="margin-bottom: 15px;">
                    <span class="method-badge method-${endpoint.method.toLowerCase()}">${endpoint.method}</span>
                    <div class="endpoint-path">${endpoint.path}</div>
                    <p><strong>${endpoint.operation.summary || 'No summary'}</strong></p>
                    <p>${endpoint.operation.description || 'No description'}</p>
                    ${endpoint.operation.security ? '<span class="auth-required">🔒 Requires Authentication</span>' : ''}
                </div>
            `).join('')}
        </div>
    `).join('')
}

/**
 * Get emoji for API tags
 */
function getTagEmoji(tag: string): string {
  const emojis: Record<string, string> = {
    'Authentication': '🔐',
    'Orders': '📦',
    'Customers': '👥',
    'Admins': '👤',
    'Statistics': '📊',
    'System': '⚙️',
    'Other': '📄',
  }
  
  return emojis[tag] || '📄'
}