const now = new Date("2026-11-30T15:04:00.000Z");
const earlier = new Date("2026-11-01T01:00:00.000Z");

function makeStorage(entries = []) {
  const data = new Map(entries);
  const writes = [];
  return {
    writes,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      writes.push([key, value]);
      data.set(key, value);
    },
  };
}

module.exports = function persistenceTests({ assert, load, test }) {
  const { createSeed } = load("../src/lib/seed.ts");
  const { exportBackup, isBoardData, parseBackup } = load("../src/lib/backup.ts");
  const { exportCsv } = load("../src/lib/csv.ts");
  const { loadBoard, saveBoard, RECOVERY_KEY, STORAGE_KEY } = load("../src/lib/storage.ts");
  const board = createSeed(now);
  const serialized = JSON.stringify(board);
  const backup = exportBackup(board, now);

  test("初回だけ orb:v1 にシードを書き込む", () => {
    assert.equal(STORAGE_KEY, "orb:v1");
    const storage = makeStorage();
    assert.deepEqual(loadBoard(storage, now), { status: "ready", board, message: null });
    assert.deepEqual(storage.writes, [[STORAGE_KEY, serialized]]);
    assert.deepEqual(loadBoard(storage, now).board, board);
    assert.equal(storage.writes.length, 1);
  });

  const rawCases = [
    ["空文字", ""],
    ["空白", "  "],
    ["途中で切れたJSON", '{"version":1'],
    ["JSONのnull", "null"],
    ["未対応の版", JSON.stringify({ ...board, version: 2 })],
  ];
  for (const [label, raw] of rawCases) {
    test("壊れた保存データを初期化しない " + label, () => {
      const storage = makeStorage([[STORAGE_KEY, raw]]);
      const loaded = loadBoard(storage, now);
      assert.equal(loaded.status, "corrupt");
      assert.equal(loaded.board, null);
      assert.equal(saveBoard(storage, board).ok, false);
      assert.equal(storage.getItem(STORAGE_KEY), raw);
      assert.equal(storage.writes.length, 0);
    });
  }

  test("時計を巻き戻しても未来扱いになった保存済み履歴を読む", () => {
    const storage = makeStorage([[STORAGE_KEY, serialized]]);
    assert.ok(board.history.some(({ recordedAt }) => Date.parse(recordedAt) > earlier.getTime()));
    assert.deepEqual(loadBoard(storage, earlier).board, board);
    assert.equal(storage.writes.length, 0);
  });

  test("時計を巻き戻しても保存済み履歴を保ったまま修正できる", () => {
    const storage = makeStorage([[STORAGE_KEY, serialized]]);
    const { board: loaded } = loadBoard(storage, earlier);
    const updated = { ...loaded, organization: "（架空）運用窓口" };
    assert.equal(saveBoard(storage, updated).ok, true);
    assert.deepEqual(loadBoard(storage, earlier).board, updated);
  });

  test("保存領域が使えない場合に初期化しない", () => {
    const storage = makeStorage();
    storage.getItem = () => {
      throw new Error("blocked");
    };
    assert.equal(loadBoard(storage, now).status, "unavailable");
    assert.equal(storage.writes.length, 0);
  });

  test("明示的な復元でも壊れた元データを先に別キーに保存する", () => {
    const storage = makeStorage([[STORAGE_KEY, ""]]);
    assert.equal(saveBoard(storage, board, { replaceCorrupt: true }).ok, true);
    assert.deepEqual(storage.writes, [
      [RECOVERY_KEY, '[""]'],
      [STORAGE_KEY, serialized],
    ]);
  });

  test("既存復旧コピーへ新しいコピーを追記する", () => {
    const storage = makeStorage([
      [STORAGE_KEY, "broken-2"],
      [RECOVERY_KEY, '["broken-1"]'],
    ]);
    assert.equal(saveBoard(storage, board, { replaceCorrupt: true }).ok, true);
    assert.deepEqual(JSON.parse(storage.getItem(RECOVERY_KEY)), ["broken-1", "broken-2"]);
  });

  test("復旧コピーの書き込みに失敗しても元の保存値を変えない", () => {
    const storage = makeStorage([[STORAGE_KEY, "broken"]]);
    storage.setItem = () => {
      throw new Error("quota");
    };
    assert.equal(saveBoard(storage, board, { replaceCorrupt: true }).ok, false);
    assert.equal(storage.getItem(STORAGE_KEY), "broken");
  });

  test("復旧領域が壊れている場合も元の保存値を変えない", () => {
    const storage = makeStorage([
      [STORAGE_KEY, "broken"],
      [RECOVERY_KEY, "bad recovery"],
    ]);
    assert.equal(saveBoard(storage, board, { replaceCorrupt: true }).ok, false);
    assert.equal(storage.getItem(STORAGE_KEY), "broken");
    assert.equal(storage.getItem(RECOVERY_KEY), "bad recovery");
  });

  test("不正な構造を既存データに上書きしない", () => {
    const storage = makeStorage([[STORAGE_KEY, serialized]]);
    assert.equal(saveBoard(storage, { ...board, history: null }).ok, false);
    assert.equal(storage.getItem(STORAGE_KEY), serialized);
  });

  test("日付入りバックアップからボードを再現できる", () => {
    assert.deepEqual(parseBackup(backup.content, now), { ok: true, board });
    assert.equal(backup.filename, "oncall-rota-backup-2026-12-01.json");
  });

  test("BOM付きのバックアップを読み込める", () => {
    assert.equal(parseBackup("\uFEFF" + backup.content, now).ok, true);
  });

  test("書き出し日時が未来のバックアップを拒否する", () => {
    assert.equal(parseBackup(backup.content, earlier).ok, false);
  });

  test("未来の交代記録が入ったバックアップを拒否する", () => {
    const [record, ...history] = board.history;
    const futureHistory = [{ ...record, recordedAt: "2027-12-01T00:00:00.000Z" }, ...history];
    assert.equal(
      parseBackup(exportBackup({ ...board, history: futureHistory }, now).content, now).ok,
      false,
    );
  });

  test("平日に休日枠を割り当てたバックアップを拒否する", () => {
    const assignment = { date: "2026-12-01", categoryId: "holiday", personId: board.people[0].id };
    const invalid = { ...board, assignments: [...board.assignments, assignment] };
    assert.equal(isBoardData(invalid), true);
    assert.equal(parseBackup(exportBackup(invalid, now).content, now).ok, false);
  });

  test("開始時刻と終了時刻が等しい区分のバックアップを拒否する", () => {
    const [first, ...remaining] = board.categories;
    const invalid = {
      ...board,
      categories: [{ ...first, endTime: first.startTime }, ...remaining],
    };
    assert.equal(isBoardData(invalid), true);
    assert.equal(parseBackup(exportBackup(invalid, now).content, now).ok, false);
  });

  const badBackups = [
    ["空文字", ""],
    ["不完全なJSON", '{"board":'],
    ["別形式", JSON.stringify({ ...JSON.parse(backup.content), format: "other" })],
    ["書き出し日時なし", JSON.stringify({ ...JSON.parse(backup.content), exportedAt: null })],
    ["裸のオブジェクト", serialized],
    ["未対応バージョン", exportBackup({ ...board, version: 99 }, now).content],
  ];
  for (const [label, content] of badBackups) {
    test("不正なバックアップを拒否する " + label, () => {
      assert.equal(parseBackup(content, now).ok, false);
    });
  }

  const [firstAssignment] = board.assignments;
  const [firstCategory, ...categories] = board.categories;
  const [firstPerson, ...people] = board.people;
  const [firstHistory, ...history] = board.history;

  const invalidBoards = [
    ["担当者一覧なし", { ...board, people: null }],
    ["重複する担当者ID", { ...board, people: [...board.people, firstPerson] }],
    ["重複する区分ID", { ...board, categories: [...board.categories, firstCategory] }],
    ["重複する割当枠", { ...board, assignments: [...board.assignments, firstAssignment] }],
    ["重複する履歴ID", { ...board, history: [...board.history, firstHistory] }],
    ["実在しない割当日", { ...board, assignments: [{ ...firstAssignment, date: "2026-02-30" }] }],
    ["所在不明の担当者", { ...board, assignments: [{ ...firstAssignment, personId: "absent" }] }],
    ["所在不明の区分", { ...board, assignments: [{ ...firstAssignment, categoryId: "absent" }] }],
    [
      "不正な開始時間",
      { ...board, categories: [{ ...firstCategory, startTime: "24:00" }, ...categories] },
    ],
    [
      "不正な曜日指定",
      { ...board, categories: [{ ...firstCategory, days: "sometimes" }, ...categories] },
    ],
    [
      "文字列の対応可否",
      { ...board, people: [{ ...firstPerson, holidayAvailable: "true" }, ...people] },
    ],
    ["空の交代理由", { ...board, history: [{ ...firstHistory, reason: "" }, ...history] }],
    [
      "不正な記録日時",
      { ...board, history: [{ ...firstHistory, recordedAt: "2026-04-32" }, ...history] },
    ],
  ];
  for (const [label, invalid] of invalidBoards) {
    test("ボードの構造を検証する " + label, () => {
      assert.equal(isBoardData(invalid), false);
    });
  }

  test("CSV名に日本時間の日付が入りBOMとCRLFが付く", () => {
    const csv = exportCsv(board, now);
    assert.equal(csv.filename, "oncall-rota-2026-12-01.csv");
    assert.equal(csv.content.charCodeAt(0), 0xfeff);
    assert.ok(csv.content.endsWith("\r\n"));
    assert.ok(csv.content.includes('"日付","区分","開始","終了","担当者","割り当て状況"\r\n'));
  });

  test("CSVに割当済み枠と未割当枠の両方を収める", () => {
    const { content } = exportCsv(board, now);
    assert.ok(content.includes('"割当済み"'));
    assert.ok(content.includes('"未割当"'));
  });

  test("CSVに表示期間より先の明示的な当番枠も収める", () => {
    const assignment = { ...firstAssignment, categoryId: "night", date: "2031-04-05" };
    const updated = { ...board, assignments: [...board.assignments, assignment] };
    assert.ok(exportCsv(updated, now).content.includes('"2031-04-05"'));
  });

  const names = [
    ["二重引用符とカンマ", '担当,"A"', '"担当,""A"""'],
    ["数式", "  =2+3", '"\'  =2+3"'],
  ];
  for (const [label, name, expected] of names) {
    test("CSVで名前の特殊文字を処理する " + label, () => {
      const editedPeople = board.people.map((person) =>
        person.id === firstAssignment.personId ? { ...person, name } : person,
      );
      assert.ok(exportCsv({ ...board, people: editedPeople }, now).content.includes(expected));
    });
  }
};
