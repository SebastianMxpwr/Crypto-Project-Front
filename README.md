# CryptoPulse — front (Angular 22)

[![CI](https://github.com/SebastianMxpwr/Crypto-Project-Front/actions/workflows/ci.yml/badge.svg)](https://github.com/SebastianMxpwr/Crypto-Project-Front/actions/workflows/ci.yml)

Tablero de precios de criptomonedas en vivo, conectado por SignalR a la API .NET 10 del repo [Crypto-Project-BackEnd](https://github.com/SebastianMxpwr/Crypto-Project-BackEnd), donde está el README completo con capturas, resultados y Docker. Es un proyecto personal de portafolio. Es standalone, sin zone.js, y usa el sistema de diseño neumórfico con tema claro y oscuro.

```
npm install
npm start      # http://localhost:4200 (necesita la API en http://localhost:5080)
npm test
```

Con Docker (nginx): `docker build --build-arg API_URL=https://tu-api -t cryptopulse-web .`. `docker compose` en el repo del back levanta los dos.

Datos de [CoinGecko](https://www.coingecko.com). Simulación educativa. No es asesoría financiera.
