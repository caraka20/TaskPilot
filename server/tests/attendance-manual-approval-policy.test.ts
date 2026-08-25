import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("attendance manual approval policy", () => {
  const sourceRoot = resolve(__dirname, "../src");

  it("tidak menjalankan cron penutupan atau persetujuan absensi", () => {
    const serverSource = readFileSync(resolve(sourceRoot, "server.ts"), "utf8");

    expect(serverSource).not.toContain("runAttendanceAutomation");
    expect(serverSource).not.toContain("attendanceCronTask");
    expect(
      existsSync(resolve(sourceRoot, "attendance/services/automation.service.ts")),
    ).toBe(false);
  });

  it("tidak menyediakan endpoint pemicu persetujuan otomatis", () => {
    const routesSource = readFileSync(
      resolve(sourceRoot, "attendance/attendance.routes.ts"),
      "utf8",
    );

    expect(routesSource).not.toContain("/admin/automation/run");
  });

  it("mengizinkan checkout berdasarkan kepemilikan dan status, bukan tanggal hari ini", () => {
    const employeeSource = readFileSync(
      resolve(sourceRoot, "attendance/modules/employee/employee.routes.ts"),
      "utf8",
    );

    expect(employeeSource).not.toContain("User hanya dapat mengubah absensi hari ini");
    expect(employeeSource).toContain('where: { userId, status: "IN_PROGRESS" }');
  });
});
