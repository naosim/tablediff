# TableDiff

TableDiffは、JavaScriptでテーブルの差分を計算するためのライブラリです。2つのテーブル（CSV形式のデータ）を比較し、追加、削除、変更された行を検出します。

## 機能

- **tableDiff関数**: 2つのテーブルデータを比較し、差分を返します。
- **createDiffTable関数**: 差分データをテーブル形式に変換します。

## インストール

プロジェクトに`tablediff.mjs`ファイルを追加してください。

## 使い方

### tableDiff関数

```javascript
import { tableDiff } from './tablediff.mjs';

// 例: 2つのテーブルデータを比較
const before = [
  ['名前', '年齢', '都市'],
  ['Alice', '25', '東京'],
  ['Bob', '30', '大阪']
];

const after = [
  ['名前', '年齢', '都市'],
  ['Alice', '26', '東京'],  // 年齢が変更
  ['Charlie', '28', '名古屋']  // 新しい行
];

const options = {
  headerIndex: 0,  // ヘッダー行のインデックス
  keyColumns: ['名前'],  // キーとなるカラム
  ignoreColumns: []  // 無視するカラム
};

const diffs = tableDiff({ before, after, options });
console.log(diffs);
```

### createDiffTable関数

```javascript
import { createDiffTable } from './tablediff.mjs';

const diffTable = createDiffTable(diffs);
console.log(diffTable);
```

## オプション

- `headerIndex`: ヘッダー行のインデックス（デフォルト: 0）
- `keyColumns`: 行を識別するためのキーとなるカラムの名前
- `ignoreColumns`: 比較時に無視するカラムの名前

## テスト

テストを実行するには、`test.html`をローカルサーバで開いてください。

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。