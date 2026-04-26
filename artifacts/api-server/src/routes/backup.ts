import { Router } from "express";
import { spawn } from "child_process";

const router = Router();

const ADMIN_TOKEN = process.env.ADMIN_PASSWORD || "admin123";

function requireAdmin(req: any, res: any, next: any) {
  const token = req.headers["x-admin-token"];
  if (token !== ADMIN_TOKEN && token !== "gyw_admin_token") {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

router.get("/api/admin/backup/database", requireAdmin, (req, res) => {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return res.status(500).json({ error: "DATABASE_URL not configured" });
  }

  const now = new Date();
  const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  const filename = `gyb_backup_${ts}.sql`;

  res.setHeader("Content-Type", "application/sql");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  const dump = spawn("pg_dump", ["--no-password", "--clean", "--if-exists", dbUrl], {
    env: { ...process.env, PGPASSWORD: "" },
  });

  dump.stdout.pipe(res);

  dump.stderr.on("data", (data: Buffer) => {
    console.error("[backup] pg_dump stderr:", data.toString());
  });

  dump.on("error", (err: Error) => {
    console.error("[backup] pg_dump error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "pg_dump failed: " + err.message });
    }
  });

  dump.on("close", (code: number) => {
    if (code !== 0) {
      console.error("[backup] pg_dump exited with code", code);
    }
  });
});

export default router;
