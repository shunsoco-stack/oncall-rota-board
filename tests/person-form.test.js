module.exports = function personFormTests({ assert, load, test }) {
  const { personFormFrom, personFormsEqual, mergePersonForm, canSaveEditedPerson } = load(
    "../src/lib/person-form.ts",
  );

  const baseline = { name: "山田", note: "夜間可", holidayAvailable: true };

  test("保存済みのメンバーからフォーム初期値を作る", () => {
    assert.deepEqual(
      personFormFrom({ name: "山田", note: "夜間可", holidayAvailable: true }),
      baseline,
    );
    assert.deepEqual(personFormFrom(undefined), {
      name: "",
      note: "",
      holidayAvailable: true,
    });
  });

  test("未編集のフィールドは保存済みの更新を取り込む", () => {
    const stored = { ...baseline, note: "休日も可", holidayAvailable: false };
    const local = { ...baseline, name: "山田（改）" };
    const { form, conflicts } = mergePersonForm(baseline, local, stored);
    assert.deepEqual(form, {
      name: "山田（改）",
      note: "休日も可",
      holidayAvailable: false,
    });
    assert.deepEqual(conflicts, []);
    assert.equal(personFormsEqual(form, local), false);
  });

  test("同じフィールドを別の画面で変えた場合は衝突にする", () => {
    const stored = { ...baseline, note: "休日も可" };
    const local = { ...baseline, note: "日中のみ" };
    const { form, conflicts } = mergePersonForm(baseline, local, stored);
    assert.deepEqual(form, local);
    assert.deepEqual(conflicts, ["note"]);
  });

  test("保存済みとローカルが同じ値なら衝突にしない", () => {
    const stored = { ...baseline, holidayAvailable: false };
    const local = { ...baseline, holidayAvailable: false };
    const { form, conflicts } = mergePersonForm(baseline, local, stored);
    assert.deepEqual(form, stored);
    assert.deepEqual(conflicts, []);
  });

  test("新規メンバーは保存できる", () => {
    assert.equal(canSaveEditedPerson("", [{ id: "a" }]), true);
  });

  test("一覧に残っているメンバーは保存できる", () => {
    assert.equal(canSaveEditedPerson("a", [{ id: "a" }, { id: "b" }]), true);
  });

  test("別画面で削除されたメンバーは保存できない", () => {
    assert.equal(canSaveEditedPerson("a", [{ id: "b" }]), false);
    assert.equal(canSaveEditedPerson("a", []), false);
  });
};
