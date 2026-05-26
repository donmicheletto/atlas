import { spawn } from "node:child_process";
import { dataDir } from "@/lib/storage";

export const runtime = "nodejs";

// Open the data folder in the OS file explorer. Local-only app — there's
// no security implication from spawning explorer.exe with a hard-coded
// path we own.
export async function POST() {
  const dir = dataDir();
  try {
    const platform = process.platform;
    const cmd =
      platform === "win32"
        ? "explorer.exe"
        : platform === "darwin"
          ? "open"
          : "xdg-open";
    const child = spawn(cmd, [dir], { detached: true, stdio: "ignore" });
    child.unref();
    return Response.json({ ok: true, path: dir });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, message }, { status: 500 });
  }
}
