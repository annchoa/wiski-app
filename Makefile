.PHONY: up down logs-app logs-api test test-api migrate

up:
	docker compose up

logs-app:
	docker compose logs -f --tail=100 app

logs-api:
	docker compose logs -f --tail=100 api

down:
	docker compose down

test:
	docker compose run --rm app bun run test:unit --run

test-api:
	docker compose run --rm api bun test

migrate:
	docker compose run --rm api bun run migration:run
