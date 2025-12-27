import { tableDiff, createDiffTable } from './tablediff.mjs';
import * as chai from 'https://unpkg.com/chai@6.2.2/index.js';// esmoduleでchaiをimport
mocha.setup('bdd');
mocha.checkLeaks();

let assert = chai.assert;

// テストデータの準備
// before: 元のテーブルデータ
const before = `id,name,age
1,mike,10
2,jon,20
4,gen,60
3,hoge,30`.trim().split('\n').map(line => line.split(','));

// after: 変更後のテーブルデータ
const after = `id,name,age
10,mike,10
20,foo,40
30,jon,20
40,hoge,50`.trim().split('\n').map(line => line.split(','));

// オプション設定
const options = {
  headerIndex: 0,  // ヘッダー行のインデックス
  keyColumns: ['name'],  // 行を識別するためのキーとなるカラム
  ignoreColumns: ['id']  // 比較時に無視するカラム
};

describe('TableDiff ライブラリ テスト', function () {

  describe('tableDiff 関数', function () {

    it('基本的な差分検出: 追加、削除、変更、無変更', function () {
      // このテストでは、名前をキーとしてテーブルを比較します。
      // - mike: 年齢が変わっていないので 'no_change'
      // - jon: 年齢が変わっていないので 'no_change'
      // - foo: 新しく追加された行なので 'added'
      // - hoge: 年齢が変わっているので 'modified'
      // - gen: 削除された行なので 'removed'
      const actual = tableDiff({ before, after, options });
      assert.equal(actual[0].status, 'no_change');  // mike
      assert.equal(actual[1].status, 'no_change');  // jon
      assert.equal(actual[2].status, 'added');      // foo
      assert.equal(actual[3].status, 'no_change');  // hoge (年齢変更前)
      assert.equal(actual[4].status, 'removed');    // gen
      assert.equal(actual[5].status, 'modified');   // hoge (年齢変更後)
      assert.deepEqual(actual[5].modifiedColumns, [false, false, true]);  // ageカラムのみ変更
    });

    it('複数キーカラムを使用した場合', function () {
      // 名前と年齢の両方をキーとして使用
      const optionsMultiKey = {
        headerIndex: 0,
        keyColumns: ['name'],
        ignoreColumns: []
      };
      const beforeMulti = [
        ['name', 'age', 'city'],
        ['Alice', '25', 'Tokyo'],
        ['Bob', '30', 'Osaka']
      ];
      const afterMulti = [
        ['name', 'age', 'city'],
        ['Alice', '25', 'Tokyo'],  // 同じキーなので no_change
        ['Bob', '31', 'Osaka']     // 年齢が変わったので modified
      ];
      const actual = tableDiff({ before: beforeMulti, after: afterMulti, options: optionsMultiKey });
      assert.equal(actual.length, 3); // ヘッダー1行 + データ2行
      assert.equal(actual[0].status, 'no_change');
      assert.equal(actual[1].status, 'no_change');
      assert.equal(actual[2].status, 'modified');
    });

    it('無視カラムが指定されている場合', function () {
      // idカラムを無視して比較
      const beforeIgnore = [
        ['id', 'name', 'age'],
        ['1', 'Alice', '25'],
        ['2', 'Bob', '30']
      ];
      const afterIgnore = [
        ['id', 'name', 'age'],
        ['10', 'Alice', '25'],  // idが変わっているが無視されるので no_change
        ['20', 'Bob', '30']
      ];
      const optionsIgnore = {
        headerIndex: 0,
        keyColumns: ['name'],
        ignoreColumns: ['id']
      };
      const actual = tableDiff({ before: beforeIgnore, after: afterIgnore, options: optionsIgnore });
      assert.equal(actual[0].status, 'no_change');
      assert.equal(actual[1].status, 'no_change');
    });
    it('カラム数が異なる場合にエラーが投げられる', function () {
      const beforeError = [
        ['name', 'age'],
        ['Alice', '25']
      ];
      const afterError = [
        ['name', 'age', 'city'],  // カラム数が増えている
        ['Alice', '25', 'Tokyo']
      ];
      const optionsError = {
        headerIndex: 0,
        keyColumns: ['name'],
        ignoreColumns: []
      };
      assert.throws(() => {
        tableDiff({ before: beforeError, after: afterError, options: optionsError });
      }, Error, 'beforeとafterでカラムの数が違います');
    });
    it('キーが存在しない場合の動作確認', function () {
      const beforeNoKey = [
        ['id', 'name'],
        ['1', 'Alice'],
        ['2', 'Bob']
      ];
      const afterNoKey = [
        ['id', 'name'],
        ['1', 'Alice'],
        ['2', 'Bob']
      ];
      const optionsNoKey = {
        headerIndex: 0,
        keyColumns: ['nonexistent'],  // 存在しないカラムをキーに指定
        ignoreColumns: []
      };
      // エラーになること
      assert.throws(() => {
        tableDiff({ before: beforeNoKey, after: afterNoKey, options: optionsNoKey });
      }, Error);
    });

  });

  describe('createDiffTable 関数', function () {

    it('差分テーブルを正しく生成する', function () {
      // tableDiffの結果をcreateDiffTableでテーブル形式に変換
      const diffs = tableDiff({ before, after, options });
      const actual = createDiffTable(diffs);
      assert.equal(actual[0][0], 'diff');  // 最初の行はヘッダー
      assert.equal(actual[1][0], '-');     // no_change
      assert.equal(actual[2][0], '追加');   // added
      assert.equal(actual[3][0], '-');     // no_change
      assert.equal(actual[4][0], '削除');   // removed
      assert.equal(actual[5][0], '変更');   // modified
    });

    it('空の差分リストの場合', function () {
      const emptyDiffs = [];
      const actual = createDiffTable(emptyDiffs);
      assert.deepEqual(actual, []);  // 空の配列が返される
    });

  });

});

mocha.run();


