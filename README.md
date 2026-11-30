# PokéFusion

Aplicación web construida en **Angular 22** para buscar o aleatorizar tres Pokémon de Kanto, fusionarlos en distinto orden y guardar los resultados en **Cloud Firestore** con estética retro de 8 bits.

- **Demo en vivo:** [https://pokefusionador.web.app/](https://pokefusionador.web.app/)
- **Repositorio:** [https://github.com/evargasdev/pokefusion](https://github.com/evargasdev/pokefusion)

---

## Reto elegido y alcance

Implementé el mini-proyecto **PokéFusion** consumiendo **PokéAPI** con las siguientes reglas de dominio y alcance:

- **Catálogo Kanto:** Limitado a los primeros 151 Pokémon (`limit=151`) para acotar el dominio y mantener coherencia con la interfaz estilo Game Boy / 8 bits.
- **Selección y aleatorización:** Búsqueda por nombre o equipo aleatorio de tres integrantes sin repetición. En la selección manual permití repetir el mismo Pokémon intencionalmente (por ejemplo, para fusionar tres Charizard y observar cómo se comportan sus stats y naming).
- **Algoritmo de fusión (`FusionService`):**
  - **Nombre:** Primera mitad del 1.º + parte central del 2.º + última mitad del 3.º.
  - **Tipos:** Primer tipo del 1.º + segundo tipo del 3.º (si el 3.º es monotipo, toma su primer tipo; si ambos tipos resultan iguales, se omite el duplicado).
  - **Stats:** Promedio redondeado de cada estadística base entre los tres integrantes.
  - **Habilidad y movimientos:** Habilidad heredada del 2.º Pokémon y selección aleatoria sin repetir de hasta **4 movimientos** disponibles (o menos si su moveset no alcanza cuatro).
- **Toque extra — Refusión:** Conserva los tres Pokémon seleccionados, permuta su orden al azar y recalcula la fusión al instante.
- **Persistencia:** Favoritos sincronizados en tiempo real con **Cloud Firestore** bajo sesión anónima.

---

## Stack y arquitectura

El proyecto sigue una separación estricta entre capa de datos, lógica de dominio pura y presentación reactiva:

```text
main.ts
└── app.routes.ts
    └── fusion.routes.ts (lazy-loaded)
        └── FusionPage (estado local con Angular Signals)
            ├── PokemonSelector (búsqueda y estado de carga individual)
            ├── FusionCard (visualización, favoritos y refusión)
            ├── FavoritesList (suscripción en tiempo real + estados vacío/error)
            ├── PokeApiService ──► PokéAPI REST
            ├── FusionService  ──► Lógica pura de fusión (testeada unitariamente)
            └── STORAGE_SERVICE (InjectionToken)
                 └── FirestoreStorageService ──► Firestore + Firebase Auth (Anonymous)
```

- **Stack principal:** Angular 22 (Standalone Components, Signals), RxJS, AngularFire (`@angular/fire`), `@ngx-env/builder` (inyección segura de variables `NG_APP_*`) y runner de pruebas unitarias para lógica de dominio.
- **Inversión de dependencias (`STORAGE_SERVICE`):** La UI nunca habla directo con Firestore; depende de un `InjectionToken<StorageService>`. Esto permite cambiar entre `FirestoreStorageService` y `LocalStorageService` (o un mock en tests) tocando una sola línea en `app.config.ts`.
- **Estado y navegación:** Ruta cargada bajo demanda (`loadChildren`). El estado síncrono de UI (selecciones, carga por slot, errores) vive en **Signals**, mientras que el stream en tiempo real de Firestore se maneja con **RxJS** (`collectionData`).

---

## Modelo de datos y reglas de seguridad (Firestore)

Cada usuario recibe un `uid` mediante **Firebase Anonymous Auth** al iniciar la app, aislando sus favoritos en la siguiente ruta:

```text
users/{uid}/favorites/{fusionId}
```

- **Estructura del documento:** `id` (compuesto por los IDs de los 3 Pokémon para evitar duplicados de forma idempotente), `name`, `firstPokemon`, `secondPokemon`, `thirdPokemon`, `types`, `ability`, `moves`, `stats` y `createdAt` (timestamp numérico usado para ordenar descendentemente con `orderBy('createdAt', 'desc')` sin requerir índices compuestos).
- **Validación en lectura:** Dado que Firestore no impone esquemas estrictos en el cliente, implementé *type guards* en TypeScript al leer los documentos para descartar o reportar datos corruptos en tiempo de ejecución.

### `firestore.rules`

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/favorites/{fusionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Decisiones técnicas y trade-offs

1. **4 movimientos en lugar de 1–2:** El brief sugería 1–2 movimientos, pero decidí soportar hasta 4 para respetar la mecánica clásica de los juegos de Pokémon y probar el manejo de arrays variables cuando un Pokémon de Kanto (como Magikarp o Ditto) tiene menos de 4 movimientos.
2. **Desacoplamiento con `InjectionToken`:** Empecé prototipando con `localStorage` para validar la UX rápido y luego migré a Firestore implementando la misma interfaz `StorageService`, sin refactorizar los componentes de vista.
3. **Permutación en refusión:** En lugar de simplemente mezclar stats al azar, "Re-fusionar" permuta el orden de los 3 Pokémon (`[A, B, C] → [C, A, B]`), cambiando el prefijo/sufijo del nombre, los tipos dominantes y la habilidad heredada de forma determinista y comprensible para el usuario.
4. **Control de condiciones de carrera en selectores:** Al aleatorizar o cambiar rápido de Pokémon, cada selector ignora respuestas tardías si ya se disparó una nueva selección en ese slot.

---

## Escalabilidad, rendimiento y accesibilidad

- **Rendimiento:** Lazy-loading en rutas; la lista inicial solo descarga nombres/IDs (`limit=151`) y los sprites/stats detallados se piden bajo demanda. Al aleatorizar el equipo, las 3 peticiones HTTP se ejecutan en paralelo.
- **Accesibilidad:** Labels explícitos en todos los selectores, controles navegables por teclado usando elementos `<button>` nativos, estilos de `:focus-visible` definidos y mensajes de error anunciados con `role="alert"`.
- **Seguridad:** Las credenciales web de Firebase (`NG_APP_FIREBASE_*`) son públicas por diseño; la seguridad real recae en `firestore.rules` y en la restricción de dominios autorizados en Firebase Console. Ninguna llave privada o archivo `.env` está versionado en Git.

---

## Uso de IA

Utilicé herramientas de IA (agentic coding en VS Code + MCP de `8bitcn`) como acelerador de desarrollo bajo supervisión estricta:

- **¿En qué me apoyé y por qué?**
  - Scaffolding inicial de componentes standalone y pruebas unitarias para `FusionService`.
  - Integración del MCP de `8bitcn` para acelerar la estética visual de 8 bits (bordes pixelados, tipografía y contraste) sin invertir las 3–4 horas del reto escribiendo CSS desde cero.
  - Redacción inicial de type guards para validar las respuestas de PokéAPI y Firestore.
- **¿Qué acepté vs. qué reescribí?**
  - **Acepté:** La base estética de 8 bits y los esqueletos de los tests unitarios.
  - **Reescribí / corregí:** La IA inicialmente acopló Firestore directo al componente y generó reglas de tipos que no contemplaban Pokémon monotipo (ej. Pikachu + Squirtle). Extraje la persistencia detrás de `STORAGE_SERVICE`, corregí el fallback de tipos y ajusté la permutación del botón de refusión.
- **Riesgos detectados y mitigación:**
  - *Riesgo de UI generada sin estados ni a11y:* Audité manualmente los estados de `loading`, `empty` y `error`, añadiendo atributos `role="alert"` y etiquetas accesibles que la generación inicial omitía.
  - *Permisos en Firestore:* Evité dejar reglas abiertas (`allow read, write: if true`) configurando Auth anónimo y aislando rutas por `request.auth.uid`.
- **Enfoque de prompts:** Trabajé por iteraciones pequeñas y acotadas: primero modelado de interfaces tras inspeccionar PokéAPI en Insomnia, luego reglas puras de negocio, después UI y finalmente migración de persistencia a Firestore.
- **Lecciones y siguientes mejoras:** La IA multiplica la velocidad de maquetación y boilerplate, pero requiere criterio humano en contratos de datos, manejo de asincronía y reglas de seguridad.

---

## Limitaciones y siguientes pasos

- **Caché de PokéAPI:** Actualmente cada selección consulta PokéAPI; en una siguiente iteración añadiría una capa de caché en memoria (`Map` o `shareReplay`) para evitar llamadas repetidas.
- **Paginación en favoritos:** `getFavorites()` trae toda la subcolección del usuario; si un usuario guarda cientos de fusiones, convendría paginar con `limit()` y `startAfter()`.
- **Validación en servidor y testing E2E:** Endurecer `firestore.rules` validando tipos/tamaños de campos en escritura y ampliar cobertura de pruebas hacia componentes y flujos de integración con Firebase Emulator.

---

## Instalación, ejecución y despliegue

### Requisitos
- **Node.js 24 LTS** (probado en `v24.22.1`) y **npm 12**.

### Ejecución en local

1. Instala las dependencias:
   ```bash
   npm ci
   ```
2. Crea tu archivo de entorno a partir de la plantilla y completa las credenciales web de tu proyecto Firebase:
   ```bash
   cp .env.example .env
   ```
3. Inicia el servidor de desarrollo:
   ```bash
   npm start
   ```
   Disponible en `http://localhost:4200`.

### Pruebas y build de producción

```bash
# Ejecutar pruebas unitarias
npm test

# Compilar para producción
npm run build
```

### Despliegue en Firebase

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,hosting --project pokefusionador
```