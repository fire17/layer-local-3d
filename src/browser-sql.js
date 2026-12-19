import initSqlJs from "sql.js/dist/sql-wasm-browser.js";
const sql = initSqlJs({
  locateFile: (file) => new URL(file, document.baseURI).href,
});
export async function ready() {
  return await sql;
}
export class DatabaseSync {
  constructor({ SQL, bytes }) {
    this.db = new SQL.Database(bytes);
    this.isTransaction = false;
  }
  exec(s) {
    this.db.exec(s);
    this.isTransaction = s.startsWith("BEGIN");
  }
  prepare(s) {
    const all = (...args) => {
      const stmt = this.db.prepare(s);
      try {
        stmt.bind(args);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        return rows;
      } finally {
        stmt.free();
      }
    };
    return {
      all,
      get: (...args) => all(...args)[0],
      run: (...args) => this.db.run(s, args),
    };
  }
  export() {
    return this.db.export();
  }
  close() {
    this.db.close();
  }
}
