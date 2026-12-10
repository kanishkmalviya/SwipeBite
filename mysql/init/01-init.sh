#!/bin/bash
set -euo pipefail

: "${MYSQL_ROOT_PASSWORD:?MYSQL_ROOT_PASSWORD is required}"
: "${DB_USERNAME:?DB_USERNAME is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"

export MYSQL_PWD="${MYSQL_ROOT_PASSWORD}"

mysql -u root <<-EOSQL
    CREATE DATABASE IF NOT EXISTS swipebite_user;
    CREATE DATABASE IF NOT EXISTS swipebite_restaurant;
    CREATE DATABASE IF NOT EXISTS swipebite_food;
    CREATE DATABASE IF NOT EXISTS swipebite_swipe;
    CREATE DATABASE IF NOT EXISTS swipebite_order;
    CREATE DATABASE IF NOT EXISTS swipebite_payment;
    CREATE DATABASE IF NOT EXISTS swipebite_delivery;
    CREATE DATABASE IF NOT EXISTS swipebite_notification;

    CREATE USER IF NOT EXISTS '${DB_USERNAME}'@'%' IDENTIFIED BY '${DB_PASSWORD}';

    GRANT ALL PRIVILEGES ON swipebite_user.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_restaurant.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_food.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_swipe.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_order.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_payment.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_delivery.* TO '${DB_USERNAME}'@'%';
    GRANT ALL PRIVILEGES ON swipebite_notification.* TO '${DB_USERNAME}'@'%';

    FLUSH PRIVILEGES;
EOSQL
