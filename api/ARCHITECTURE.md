# Arquitectura del backend

Estado: propuesta del 2026-11-24, sin implementar. El esquema de datos está en [database.md](../specs/database.md). La forma de la API se decide en un spec aparte.

## Principios

- **DDD ligero**: aggregates, repositorios con interfaz en el dominio y un módulo por aggregate. Sin bounded contexts ni eventos de dominio.
- **Aggregates**: `Session` (con Pages, Photos y Cover) y `Order`. Se relacionan solo por id. `Product` son datos de referencia, sin aggregate.
- **Reglas en el dominio**: una Session `locked` rechaza escrituras, un Slot tiene una foto, hay límites de 150 fotos y 1 GB. Los tests de estas reglas no necesitan base de datos ni Express.
- **Control de versión en el repositorio**: `save()` lanza `VersionConflict` si la `version` almacenada no coincide con la leída. Ningún endpoint puede olvidarlo.

## Estructura

```
api/src/
  session/
    domain/
      entities/       session, page, photo, cover
      repositories/   interfaz del repositorio
      errors/
      services/       solo si aparece lógica que no cabe en una entity
    application/
      actions/        una Action por caso de uso
      interfaces/     lo que la aplicación necesita del exterior
    infrastructure/
      http/           routes, schemas
      persistence/    orm-entities, repositories, mappers
      storage/        disco e ImageMagick
  order/              misma estructura
  product/            solo infrastructure
  shared/transaction.ts
  migrations/         centralizadas
  app.ts, index.ts    composición
```

Crea una subcarpeta cuando tenga su primer archivo, no antes.

Las migraciones no se parten por módulo: su orden es global por timestamp y TypeORM las lee con un solo glob.

## Reglas de dependencia

- `domain` no importa nada de fuera: ni TypeORM ni Express.
- `application` importa solo de `domain`.
- `infrastructure` implementa los repositorios y las interfaces de las otras dos capas.
- `app.ts` es el único sitio que conecta las implementaciones con las interfaces.

## Vocabulario

- **Action**: caso de uso de la capa de aplicación. Carga el aggregate, llama al dominio y guarda. No contiene reglas de negocio. Cada Action es una transacción.
- **Interfaces** (`application/interfaces/`): contratos de lo que la aplicación necesita del exterior, como `photo-storage`.
- **Servicios**: solo de dominio (`domain/services/`) o de infraestructura. Los de aplicación son Actions.
- **orm-entities** (`persistence/orm-entities/`): tablas de TypeORM. El mapper las convierte en las entities del dominio, que son otra cosa.

## Decisiones

- **Subida de Photo sin `version`**: es una Action aparte que llama a `session.addPhoto(...)`. El dominio valida `status` y límites. Una subida nunca sobrescribe nada (ver database.md, Version).
- **Pago**: es una Action de `order/` que usa los repositorios de Order y de Session en la misma transacción.
- **Carga completa**: cada edición carga la Session entera (hasta 150 fotos y las Pages). Son pocas filas y se acepta.
- **Nombres del dominio**: antes de acuñar un nombre de método o de error con significado de dominio (`changeTemplate`, `swapPhotos`, `lock`), se pregunta al usuario.
