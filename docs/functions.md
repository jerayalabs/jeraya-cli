# Jeraya Functions

Manage serverless functions and file-based routes via the CLI.

## Commands Overview

| Command | Description |
|---------|-------------|
| `functions deploy` | Deploy or update a single serverless function |
| `functions list` | List all deployed functions |
| `functions get <name>` | Get details of a specific function |
| `functions logs <name>` | Get recent execution logs |
| `functions delete <name>` | Delete a function |
| `functions routes deploy` | Deploy file-based routes from a directory |
| `functions routes list` | List all registered routes |

---

## Single Functions

Single functions are individual TypeScript/JavaScript files deployed with a name.

### Deploy a Function

```bash
# From a file
jeraya functions deploy -n my-function -f ./handler.ts

# Inline code
jeraya functions deploy -n my-function -c "export const handler = async (ctx) => { return { body: { message: 'Hello' } }; }"

# With options
jeraya functions deploy -n my-function -f ./handler.ts -l typescript -d "My function" -t 10000
```

**Options:**

| Flag | Description | Default |
|------|-------------|---------|
| `-n, --name <name>` | Function name (lowercase alphanumeric + hyphens) | *required* |
| `-f, --file <path>` | Path to source code file | - |
| `-c, --code <code>` | Source code string | - |
| `-l, --language <lang>` | Language (`typescript` or `javascript`) | `typescript` |
| `-d, --description <desc>` | Function description | - |
| `-t, --timeout <ms>` | Execution timeout in ms (1000-30000) | `5000` |

If `--name` or `--file`/`--code` are omitted, the CLI will prompt for them interactively.

### List Functions

```bash
jeraya functions list
```

**Output:**

```
--- Listing Functions ---

  Found 2 function(s):

  my-function
    Version: 1 | Language: typescript | Timeout: 5000ms
    Description: My function
    Created: 2026-07-15T10:00:00.000Z
    Updated: 2026-07-15T10:00:00.000Z
    Invoke URL: http://localhost:3500/fn/my-function

  greet
    Version: 3 | Language: javascript | Timeout: 3000ms
    Description: Greeting function
    Created: 2026-07-14T08:30:00.000Z
    Updated: 2026-07-15T09:15:00.000Z
    Invoke URL: http://localhost:3500/fn/greet
```

### Get Function Details

```bash
jeraya functions get my-function
```

### Get Function Logs

```bash
# Get last 100 logs (default)
jeraya functions logs my-function

# Get last 50 logs
jeraya functions logs my-function -l 50
```

**Output:**

```
--- Function Logs: my-function ---

  Found 3 log entry(ies):

  2026-07-15T10:30:00.000Z | GET | 200 | 45ms
  2026-07-15T10:29:00.000Z | POST | 201 | 120ms
  2026-07-15T10:28:00.000Z | GET | 500 | 30ms
    Error: Internal server error
```

### Delete a Function

```bash
# With confirmation prompt
jeraya functions delete my-function

# Skip confirmation
jeraya functions delete my-function -y
```

---

## File-Based Routes

File-based routes use a folder structure with `route.ts` files for Next.js-style routing.

### Folder Structure

```
src/functions/
  users/
    route.ts              # GET /fn/users, POST /fn/users
  users/
    [id]/
      route.ts            # GET /fn/users/123, PUT /fn/users/123
  webhooks/
    [...slug]/
      route.ts            # POST /fn/webhooks/stripe/payment
```

### Route Patterns

| Pattern | Example URL | Extracted Params |
|---------|-------------|------------------|
| `/users` | `/fn/users` | `{}` |
| `/users/[id]` | `/fn/users/123` | `{ id: "123" }` |
| `/users/[id]/posts` | `/fn/users/123/posts` | `{ id: "123" }` |
| `/webhooks/[...slug]` | `/fn/webhooks/stripe/payment` | `{ slug: "stripe/payment" }` |

### Route File Example

```typescript
// src/functions/users/[id]/route.ts
import { RouteContext } from '@jeraya/sdk'

export async function GET(req: Request, ctx: RouteContext) {
  return { body: { id: ctx.params.id } }
}

export async function PUT(req: Request, ctx: RouteContext) {
  const body = await req.json()
  return { body: { id: ctx.params.id, updated: body } }
}

export async function DELETE(req: Request, ctx: RouteContext) {
  return { body: { deleted: true } }
}
```

### Deploy Routes

```bash
# Deploy all route files from src/functions (default)
jeraya functions routes deploy

# Deploy from a custom directory
jeraya functions routes deploy -d ./api

# Deploy with a base path prefix
jeraya functions routes deploy -d ./api -b /v1

# Deploy a single route file
jeraya functions routes deploy -f ./users/route.ts -p users/route.ts
```

**Options:**

| Flag | Description | Default |
|------|-------------|---------|
| `-d, --dir <path>` | Directory containing route files | `src/functions` |
| `-b, --base-path <path>` | Base path prefix for routes | `/` |
| `-f, --file <path>` | Deploy a single route file | - |
| `-p, --route-path <path>` | Route path when using `--file` | - |

**Output:**

```
--- Deploying 3 route(s) ---
  - users/route.ts
  - users/[id]/route.ts
  - webhooks/[...slug]/route.ts

✔ Routes deployed successfully!
  Total routes: 3
```

### List Routes

```bash
jeraya functions routes list
```

**Output:**

```
--- Listing Routes ---

  Found 3 route(s):

  /users
    Methods: GET, POST
    Timeout: 5000ms
    Created: 2026-07-15T10:00:00.000Z
    Updated: 2026-07-15T10:00:00.000Z

  /users/:id
    Methods: GET, PUT, DELETE
    Timeout: 5000ms
    Created: 2026-07-15T10:00:00.000Z
    Updated: 2026-07-15T10:00:00.000Z

  /webhooks/*slug
    Methods: POST
    Timeout: 5000ms
    Created: 2026-07-15T10:00:00.000Z
    Updated: 2026-07-15T10:00:00.000Z
```

---

## Types

### FunctionContext

Context passed to single function handlers:

```typescript
interface FunctionContext {
  payload: Record<string, any>       // Query params (GET) or body (POST/PUT)
  method: string                      // HTTP method
  headers: Record<string, string>     // Safe request headers
  logger: {
    info: (msg: string, data?: any) => void
    error: (msg: string, data?: any) => void
    warn: (msg: string, data?: any) => void
  }
}
```

### RouteContext

Context passed to file-based route handlers (extends `FunctionContext`):

```typescript
interface RouteContext extends FunctionContext {
  path: string                        // Request path (e.g., "/users/123")
  params: Record<string, string>      // Route params (e.g., { id: "123" })
}
```

### FunctionResult

Return type for function handlers:

```typescript
interface FunctionResult {
  status?: number                     // HTTP status (default: 200)
  headers?: Record<string, string>    // Response headers
  body?: any                          // Response body
}
```

### RouteHandler

Type definition for route handler exports:

```typescript
interface RouteHandler {
  GET?: (req: Request, ctx: RouteContext) => Promise<FunctionResult>
  POST?: (req: Request, ctx: RouteContext) => Promise<FunctionResult>
  PUT?: (req: Request, ctx: RouteContext) => Promise<FunctionResult>
  PATCH?: (req: Request, ctx: RouteContext) => Promise<FunctionResult>
  DELETE?: (req: Request, ctx: RouteContext) => Promise<FunctionResult>
}
```

---

## Examples

### CRUD API

```typescript
// src/functions/users/route.ts
export async function GET() {
  return { body: { users: [] } }
}

export async function POST(req: Request) {
  const body = await req.json()
  return { status: 201, body: { id: Date.now(), ...body } }
}
```

```typescript
// src/functions/users/[id]/route.ts
export async function GET(req: Request, ctx: RouteContext) {
  return { body: { id: ctx.params.id } }
}

export async function PUT(req: Request, ctx: RouteContext) {
  const body = await req.json()
  return { body: { id: ctx.params.id, updated: body } }
}

export async function DELETE(req: Request, ctx: RouteContext) {
  return { body: { deleted: true } }
}
```

### Webhook Handler

```typescript
// src/functions/webhooks/stripe/route.ts
export async function POST(req: Request, ctx: RouteContext) {
  const body = await req.text()
  const signature = ctx.headers['stripe-signature']

  // Verify and process webhook...

  return { body: { received: true } }
}
```

### Single Function

```bash
jeraya functions deploy -n greet -c "
  export const handler = async (ctx) => {
    const name = ctx.payload.name || 'World'
    return { body: { message: 'Hello ' + name + '!' } }
  }
"
```
