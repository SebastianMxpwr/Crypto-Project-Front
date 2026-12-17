FROM node:24-alpine AS build
ARG API_URL=http://localhost:5080
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN sed -i "s|apiUrl: '[^']*'|apiUrl: '${API_URL}'|" src/environments/environment.ts
RUN npx ng build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/crypto-pulse/browser /usr/share/nginx/html
EXPOSE 80
