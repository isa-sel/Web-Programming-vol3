<?php

declare(strict_types=1);

final class Config
{
    private static function environment(string $name, string $default): string
    {
        $value = getenv($name);

        return $value === false ? $default : $value;
    }

    public static function DB_HOST(): string
    {
        return self::environment('DB_HOST', 'localhost');
    }

    public static function DB_PORT(): int
    {
        return (int) self::environment('DB_PORT', '3306');
    }

    public static function DB_NAME(): string
    {
        return self::environment('DB_NAME', 'rukometni_centar');
    }

    public static function DB_USER(): string
    {
        return self::environment('DB_USER', 'root');
    }

    public static function DB_PASSWORD(): string
    {
        return self::environment('DB_PASSWORD', '');
    }

    /** Open-Meteo needs no API key; only the URLs and the timeout are configured. */
    public static function WEATHER_GEOCODING_URL(): string
    {
        return self::environment('WEATHER_GEOCODING_URL', 'https://geocoding-api.open-meteo.com/v1/search');
    }

    public static function WEATHER_FORECAST_URL(): string
    {
        return self::environment('WEATHER_FORECAST_URL', 'https://api.open-meteo.com/v1/forecast');
    }

    /** ISO country code used to find venue cities, e.g. BA for Bosnia and Herzegovina. */
    public static function WEATHER_COUNTRY_CODE(): string
    {
        return self::environment('WEATHER_COUNTRY_CODE', 'BA');
    }

    public static function WEATHER_TIMEOUT_SECONDS(): int
    {
        return (int) self::environment('WEATHER_TIMEOUT_SECONDS', '5');
    }

    /*
     * ---------- Authentication (JWT) ----------
     * JWT_SECRET signs every token: anybody who knows it can create a valid token for any user.
     * In your own config.php use a random string of at least 32 characters, for example the output of
     *     php -r "echo bin2hex(random_bytes(32));"
     */
    public static function JWT_SECRET(): string
    {
        return self::environment('JWT_SECRET', 'change-me-to-a-long-random-string-of-at-least-32-characters');
    }

    /** How long a token is valid, in seconds (24 hours). Without an expiry a stolen token works forever. */
    public static function JWT_EXPIRATION(): int
    {
        return (int) self::environment('JWT_EXPIRATION', (string) (60 * 60 * 24));
    }
}
