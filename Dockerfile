# Node.js 20.9+ is the minimum (TECH_STACK_DECISIONS §1: "Node.js 20.9+ and Docker Compose for PostgreSQL").
FROM node:20.9-slim

WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json* ./
RUN npm ci

# Copy the rest of the application
COPY . .

# Build the Next.js app (App Router + Route Handlers)
RUN npm run build

# Next.js listens on 3000 (matches fly.toml internal_port = 3000)
EXPOSE 3000

CMD ["npm", "start"]
