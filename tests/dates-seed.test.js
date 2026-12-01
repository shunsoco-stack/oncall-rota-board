module.exports = function datesAndSeedTests({ assert, load, test }) {
  const dates = load("../src/lib/dates.ts");
  const { getCoverage } = load("../src/lib/coverage.ts");
  const { createSeed } = load("../src/lib/seed.ts");
  const { isBoardData } = load("../src/lib/backup.ts");
  const { getDaySlots } = load("../src/lib/rota.ts");

  const clockCases = [
    ["日付境界の直前", "2026-11-30T14:59:00.000Z", "2026-11-30", "23:59"],
    ["日本時間の0時ちょうど", "2026-11-30T15:00:00.000Z", "2026-12-01", "00:00"],
    ["日本時間の0時台", "2026-12-04T15:32:00.000Z", "2026-12-05", "00:32"],
    ["月末の土曜日", "2026-01-31T04:20:00.000Z", "2026-01-31", "13:20"],
    ["年末の直前", "2026-12-31T14:59:59.000Z", "2026-12-31", "23:59"],
    ["日本の年越し", "2026-12-31T15:00:00.000Z", "2027-01-01", "00:00"],
    ["うるう日の深夜", "2028-02-28T15:11:00.000Z", "2028-02-29", "00:11"],
  ];
  for (const [label, instant, date, time] of clockCases) {
    const now = new Date(instant);
    test("JSTの日時を判定する " + label, () => {
      assert.equal(dates.jstDate(now), date);
      assert.equal(dates.jstTime(now), time);
    });

    const board = createSeed(now);
    test("シードの日付と履歴が現在に追従する " + label, () => {
      assert.equal(isBoardData(board), true);
      assert.equal(board.organization, "（架空）北口サポート");
      assert.ok(board.people.length >= 5 && board.people.length <= 7);
      assert.ok(board.history.length >= 2);
      assert.ok(board.history.every((entry) => Date.parse(entry.recordedAt) <= now.getTime()));
      assert.ok(board.history.every((entry) => entry.date < date));
      assert.ok(getDaySlots(board, date).some(({ person }) => person));
      assert.ok(getDaySlots(board, dates.addDays(date, -7)).some(({ person }) => person));
    });

    test("シードは今後2週間に2〜3日の穴と連続当番を含む " + label, () => {
      const coverage = getCoverage(board, date, 15);
      const gapDays = new Set(coverage.gaps.map(({ date }) => date));
      assert.ok(gapDays.size >= 2 && gapDays.size <= 3);
      assert.ok(coverage.assigned / coverage.total >= 0.75);
      assert.ok(getCoverage(board, date).streaks.length >= 1);
    });
  }

  const calendarCases = [
    ["2024-02-29", true],
    ["2026-02-29", false],
    ["2026-04-31", false],
    ["2026-00-01", false],
    ["2026-01-00", false],
    ["2026-13-01", false],
    ["2026-1-01", false],
    [" 2026-01-01", false],
    ["2026-01-01T00:00", false],
  ];
  for (const [date, valid] of calendarCases) {
    test("日付形式と実在日を確認する " + date, () => {
      assert.equal(dates.isDate(date), valid);
    });
  }

  const offsetCases = [
    ["2026-12-31", 1, "2027-01-01"],
    ["2027-01-01", -1, "2026-12-31"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2028-02-28", 2, "2028-03-01"],
    ["2026-04-30", 0, "2026-04-30"],
  ];
  for (const [date, offset, expected] of offsetCases) {
    test("日付の加減算が月や年をまたげる " + date + " " + offset, () => {
      assert.equal(dates.addDays(date, offset), expected);
    });
  }

  test("日付列は開始日を含み指定日数分になる", () => {
    assert.deepEqual(dates.dateRange("2026-12-31", 3), ["2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  test("日付範囲をゼロ日として取得できる", () => {
    assert.deepEqual(dates.dateRange("2026-12-31", 0), []);
  });

  test("負の日数の日付範囲を拒否する", () => {
    assert.throws(() => dates.dateRange("2026-12-31", -1), RangeError);
  });

  test("月曜始まりの週を月末の日曜から求める", () => {
    assert.equal(dates.startOfWeek("2026-05-31"), "2026-05-25");
  });

  test("土曜と日曜を週末と判定する", () => {
    assert.equal(dates.isWeekend("2026-12-04"), false);
    assert.equal(dates.isWeekend("2026-12-05"), true);
    assert.equal(dates.isWeekend("2026-12-06"), true);
  });

  test("シードの夜間当番は固定の持ち回りで並ばない", () => {
    const board = createSeed(new Date("2026-12-01T03:25:00.000Z"));
    const categoryId = board.categories.find(({ days }) => days === "all").id;
    const nightPeople = board.assignments
      .filter((slot) => slot.categoryId === categoryId)
      .sort((first, second) => first.date.localeCompare(second.date))
      .map(({ personId }) => personId);
    assert.ok(new Set(nightPeople).size >= 4);
    assert.ok(nightPeople.some((id, index) => id === nightPeople[index - 1]));
    assert.ok(
      nightPeople.some(
        (id, index) =>
          index >= board.people.length && id !== nightPeople[index - board.people.length],
      ),
    );
  });

  test("異なる月に開いたシードは開いた月の近くに割り当てる", () => {
    const january = createSeed(new Date("2026-01-30T15:00:00.000Z"));
    const august = createSeed(new Date("2026-08-30T15:00:00.000Z"));
    assert.ok(january.assignments.every(({ date }) => date < "2026-03-01"));
    assert.ok(august.assignments.every(({ date }) => date > "2026-08-01"));
  });
};
