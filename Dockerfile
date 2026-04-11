FROM oven/bun:1

ARG PG_VERSION='16'

WORKDIR /app

RUN apt-get update \
	&& apt-get install -y --no-install-recommends postgresql-client-${PG_VERSION} \
	&& rm -rf /var/lib/apt/lists/*

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

CMD ["sh", "-c", "pg_dump --version && bun run backup"]