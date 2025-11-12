import { Express } from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import fs from 'fs';

// Always use src directory for JSDoc comments, regardless of where code is running from
const srcDir = path.join(process.cwd(), 'src');

// Verify src directory exists
if (!fs.existsSync(srcDir)) {
  console.warn(`⚠️  Swagger: Source directory not found: ${srcDir}`);
}

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ASEAN Summit 2025 API',
      version: '1.0.0',
    },
    servers: [
      {
        url: 'http://localhost:8081',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [
    path.join(srcDir, '**/*.ts'),
    path.join(srcDir, '**/*.js'),
  ],
};

let specs: swaggerJsdoc.OAS3Definition;

try {
  specs = swaggerJsdoc(options) as swaggerJsdoc.OAS3Definition;
  
  // Ensure paths object exists
  if (!specs.paths) {
    specs.paths = {};
  }
  
  // Debug: Log if paths are found
  const pathCount = Object.keys(specs.paths).length;
  if (pathCount === 0) {
    console.warn('⚠️  Swagger: No paths found in spec. Check that @swagger annotations exist in source files.');
    if (options.apis) {
      console.warn(`   Looking in: ${options.apis.join(', ')}`);
    }
  } else {
    console.log(`✓ Swagger: Found ${pathCount} endpoint(s)`);
  }
} catch (error) {
  console.error('❌ Swagger: Error generating spec:', error);
  specs = {
    openapi: '3.0.0',
    info: { title: 'ASEAN Summit 2025 API', version: '1.0.0' },
    paths: {},
  } as swaggerJsdoc.OAS3Definition;
}

export function setupSwagger(app: Express): void {
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs, {
    customCss: '.swagger-ui .topbar { display: none } .swagger-ui section.models { display: none; }',
    customSiteTitle: 'ASEAN Summit 2025 API',
  }));
}

