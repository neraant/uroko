if (process.env.MIGRATE_ON_BUILD === "1") {
  await import("./migrate");
} else {
  console.log("Migrations skipped: MIGRATE_ON_BUILD is not 1.");
}
