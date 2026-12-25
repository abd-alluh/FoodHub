# FoodHub database

The PostgreSQL data directory is `database/data`. PostgreSQL 19 must be installed at `C:\Program Files\PostgreSQL\19` on this machine.

From the project root, start or stop the project-local server with:

```powershell
.\database\start.ps1
.\database\stop.ps1
```

The server listens only on localhost at port `5432`. The Spring application connects to the `foodhub` database there. Its existing datasource username and password remain in `foodhub/src/main/resources/application.yaml`.

To manage the database in pgAdmin, register a server with these connection settings:

- Host: `localhost`
- Port: `5432`
- Maintenance database: `postgres`
- Username: `postgres`
- Password: the datasource password already configured for the application

Open the `foodhub` database under that server to browse and edit its tables, run queries, and import data. pgAdmin manages database objects; do not edit files under `database/data` directly.

To run an older `.sql` file, select the target database, open **Tools → Query Tool**, open the file, and execute it. Review the SQL first for commands such as `DROP`, `TRUNCATE`, or `CREATE DATABASE`, since they can replace or remove data. Files containing psql commands such as `\connect` should be run with `psql`, not the pgAdmin Query Tool.

For a PostgreSQL custom-format `.backup` or `.dump` file, right-click the target database, choose **Restore**, select the file, and use the custom format. Restore into an empty database when the dump contains objects that already exist.

A raw PostgreSQL `data` directory is different from a SQL or custom-format dump. It must be opened by a compatible PostgreSQL server while that directory is not in use; it cannot be executed as a script or imported into an existing database through pgAdmin.
