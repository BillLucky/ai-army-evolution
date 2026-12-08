import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

/** 只修复指定数据目录和 JSON 文件；不递归改权、不接受链接或损坏数据。 */
export function prepareData(directory, uid, gid) {
  if (!Number.isInteger(uid) || !Number.isInteger(gid) || uid < 0 || gid < 0) {
    throw new Error("Invalid data owner");
  }
  const directoryStat = fs.lstatSync(directory);
  if (!directoryStat.isDirectory() || directoryStat.isSymbolicLink()) {
    throw new Error("Data directory must be a real directory");
  }

  const filename = path.join(directory, "submissions.json");
  const stat = fs.lstatSync(filename);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) {
    throw new Error("Submissions must be a regular, unlinked file");
  }
  const original = fs.readFileSync(filename);
  if (!Array.isArray(JSON.parse(original.toString("utf8")))) {
    throw new Error("Submissions must contain a JSON array");
  }

  const backupDirectory = path.join(directory, ".backups");
  if (!fs.existsSync(backupDirectory)) {
    fs.mkdirSync(backupDirectory, { mode: 0o700 });
  }
  const backupStat = fs.lstatSync(backupDirectory);
  if (!backupStat.isDirectory() || backupStat.isSymbolicLink()) {
    throw new Error("Backup directory must be a real directory");
  }
  const backup = path.join(backupDirectory, `submissions-${Date.now()}-${randomUUID()}.json`);
  fs.writeFileSync(backup, original, { flag: "wx", mode: 0o600 });

  for (const [target, info, mode] of [
    [directory, directoryStat, 0o700],
    [filename, stat, 0o600],
  ]) {
    if (info.uid !== uid || info.gid !== gid) {
      fs.chownSync(target, uid, gid);
    }
    fs.chmodSync(target, mode);
  }
  return { backup, bytes: original.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [directory, uid, gid] = process.argv.slice(2);
  console.log(JSON.stringify(prepareData(directory, Number(uid), Number(gid))));
}
