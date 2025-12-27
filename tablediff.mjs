/**
 * @typedef {'added' | 'removed' | 'modified' | 'no_change'} DiffStatus
 */

/**
 * @typedef Object DiffRow
 * @property {string[] | null} beforeRow 変更前の行。追加された場合はnull。
 * @property {string[] | null} afterRow 変更後の行。削除された場合はnull。
 * @property {DiffStatus} status
 * @property {boolean[] | undefined} modifiedColumns 変更されたカラムの配列。変更がある場合にtrue、statusがmodifiedの場合のみ存在する。
 */

/**
 * テーブルの差分を取得する
 * @param {{before: string[][], after: string[][], options: {headerIndex: number, keyColumns: string[], ignoreColumns: string[]}}} param0 
 * @return {DiffRow[]}　最初の列に差分の種類を追加したテーブル
 * @throws {Error} beforeとafterでカラムの数が違う場合に投げられる
 */
export function tableDiff({before, after, options}) {
  const {headerIndex, keyColumns, ignoreColumns} = options;
  // ヘッダー行を取得
  const headerBefore = before[headerIndex];
  const headerAfter = after[headerIndex];
  if (headerBefore.length !== headerAfter.length) {
    throw new Error('beforeとafterでカラムの数が違います');
  }
  const keyColumnIndexes = keyColumns.map(col => headerBefore.indexOf(col)).filter(idx => idx !== -1);
  if(keyColumnIndexes.length !== keyColumns.length) {
    throw new Error('キーとして指定されたカラムが見つかりません: ' + keyColumns.join(', '));
  }
  const getKey = (row) => keyColumnIndexes.map(idx => row[idx]).join('||');
  const rowsToMap = (memo, row, rowIndex) => {
    memo[getKey(row)] = {row, rowIndex};
    return memo;
  };
  const beforeMap = before.reduce(rowsToMap, {});
  const afterMap = after.reduce(rowsToMap, {});

  /**
   * 
   * @param {string[]} beforeRow 
   * @param {string[]} afterRow 
   * @returns {{isModified: boolean, modifiedColumns: boolean[]}}
   */
  const checkModifiedRow = (beforeRow, afterRow) => {
    const modifiedColumns = beforeRow.map((val, idx) => {
      if (ignoreColumns.includes(headerBefore[idx])) {
        return false;
      }
      return val !== afterRow[idx];
    });
    return {
      isModified: modifiedColumns.some(modified => modified),
      modifiedColumns
    };
  };

  /**
   * @type {[key: string]: {beforeRow: string[], afterRow: string[], status: DiffStatus, rowIndex:number, secondRowIndex: number}}
   */
  const diffMap = {};
  Object.entries(beforeMap).forEach(([key, {row: beforeRow, rowIndex}]) => {
    // beforeにもafterにも存在する場合
    if(afterMap[key]) {
      const afterRow = afterMap[key].row;
      const {isModified, modifiedColumns} = checkModifiedRow(beforeRow, afterRow);
      diffMap[key] = {
        beforeRow,
        afterRow,
        status: isModified ? 'modified' : 'no_change',
        rowIndex,
        secondRowIndex: 0,
        modifiedColumns
      };
    } else {
      diffMap[key] = {
        beforeRow,
        afterRow: null,
        status: 'removed',
        rowIndex,
        secondRowIndex: 0
      };
    }
  });

  var lastRowIndex = -1;
  Object.entries(afterMap).forEach(([key, {row: afterRow, rowIndex}]) => {
    if(!diffMap[key]) {
      diffMap[key] = {
        beforeRow: null,
        afterRow,
        status: 'added',
        rowIndex: lastRowIndex,
        secondRowIndex: rowIndex
      };
    } else {
      lastRowIndex = diffMap[key].rowIndex;
    }
  });

  // diffMapを配列に変換してソート
  const diffs = Object.values(diffMap).sort((a, b) => {
    if (a.rowIndex !== b.rowIndex) {
      return a.rowIndex - b.rowIndex;
    }
    return a.secondRowIndex - b.secondRowIndex;
  });
  return diffs.map(diff => {
    // 不要な情報を削除
    return {
      beforeRow: diff.beforeRow,
      afterRow: diff.afterRow,
      status: diff.status,
      modifiedColumns: diff.status === 'modified' ? diff.modifiedColumns : undefined
    };
  });
}

export function createDiffTable(diffs) {
  const lines = diffs.map((diff, i) => {
    let diffType = '';
    switch (diff.status) {
      case 'added':
        diffType = '追加';
        break;
      case 'removed':
        diffType = '削除';
        break;
      case 'modified':
        diffType = '変更';
        break;
      default:
        diffType = '-';
    }
    if(i == 0) {
      diffType = 'diff';
    }
    let row = diff.beforeRow || diff.afterRow;
    if(diff.status === 'added') {
      row = diff.afterRow;
    }
    return [diffType, ...row];
  });
  return lines;
}