# Prisma setup

This template includes Prisma tooling, but intentionally has no Prisma schema or
datasource because the project was created with **Database: None**. Prisma Client
cannot be generated or used until a database provider and schema are configured.

To add a database later:

1. Run `npm run prisma:init` and choose the provider you intend to use.
2. Configure the generated `.env` connection URL and add your models to
   `prisma/schema.prisma`.
3. Run `npx prisma generate` to generate Prisma Client.

Do not add Prisma Client imports to the application until the schema is configured
and the client has been generated.
