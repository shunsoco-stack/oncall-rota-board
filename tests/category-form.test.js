module.exports = function categoryFormTests({ assert, load, test }) {
  const { categoryFormFrom, categoryFormsEqual, mergeCategoryForm } = load(
    "../src/lib/category-form.ts",
  );

  const baseline = {
    name: "夜間当番",
    days: "all",
    startTime: "18:00",
    endTime: "09:00",
  };

  test("保存済みの区分からフォーム初期値を作る", () => {
    assert.deepEqual(
      categoryFormFrom({
        id: "night",
        name: "夜間当番",
        days: "all",
        startTime: "18:00",
        endTime: "09:00",
      }),
      baseline,
    );
    assert.deepEqual(categoryFormFrom(undefined), {
      name: "",
      days: "all",
      startTime: "18:00",
      endTime: "09:00",
    });
  });

  test("未編集のフィールドは保存済みの更新を取り込む", () => {
    const stored = { ...baseline, startTime: "17:30", endTime: "08:30" };
    const local = { ...baseline, name: "夜間当番（改）" };
    const { form, conflicts } = mergeCategoryForm(baseline, local, stored);
    assert.deepEqual(form, {
      name: "夜間当番（改）",
      days: "all",
      startTime: "17:30",
      endTime: "08:30",
    });
    assert.deepEqual(conflicts, []);
    assert.equal(categoryFormsEqual(form, local), false);
  });

  test("同じフィールドを別の画面で変えた場合は衝突にする", () => {
    const stored = { ...baseline, startTime: "17:30" };
    const local = { ...baseline, startTime: "19:00" };
    const { form, conflicts } = mergeCategoryForm(baseline, local, stored);
    assert.deepEqual(form, local);
    assert.deepEqual(conflicts, ["startTime"]);
  });

  test("保存済みとローカルが同じ値なら衝突にしない", () => {
    const stored = { ...baseline, startTime: "17:30" };
    const local = { ...baseline, startTime: "17:30" };
    const { form, conflicts } = mergeCategoryForm(baseline, local, stored);
    assert.deepEqual(form, stored);
    assert.deepEqual(conflicts, []);
  });
};
