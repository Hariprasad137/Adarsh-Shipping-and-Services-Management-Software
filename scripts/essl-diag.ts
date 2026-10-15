import mssql from "mssql";

const server = process.env.ESSL_DB_SERVER;
const database = process.env.ESSL_DB_NAME;
const user = process.env.ESSL_DB_USER;
const password = process.env.ESSL_DB_PASSWORD;
const portEnv = process.env.ESSL_DB_PORT;

console.log("server set:", !!server, "value:", server);
console.log("database set:", !!database);
console.log("user set:", !!user);
console.log("password set:", !!password);
console.log("port:", portEnv);

if (!server || !database || !user) {
  console.log("CONFIG INCOMPLETE - missing required field(s)");
  process.exit(1);
}

const config: mssql.config = {
  server,
  port: parseInt(portEnv ?? "1433"),
  database,
  user,
  password: password ?? "",
  connectionTimeout: 6000,
  requestTimeout: 6000,
  options: { encrypt: false, trustServerCertificate: true, enableArithAbort: true },
};

(async () => {
  try {
    const pool = await mssql.connect(config);
    const r = await pool.request().query("SELECT 1 AS ok");
    console.log("CONNECTED OK:", r.recordset);
    await pool.close();
  } catch (e: unknown) {
    const err = e as { code?: string; message?: string; originalError?: { code?: string; message?: string } };
    console.log("CONNECTION FAILED");
    console.log("code:", err.code);
    console.log("message:", err.message);
    console.log("originalError.code:", err.originalError?.code);
    console.log("originalError.message:", err.originalError?.message);
  }
  process.exit(0);
})();
