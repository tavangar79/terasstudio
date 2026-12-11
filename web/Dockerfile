# 1) Build the React app
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# 2) Serve it with nginx. nginx also forwards /api and /webhook to the Express API.
FROM nginx:1.30.7
# Files in /etc/nginx/templates get ${API_URL} replaced when the container starts
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV API_URL=http://api:4000
