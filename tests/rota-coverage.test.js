const friday = "2026-12-04";
const saturday = "2026-12-05";
const sunday = "2026-12-06";
const monday = "2026-12-07";
const now = new Date("2026-12-04T16:00:00.000Z");
const ongoing = { date: saturday, categoryId: "night", personId: "p1" };

function makeBoard(assignments = []) {
  return {
    version: 1,
    organization: "（架空）テスト窓口",
    people: [
      { id: "p1", name: "テスト係A", note: "", holidayAvailable: true },
      { id: "p2", name: "テスト係B", note: "夜間対応", holidayAvailable: false },
    ],
    categories: [
      { id: "night", name: "夜間当番", days: "all", startTime: "18:00", endTime: "09:00" },
      { id: "holiday", name: "休日当番", days: "weekends", startTime: "09:00", endTime: "18:00" },
    ],
    assignments,
    history: [],
  };
}

module.exports = function rotaAndCoverageTests({ assert, load, test }) {
  const {
    assignDuty,
    deleteCategory,
    getAssignmentWarnings,
    getDaySlots,
    getUnassigned,
    saveCategory,
    transferDuty,
  } = load("../src/lib/rota.ts");
  const { deletePerson, savePerson } = load("../src/lib/people.ts");
  const { getCoverage } = load("../src/lib/coverage.ts");

  const slotCases = [
    [friday, ["night"]],
    [saturday, ["night", "holiday"]],
    [sunday, ["night", "holiday"]],
    [monday, ["night"]],
    ["2031-04-08", ["night"]],
  ];
  for (const [date, categoryIds] of slotCases) {
    test("日ごとの当番枠を取得する " + date, () => {
      const slots = getDaySlots(makeBoard(), date);
      assert.deepEqual(
        slots.map(({ category }) => category.id),
        categoryIds,
      );
      assert.ok(slots.every(({ assignment, person }) => assignment === null && person === null));
    });
  }

  test("未割当枠の一覧から割当済み枠を除く", () => {
    const slots = getUnassigned(makeBoard([ongoing]), friday, 2);
    assert.deepEqual(
      slots.map(({ date, category }) => [date, category.id]),
      [
        [friday, "night"],
        [saturday, "holiday"],
      ],
    );
  });

  test("空いている枠への割り当てで入力を変えない", () => {
    const board = makeBoard();
    const updated = assignDuty(board, saturday, "night", "p1");
    assert.deepEqual(updated.assignments, [ongoing]);
    assert.deepEqual(board.assignments, []);
  });

  test("割り当て解除で未割当に戻る", () => {
    const updated = assignDuty(makeBoard([ongoing]), saturday, "night", null);
    assert.deepEqual(updated.assignments, []);
  });

  const invalidAssignments = [
    ["変更記録なしの上書き", saturday, "night", "p2"],
    ["平日の休日区分", friday, "holiday", "p1"],
    ["不明なメンバー", saturday, "night", "unknown"],
    ["不明な区分", saturday, "other", "p1"],
    ["実在しない日付", "2026-02-30", "night", "p1"],
  ];
  for (const [label, date, categoryId, personId] of invalidAssignments) {
    test("不正な割り当てを拒否する " + label, () => {
      assert.throws(() => assignDuty(makeBoard([ongoing]), date, categoryId, personId));
    });
  }

  const warningCases = [
    ["同日重複", [ongoing], saturday, "holiday", "p1", true],
    ["同じ枠", [ongoing], saturday, "night", "p1", false],
    ["翌日", [ongoing], sunday, "night", "p1", false],
    ["休日対応不可", [], saturday, "holiday", "p2", true],
    ["別の担当者", [{ ...ongoing, personId: "p2" }], saturday, "holiday", "p1", false],
  ];
  for (const [label, assignments, date, categoryId, personId, hasWarning] of warningCases) {
    test("重複と休日対応の警告を出し分ける " + label, () => {
      const warnings = getAssignmentWarnings(makeBoard(assignments), date, categoryId, personId);
      assert.equal(warnings.length > 0, hasWarning);
    });
  }

  const swap = {
    date: saturday,
    categoryId: "night",
    personId: "p2",
    kind: "swap",
    reason: " 事前に担当を調整 ",
  };

  test("交代で担当者を更新して元のボードを変更しない", () => {
    const board = makeBoard([ongoing]);
    const updated = transferDuty(board, swap, now);
    assert.equal(updated.assignments[0].personId, "p2");
    assert.equal(board.assignments[0].personId, "p1");
    assert.equal(board.history.length, 0);
  });

  test("交代履歴に変更前後の担当、理由、時刻を残す", () => {
    const {
      history: [record],
    } = transferDuty(makeBoard([ongoing]), swap, now);
    assert.equal(record.fromPersonId, "p1");
    assert.equal(record.toPersonId, "p2");
    assert.equal(record.fromName, "テスト係A");
    assert.equal(record.toName, "テスト係B");
    assert.equal(record.reason, "事前に担当を調整");
    assert.equal(record.recordedAt, now.toISOString());
  });

  test("日本時間の当日は急な代理を登録できる", () => {
    const updated = transferDuty(makeBoard([ongoing]), { ...swap, kind: "substitute" }, now);
    assert.equal(updated.history[0].kind, "substitute");
  });

  const invalidTransfers = [
    ["翌日分の代理", [{ ...ongoing, date: sunday }], { date: sunday, kind: "substitute" }],
    ["空白だけの理由", [ongoing], { reason: "　" }],
    ["同じ人", [ongoing], { personId: "p1" }],
    ["未割当枠", [], {}],
    ["不明な担当者", [ongoing], { personId: "unknown" }],
  ];
  for (const [label, assignments, edit] of invalidTransfers) {
    test("不正な担当変更を拒否する " + label, () => {
      assert.throws(() => transferDuty(makeBoard(assignments), { ...swap, ...edit }, now));
    });
  }

  test("同じ時刻を記録する複数の交代を別々の履歴として保存する", () => {
    const first = transferDuty(makeBoard([ongoing]), swap, now);
    const second = transferDuty(first, { ...swap, personId: "p1" }, now);
    const third = transferDuty(second, swap, now);
    assert.equal(new Set(third.history.map(({ id }) => id)).size, 3);
  });

  test("新しいメンバーの休日可否とメモを保存する", () => {
    const person = { id: "p3", name: "テスト係C", note: "休前日も可", holidayAvailable: true };
    const updated = savePerson(makeBoard(), person);
    assert.deepEqual(
      updated.people.find(({ id }) => id === "p3"),
      person,
    );
  });

  test("既存メンバーを更新して追加登録にならない", () => {
    const board = makeBoard();
    const updated = savePerson(board, { ...board.people[0], note: "待機用" });
    assert.equal(updated.people.length, board.people.length);
    assert.equal(updated.people[0].note, "待機用");
  });

  test("担当が残るメンバーの削除を拒否する", () => {
    assert.throws(() => deletePerson(makeBoard([ongoing]), "p1"));
  });

  test("担当がないメンバーを削除できる", () => {
    const updated = deletePerson(makeBoard([ongoing]), "p2");
    assert.deepEqual(
      updated.people.map(({ id }) => id),
      ["p1"],
    );
  });

  test("過去履歴内の名前をメンバー削除後も保つ", () => {
    const updated = transferDuty(makeBoard([ongoing]), swap, now);
    assert.equal(deletePerson(updated, "p1").history[0].fromName, "テスト係A");
  });

  test("割り当てがある区分の削除を拒否する", () => {
    assert.throws(() => deleteCategory(makeBoard([ongoing]), "night"));
  });

  test("使われていない区分を削除できる", () => {
    const board = deleteCategory(makeBoard(), "holiday");
    assert.deepEqual(
      board.categories.map(({ id }) => id),
      ["night"],
    );
  });

  test("既存の区分の表示名を編集できる", () => {
    const board = makeBoard();
    const updated = saveCategory(board, { ...board.categories[0], name: "夜間一次対応" });
    assert.equal(getDaySlots(updated, friday)[0].category.name, "夜間一次対応");
    assert.equal(board.categories[0].name, "夜間当番");
  });

  test("2日間のカバレッジの穴と割当数を集計する", () => {
    const coverage = getCoverage(makeBoard([ongoing]), friday, 2);
    assert.equal(coverage.assigned, 1);
    assert.equal(coverage.total, 3);
    assert.equal(coverage.gaps.length, 2);
  });

  test("初期値のカバレッジは7日間の枠を集計する", () => {
    const coverage = getCoverage(makeBoard(), friday);
    assert.equal(coverage.total, 9);
    assert.equal(coverage.gaps.length, 9);
    assert.equal(coverage.assigned, 0);
  });

  const duties = [friday, saturday, sunday, monday].map((date) => ({ ...ongoing, date }));

  test("連続当番の開始日と終了日と担当者を一覧に出す", () => {
    const { streaks } = getCoverage(makeBoard(duties), friday);
    assert.ok(
      streaks.some(
        ({ person, startDate, endDate, days }) =>
          person.id === "p1" && startDate === friday && endDate === monday && days === 4,
      ),
    );
  });

  test("同日の区分を複数担当しても連続日数は重ねて数えない", () => {
    const assigned = [...duties, { ...ongoing, categoryId: "holiday" }];
    const { streaks } = getCoverage(makeBoard(assigned), friday);
    assert.equal(streaks.find(({ person }) => person.id === "p1").days, 4);
  });

  test("未割当の日を挟むと連続日が途切れる", () => {
    const { streaks } = getCoverage(makeBoard([duties[0], duties[2]]), friday);
    assert.equal(streaks.length, 0);
  });
};
