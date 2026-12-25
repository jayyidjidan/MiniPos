
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

ARG VITE_DATADOG_APPLICATION_ID
ARG VITE_DATADOG_CLIENT_TOKEN
ARG VITE_DATADOG_REMOTE_CONFIGURATION_ID

ENV VITE_DATADOG_APPLICATION_ID=$VITE_DATADOG_APPLICATION_ID
ENV VITE_DATADOG_CLIENT_TOKEN=$VITE_DATADOG_CLIENT_TOKEN
ENV VITE_DATADOG_REMOTE_CONFIGURATION_ID=$VITE_DATADOG_REMOTE_CONFIGURATION_ID

RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
