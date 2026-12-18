FROM php:8.4-apache

# Install system dependencies, PHP extensions (Postgres + MySQL + SQLite), and Node.js 22
RUN apt-get update && apt-get install -y --no-install-recommends \
        git \
        unzip \
        curl \
        libpq-dev \
        libzip-dev \
        libicu-dev \
        libonig-dev \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_pgsql \
        pdo_mysql \
        zip \
        intl \
        pcntl \
        bcmath \
        opcache \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && a2enmod rewrite headers \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Point Apache DocumentRoot to Laravel's /public directory and cap prefork workers for 512MB RAM
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && printf "<IfModule mpm_prefork_module>\n\tStartServers 2\n\tMinSpareServers 1\n\tMaxSpareServers 3\n\tMaxRequestWorkers 8\n\tMaxConnectionsPerChild 300\n</IfModule>\n" > /etc/apache2/mods-available/mpm_prefork.conf

WORKDIR /var/www/html

# Copy application files
COPY . .

# Install PHP dependencies (production)
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress

# Build-time Vite environment args (passed automatically by Render)
ARG VITE_APP_NAME=Chikata
ARG VITE_BROADCAST_CONNECTION=pusher
ARG VITE_PUSHER_APP_KEY=""
ARG VITE_PUSHER_APP_CLUSTER=ap1
ARG VITE_REVERB_APP_KEY=""
ARG VITE_REVERB_HOST=""
ARG VITE_REVERB_PORT=443
ARG VITE_REVERB_SCHEME=https
ARG VITE_TURN_URL=""
ARG VITE_TURN_USERNAME=""
ARG VITE_TURN_CREDENTIAL=""
ARG VITE_WEBRTC_RELAY_ONLY=false

ENV VITE_APP_NAME=$VITE_APP_NAME \
    VITE_BROADCAST_CONNECTION=$VITE_BROADCAST_CONNECTION \
    VITE_PUSHER_APP_KEY=$VITE_PUSHER_APP_KEY \
    VITE_PUSHER_APP_CLUSTER=$VITE_PUSHER_APP_CLUSTER \
    VITE_REVERB_APP_KEY=$VITE_REVERB_APP_KEY \
    VITE_REVERB_HOST=$VITE_REVERB_HOST \
    VITE_REVERB_PORT=$VITE_REVERB_PORT \
    VITE_REVERB_SCHEME=$VITE_REVERB_SCHEME \
    VITE_TURN_URL=$VITE_TURN_URL \
    VITE_TURN_USERNAME=$VITE_TURN_USERNAME \
    VITE_TURN_CREDENTIAL=$VITE_TURN_CREDENTIAL \
    VITE_WEBRTC_RELAY_ONLY=$VITE_WEBRTC_RELAY_ONLY

# Install Node dependencies & build frontend assets
RUN npm ci && npm run build && rm -rf node_modules

# Prepare writable storage & cache directories + entrypoint
RUN mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod +x docker/start.sh

EXPOSE 10000

CMD ["./docker/start.sh"]
