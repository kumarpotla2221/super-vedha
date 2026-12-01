import * as SQLite from "expo-sqlite";
import { Repository } from "./core";
let instance: Promise<Repository> | undefined;
export function getRepository() {
  return (instance ??= SQLite.openDatabaseAsync("super-vedha.db")
    .then(async (db) => {
      const r = new Repository(db);
      await r.init();
      return r;
    })
    .catch((error) => {
      instance = undefined;
      throw error;
    }));
}
