import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareData } from "./prepare-data.mjs";

test("permission repair preserves data, backs it up and is repeatable", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "army-data-"));
  const filename = path.join(directory, "submissions.json");
  const original = '[{"id":"existing","votes":3}]';
  try {
    fs.writeFileSync(filename, original);
    const uid = process.getuid();
    const gid = process.getgid();
    const result = prepareData(directory, uid, gid);
    assert.equal(fs.readFileSync(filename, "utf8"), original);
    assert.equal(fs.readFileSync(result.backup, "utf8"), original);
    assert.equal(fs.statSync(filename).mode & 0o777, 0o600);
    prepareData(directory, uid, gid);
    assert.equal(fs.readFileSync(filename, "utf8"), original);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("corrupt JSON and linked files are rejected without changing the source", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "army-invalid-"));
  const filename = path.join(directory, "submissions.json");
  const outside = path.join(directory, "original.json");
  try {
    fs.writeFileSync(filename, "invalid");
    assert.throws(() => prepareData(directory, process.getuid(), process.getgid()));
    assert.equal(fs.readFileSync(filename, "utf8"), "invalid");
    fs.unlinkSync(filename);
    fs.writeFileSync(outside, "[]");
    fs.symlinkSync(outside, filename);
    assert.throws(() => prepareData(directory, process.getuid(), process.getgid()));
    assert.equal(fs.readFileSync(outside, "utf8"), "[]");
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("bootstrap validates seeds and never replaces an existing store", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "army-bootstrap-"));
  const store = path.join(directory, "store");
  const seed = path.join(directory, "seed.json");
  const filename = path.join(store, "submissions.json");
  try {
    fs.mkdirSync(store);
    fs.writeFileSync(seed, "invalid");
    assert.throws(() => prepareData(store, process.getuid(), process.getgid(), seed));
    assert.equal(fs.existsSync(filename), false);
    fs.writeFileSync(seed, "[]");
    prepareData(store, process.getuid(), process.getgid(), seed);
    assert.equal(fs.readFileSync(filename, "utf8"), "[]");
    fs.writeFileSync(filename, '[{"id":"live-record"}]');
    prepareData(store, process.getuid(), process.getgid(), seed);
    assert.equal(fs.readFileSync(filename, "utf8"), '[{"id":"live-record"}]');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
