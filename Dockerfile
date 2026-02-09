FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

EXPOSE 3007

CMD ["npm", "start"]